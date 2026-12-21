import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, History, Sparkles, Trash2 } from 'lucide-react';
import { AlertBanner, PageHeader } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type {
  RecommendationHistoryDoc,
  ServiceAdvisorInput,
  ServiceAdvisorResult,
} from '../types/api';

const MODEL_COLORS: Record<string, string> = {
  IaaS: '#4f46e5',
  PaaS: '#0ea5e9',
  SaaS: '#10b981',
};

const initialForm: ServiceAdvisorInput = {
  projectName: 'Campus Student Portal',
  applicationType: 'web_app',
  expectedUsers: 800,
  infrastructureControl: 'moderate',
  technicalExpertise: 'medium',
  maintenancePreference: 'shared',
  scalabilityRequirement: 'automatic',
  budgetCategory: 'low',
  securityRequirements: 'standard_compliant',
  saveToHistory: true,
};

export function ServiceAdvisorPage() {
  const [form, setForm] = useState<ServiceAdvisorInput>(initialForm);
  const [result, setResult] = useState<ServiceAdvisorResult | null>(null);
  const [history, setHistory] = useState<RecommendationHistoryDoc[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = () => {
    api
      .getAdvisorHistory('service', 10)
      .then((res) => setHistory(res.items))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await api.recommendServiceModel({
        ...form,
        expectedUsers: Number(form.expectedUsers),
      });
      setResult(response.result);
      loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteAdvisorHistory(id);
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const chartData = result
    ? (['IaaS', 'PaaS', 'SaaS'] as const).map((model) => ({
        model,
        score: result.scores[model] ?? 0,
      }))
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Service Models · Unit 2"
        title="Service Model Advisor"
        description="Deterministic rule-based recommendation across IaaS, PaaS, and SaaS with full point-by-point scoring transparency."
      />

      {error && <AlertBanner type="error" message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Workload Profile</h2>

          <div>
            <label className="label-text">Project Name</label>
            <input
              type="text"
              className="input-field"
              value={form.projectName ?? ''}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
              placeholder="e.g., Campus Student Portal"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Application Type</label>
              <select
                className="input-field"
                value={form.applicationType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    applicationType: e.target.value as ServiceAdvisorInput['applicationType'],
                  })
                }
              >
                <option value="web_app">Web Application</option>
                <option value="mobile_api">Mobile / REST API</option>
                <option value="custom_backend">Custom Backend / Infra</option>
                <option value="ecommerce">E-Commerce</option>
                <option value="analytics_ml">Analytics / ML</option>
                <option value="cms_or_productivity">CMS / Productivity</option>
              </select>
            </div>
            <div>
              <label className="label-text">Expected Users</label>
              <input
                type="number"
                min={1}
                max={100000000}
                className="input-field"
                value={form.expectedUsers}
                onChange={(e) => setForm({ ...form, expectedUsers: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Infra Control Needed</label>
              <select
                className="input-field"
                value={form.infrastructureControl}
                onChange={(e) =>
                  setForm({
                    ...form,
                    infrastructureControl: e.target.value as ServiceAdvisorInput['infrastructureControl'],
                  })
                }
              >
                <option value="full">Full (OS / Network)</option>
                <option value="moderate">Moderate (Runtime)</option>
                <option value="minimal">Minimal (Config only)</option>
              </select>
            </div>
            <div>
              <label className="label-text">Technical Expertise</label>
              <select
                className="input-field"
                value={form.technicalExpertise}
                onChange={(e) =>
                  setForm({
                    ...form,
                    technicalExpertise: e.target.value as ServiceAdvisorInput['technicalExpertise'],
                  })
                }
              >
                <option value="high">High (DevOps team)</option>
                <option value="medium">Medium (Developers)</option>
                <option value="low">Low (Non-technical)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Maintenance Preference</label>
              <select
                className="input-field"
                value={form.maintenancePreference}
                onChange={(e) =>
                  setForm({
                    ...form,
                    maintenancePreference: e.target.value as ServiceAdvisorInput['maintenancePreference'],
                  })
                }
              >
                <option value="self_managed">Self-managed</option>
                <option value="shared">Shared responsibility</option>
                <option value="fully_managed">Fully managed</option>
              </select>
            </div>
            <div>
              <label className="label-text">Scalability</label>
              <select
                className="input-field"
                value={form.scalabilityRequirement}
                onChange={(e) =>
                  setForm({
                    ...form,
                    scalabilityRequirement: e.target.value as ServiceAdvisorInput['scalabilityRequirement'],
                  })
                }
              >
                <option value="high_custom">High / Custom</option>
                <option value="automatic">Automatic (Elastic)</option>
                <option value="standard">Standard</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Budget Category</label>
              <select
                className="input-field"
                value={form.budgetCategory}
                onChange={(e) =>
                  setForm({
                    ...form,
                    budgetCategory: e.target.value as ServiceAdvisorInput['budgetCategory'],
                  })
                }
              >
                <option value="low">Low (Cost-sensitive)</option>
                <option value="medium">Medium</option>
                <option value="high">High (Dedicated)</option>
              </select>
            </div>
            <div>
              <label className="label-text">Security Requirement</label>
              <select
                className="input-field"
                value={form.securityRequirements}
                onChange={(e) =>
                  setForm({
                    ...form,
                    securityRequirements: e.target.value as ServiceAdvisorInput['securityRequirements'],
                  })
                }
              >
                <option value="strict_custom">Strict / Custom</option>
                <option value="standard_compliant">Standard Compliant</option>
                <option value="basic">Basic</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={form.saveToHistory ?? true}
              onChange={(e) => setForm({ ...form, saveToHistory: e.target.checked })}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Save recommendation to history
          </label>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            <Sparkles className="h-4 w-4" />
            {submitting ? 'Evaluating...' : 'Recommend Service Model'}
          </button>
        </form>

        {/* Results */}
        <div className="space-y-6 lg:col-span-7">
          {!result ? (
            <div className="card flex h-full min-h-[300px] flex-col items-center justify-center p-8 text-center">
              <Sparkles className="mb-3 h-10 w-10 text-indigo-400" />
              <h3 className="text-base font-semibold text-slate-800">
                Ready to evaluate your workload
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Configure your workload profile on the left and click{' '}
                <strong>Recommend Service Model</strong> to inspect IaaS, PaaS, and SaaS scores.
              </p>
            </div>
          ) : (
            <>
              <div className="card border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                      Recommended Service Model
                    </p>
                    <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
                      {result.recommendedModel}
                    </h2>
                  </div>
                  <div className="rounded-xl bg-white px-4 py-2 text-right shadow-sm ring-1 ring-slate-200">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Score Gap
                    </p>
                    <p className="text-lg font-bold text-indigo-600">+{result.confidenceGap} pts</p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.explanation}</p>
              </div>

              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">Model Score Comparison</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="model" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                        {chartData.map((entry) => (
                          <Cell key={entry.model} fill={MODEL_COLORS[entry.model] ?? '#4f46e5'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="card p-5">
                  <h3 className="mb-2 text-sm font-semibold text-emerald-700">Advantages</h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {result.advantages.map((adv, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{adv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="card p-5">
                  <h3 className="mb-2 text-sm font-semibold text-amber-700">Limitations</h3>
                  <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-700">
                    {result.limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="card overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Rule-by-Rule Scoring Breakdown
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-2.5">Factor</th>
                        <th className="px-4 py-2.5">Selection</th>
                        <th className="px-4 py-2.5 text-center">IaaS</th>
                        <th className="px-4 py-2.5 text-center">PaaS</th>
                        <th className="px-4 py-2.5 text-center">SaaS</th>
                        <th className="px-4 py-2.5">Rationale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.ruleBreakdown.map((rule, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2.5 font-semibold text-slate-800">{rule.factor}</td>
                          <td className="px-4 py-2.5 text-slate-600">{rule.selectedOption}</td>
                          <td className="px-4 py-2.5 text-center font-medium">
                            {rule.points.IaaS ?? 0}
                          </td>
                          <td className="px-4 py-2.5 text-center font-medium">
                            {rule.points.PaaS ?? 0}
                          </td>
                          <td className="px-4 py-2.5 text-center font-medium">
                            {rule.points.SaaS ?? 0}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">{rule.rationale}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* History */}
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5">
          <History className="h-4 w-4 text-slate-500" />
          <h3 className="text-sm font-semibold text-slate-900">Recent Service Recommendations</h3>
        </div>
        {history.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">No service advisor history yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Project</th>
                  <th className="px-5 py-2.5">Recommended</th>
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((item) => {
                  const res = item.result as ServiceAdvisorResult;
                  return (
                    <tr key={item.id}>
                      <td className="px-5 py-2.5 font-medium text-slate-900">{item.projectName}</td>
                      <td className="px-5 py-2.5">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {res.recommendedModel}
                        </span>
                      </td>
                      <td className="px-5 py-2.5 text-xs text-slate-500">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="btn-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
