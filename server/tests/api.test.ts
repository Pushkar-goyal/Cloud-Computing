import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { JsonStoreRepository } from '../src/db/jsonStore.js';

describe('CloudWise REST API Integration Tests', () => {
  let server: Server;
  let baseUrl: string;
  let tempDir: string;
  let repo: JsonStoreRepository;

  before(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'cloudwise-api-test-'));
    repo = new JsonStoreRepository(path.join(tempDir, 'test-db.json'));
    await repo.init();
    const app = createApp(repo);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}/api`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await repo.close();
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  it('GET /api/health returns ok, roll_no, problem, commit, and storage backend', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      status: string;
      roll_no: string;
      problem: string;
      commit: string;
      storageBackend: string;
    };
    assert.equal(body.status, 'ok');
    assert.equal(body.roll_no, process.env.ROLL_NO ?? '2500320100879');
    assert.ok(typeof body.problem === 'string' && body.problem.includes('CloudWise'));
    assert.ok(typeof body.commit === 'string' && body.commit.length > 0);
    assert.equal(body.storageBackend, 'local_json');

    const rootHealthRes = await fetch(`${baseUrl.replace(/\/api$/, '')}/health`);
    assert.equal(rootHealthRes.status, 200);
    const rootBody = (await rootHealthRes.json()) as {
      status: string;
      roll_no: string;
      problem: string;
      commit: string;
    };
    assert.equal(rootBody.status, 'ok');
    assert.equal(rootBody.roll_no, body.roll_no);
    assert.equal(rootBody.problem, body.problem);
    assert.equal(rootBody.commit, body.commit);
  });

  it('rejects invalid cost calculation payloads with Zod 400 error', async () => {
    const res = await fetch(`${baseUrl}/costs/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ config: { vcpu: -5, ramGb: 0 } }),
    });
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string; issues: unknown[] };
    assert.equal(body.error, 'VALIDATION_ERROR');
    assert.ok(body.issues.length > 0);
  });

  it('computes billing authoritatively on the backend and rejects negative rates', async () => {
    const badRateRes = await fetch(`${baseUrl}/rate-cards/abes-default`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cpuRatePerVcpuMonth: -100 }),
    });
    assert.equal(badRateRes.status, 400);

    const calcRes = await fetch(`${baseUrl}/costs/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        config: {
          vcpu: 2,
          ramGb: 4,
          storageGb: 100,
          dataTransferGb: 50,
          databaseInstances: 1,
          platformApps: 1,
        },
      }),
    });
    assert.equal(calcRes.status, 200);
    const calcBody = (await calcRes.json()) as {
      calculation: { monthlyTotal: number; annualEstimate: number };
    };
    // 500 + 400 + 500 + 100 + 500 + 300 = 2300
    assert.equal(calcBody.calculation.monthlyTotal, 2300);
    assert.equal(calcBody.calculation.annualEstimate, 27600);
  });

  it('runs service & deployment advisors and saves to history', async () => {
    const sRes = await fetch(`${baseUrl}/advisors/service-model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectName: 'Campus Portal',
        applicationType: 'web_app',
        expectedUsers: 12000,
        infrastructureControl: 'moderate',
        technicalExpertise: 'medium',
        maintenancePreference: 'shared',
        scalabilityRequirement: 'automatic',
        budgetCategory: 'medium',
        securityRequirements: 'standard_compliant',
      }),
    });
    assert.equal(sRes.status, 200);
    const sBody = (await sRes.json()) as { result: { recommendedModel: string } };
    assert.equal(sBody.result.recommendedModel, 'PaaS');

    const dRes = await fetch(`${baseUrl}/advisors/deployment-model`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectName: 'Campus Portal',
        securityNeeds: 'high',
        budget: 'medium',
        dataSensitivity: 'confidential',
        infrastructureControl: 'moderate',
        scalability: 'high',
        organizationalRequirements: 'enterprise_legacy',
      }),
    });
    assert.equal(dRes.status, 200);
    const dBody = (await dRes.json()) as { result: { recommendedModel: string } };
    assert.equal(dBody.result.recommendedModel, 'Hybrid Cloud');
  });

  it('supports full simulation CRUD, autoscaling persistence, pagination, and report generation', async () => {
    const simRes = await fetch(`${baseUrl}/simulations/autoscaling`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Exam Day Spike',
        minInstances: 2,
        maxInstances: 6,
        initialInstances: 2,
        scaleUpCpuThreshold: 70,
        scaleDownCpuThreshold: 30,
        cooldownHours: 2,
        saveToHistory: true,
      }),
    });
    assert.equal(simRes.status, 200);
    const simBody = (await simRes.json()) as {
      savedSimulation: { id: string };
      autoScaling: { snapshots: unknown[] };
    };
    assert.equal(simBody.autoScaling.snapshots.length, 24);
    const simId = simBody.savedSimulation.id;

    // Update
    const updateRes = await fetch(`${baseUrl}/simulations/${simId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Exam Day Spike (Revised)', serviceModel: 'PaaS' }),
    });
    assert.equal(updateRes.status, 200);
    const updated = (await updateRes.json()) as { name: string; serviceModel: string };
    assert.equal(updated.name, 'Exam Day Spike (Revised)');
    assert.equal(updated.serviceModel, 'PaaS');

    // Pagination list
    const listRes = await fetch(`${baseUrl}/simulations?page=1&limit=5`);
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as {
      items: unknown[];
      pagination: { total: number };
    };
    assert.equal(listBody.items.length, 1);
    assert.equal(listBody.pagination.total, 1);

    // Report
    const reportRes = await fetch(`${baseUrl}/reports/${simId}`);
    assert.equal(reportRes.status, 200);
    const report = (await reportRes.json()) as {
      title: string;
      autoScalingResult: { autoScaling: { snapshots: unknown[] } };
    };
    assert.ok(report.title.includes('Exam Day Spike (Revised)'));
    assert.equal(report.autoScalingResult.autoScaling.snapshots.length, 24);

    // Delete
    const delRes = await fetch(`${baseUrl}/simulations/${simId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const missingRes = await fetch(`${baseUrl}/simulations/${simId}`);
    assert.equal(missingRes.status, 404);
  });

  it('rejects invalid autoscaling thresholds where scaleDown >= scaleUp', async () => {
    const res = await fetch(`${baseUrl}/simulations/autoscaling`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        minInstances: 2,
        maxInstances: 6,
        initialInstances: 2,
        scaleUpCpuThreshold: 50,
        scaleDownCpuThreshold: 60,
        cooldownHours: 2,
      }),
    });
    assert.equal(res.status, 400);
  });

  it('supports evaluator login, /auth/me verification, invalid login 401, and student registration', async () => {
    // Missing token -> 401
    const unauthRes = await fetch(`${baseUrl}/auth/me`);
    assert.equal(unauthRes.status, 401);

    // Wrong password -> 401
    const badLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'evaluator@abes.ac.in', password: 'WrongPassword' }),
    });
    assert.equal(badLoginRes.status, 401);

    // Valid evaluator login -> 200 + token
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'evaluator@abes.ac.in', password: 'CloudWise@2026' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as {
      token: string;
      user: { email: string; role: string };
    };
    assert.ok(loginBody.token.length > 20);
    assert.equal(loginBody.user.email, 'evaluator@abes.ac.in');
    assert.equal(loginBody.user.role, 'evaluator');

    // /auth/me with Bearer token -> 200
    const meRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    assert.equal(meRes.status, 200);
    const meBody = (await meRes.json()) as { user: { email: string; role: string } };
    assert.equal(meBody.user.email, 'evaluator@abes.ac.in');
    assert.equal(meBody.user.role, 'evaluator');

    // Register student demo account -> 201
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Demo Student',
        email: 'demo.student@abes.ac.in',
        password: 'StudentLogin123',
      }),
    });
    assert.equal(regRes.status, 201);
    const regBody = (await regRes.json()) as { user: { role: string }; token: string };
    assert.equal(regBody.user.role, 'student');
    assert.ok(regBody.token.length > 20);
  });
});
