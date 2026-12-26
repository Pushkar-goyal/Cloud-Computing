import cors from 'cors';
import express, { type Express } from 'express';
import { env } from './config/env.js';
import type { CloudWiseRepository } from './db/repository.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAdvisorRoutes } from './routes/advisorRoutes.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createCostRoutes } from './routes/costRoutes.js';
import { buildHealthPayload, createHealthRoutes } from './routes/healthRoutes.js';
import { createRateCardRoutes } from './routes/rateCardRoutes.js';
import { createReportRoutes } from './routes/reportRoutes.js';
import { createSimulationRoutes } from './routes/simulationRoutes.js';

export function createApp(repo: CloudWiseRepository): Express {
  const app = express();

  const allowedOrigins = env.CLIENT_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        // Allow Vercel deployment and preview URLs smoothly
        if (
          (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) ||
          /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
        ) {
          callback(null, true);
          return;
        }
        // Allow localhost dev ports smoothly
        if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      name: 'CLOUDWISE API',
      description: 'Academic Cloud Service Model, Cost Calculator & Auto-Scaling Simulator API',
      disclaimer: 'Zero-cost academic simulation using fictional ABES Cloud Rate Card.',
      docs: '/api/health',
      endpoints: [
        '/api/health',
        '/api/auth/login',
        '/api/auth/register',
        '/api/auth/me',
        '/api/dashboard',
        '/api/rate-cards',
        '/api/advisors/service-model',
        '/api/advisors/deployment-model',
        '/api/advisors/comparison-matrix',
        '/api/advisors/history',
        '/api/costs/calculate',
        '/api/costs/compare',
        '/api/costs/configurations',
        '/api/simulations',
        '/api/simulations/workload/default',
        '/api/simulations/autoscaling',
        '/api/reports/latest',
      ],
    });
  });

  app.get('/health', (_req, res) => {
    res.json(buildHealthPayload(repo));
  });

  app.use('/api', createHealthRoutes(repo));
  app.use('/api/auth', createAuthRoutes());
  app.use('/api/rate-cards', createRateCardRoutes(repo));
  app.use('/api/advisors', createAdvisorRoutes(repo));
  app.use('/api/costs', createCostRoutes(repo));
  app.use('/api/simulations', createSimulationRoutes(repo));
  app.use('/api/reports', createReportRoutes(repo));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
