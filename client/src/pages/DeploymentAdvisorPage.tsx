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
import { CheckCircle2, History, ShieldCheck, Trash2 } from 'lucide-react';
import { AlertBanner, PageHeader } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type {
  DeploymentAdvisorInput,
  DeploymentAdvisorResult,
  RecommendationHistoryDoc,
} from '../types/api';

const DEPLOY_COLORS: Record<string, string> = {
  'Public Cloud': '#0ea5e9',
  'Private Cloud': '#4f46e5',
  'Hybrid Cloud': '#f59e0b',
  'Community Cloud': '#10b981',
};

const initialForm: DeploymentAdvisorInput = {
  projectName: 'ABES University Exam Portal',
  securityNeeds: 'high',
  budget: 'medium',
  dataSensitivity: 'confidential',
  infrastructureControl: 'moderate',
  scalability: 'high',
  organizationalRequirements: 'consortium_shared',
  saveToHistory: true,
};

export function DeploymentAdvisorPage() {
  const [form, setForm] = useState<DeploymentAdvisorInput>(initialForm);
  const [result, setResult] = useState<DeploymentAdvisorResult | null>(null);
  const [history, setHistory] = useState<RecommendationHistoryDoc[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = () => {
    api
      .getAdvisorHistory('deployment', 10)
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
      const response = await api.recommendDeploymentModel(form);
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
    ? (['Public Cloud', 'Private Cloud', 'Hybrid Cloud', 'Community Cloud'] as const).map(
        (model) => ({
          model: model.replace(' Cloud', ''),
          fullName: model,
          score: result.scores[model] ?? 0,
        })
      )
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Deployment Models · Unit 2"
        title="Deployment Model Advisor"
        description="Evaluate Public, Private, Hybrid, and Community Cloud deployments based on security, sensitivity, budget, and governance."
      />

      {error && <AlertBanner type="error" message={error} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Organization Profile</h2>

          <div>
            <label className="label-text">Project Name</label>
            <input
              type="text"
              className="input-field"
              value={form.projectName ?? ''}
              onChange={(e) => setForm({ ...form, projectName: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Security Needs</label>
              <select
                className="input-field"
                value={form.securityNeeds}
                onChange={(e) =>
                  setForm({
                    ...form,
                    securityNeeds: e.target.value as DeploymentAdvisorInput['securityNeeds'],
                  })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="label-text">Budget</label>
              <select
                className="input-field"
                value={form.budget}
                onChange={(e) =>
                  setForm({ ...form, budget: e.target.value as DeploymentAdvisorInput['budget'] })
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Data Sensitivity</label>
              <select
                className="input-field"
                value={form.dataSensitivity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    dataSensitivity: e.target.value as DeploymentAdvisorInput['dataSensitivity'],
                  })
                }
              >
                <option value="public">Public</option>
                <option value="internal">Internal</option>
                <option value="confidential">Confidential</option>
                <option value="regulated">Regulated (HIPAA/RBI)</option>
              </select>
            </div>
            <div>
              <label className="label-text">Infra Control</label>
              <select
                className="input-field"
                value={form.infrastructureControl}
                onChange={(e) =>
                  setForm({
                    ...form,
                    infrastructureControl: e.target
                      .value as DeploymentAdvisorInput['infrastructureControl'],
                  })
                }
              >
                <option value="minimal">Minimal</option>
                <option value="moderate">Moderate</option>
                <option value="full">Full</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">Scalability</label>
              <select
                className="input-field"
                value={form.scalability}
                onChange={(e) =>
                  setForm({
                    ...form,
                    scalability: e.target.value as DeploymentAdvisorInput['scalability'],
                  })
                }
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
                <option value="elastic">Elastic / Burst</option>
              </select>
            </div>
            <div>
              <label className="label-text">Organization Type</label>
              <select
                className="input-field"
                value={form.organizationalRequirements}
                onChange={(e) =>
                  setForm({
                    ...form,
                    organizationalRequirements: e.target
                      .value as DeploymentAdvisorInput['organizationalRequirements'],
                  })
                }
              >
                <option value="startup_agile">Startup / Agile</option>
                <option value="standard_business">Standard Business</option>
                <option value="enterprise_legacy">Enterprise Legacy</option>
                <option value="consortium_shared">Consortium / University</option>
                <option value="government_research">Gov / Research</option>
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
            <ShieldCheck className="h-4 w-4" />
            {submitting ? 'Evaluating...' : 'Recommend Deployment Model'}
          </button>
        </form>

        <div className="space-y-6 lg:col-span-7">
          {!result ? (
            <div className="card flex h-full min-h-[300px] flex-col items-center justify-center p-8 text-center">
              <ShieldCheck className="mb-3 h-10 w-10 text-emerald-500" />
              <h3 className="text-base font-semibold text-slate-800">
                Compare deployment topologies
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Submit your organization&apos;s profile to see scores for Public, Private, Hybrid,
                and Community Cloud.
              </p>
            </div>
          ) : (
            <>
              <div className="card border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Recommended Deployment Model
                    </p>
                    <h2 className="mt-1 text-3xl font-extrabold text-slate-900">
                      {result.recommendedModel}
                    </h2>
                  </div>
                  <div className="rounded-xl bg-white px-4 py-2 text-right shadow-sm ring-1 ring-slate-200">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">
                      Score Gap
                    </p>
                    <p className="text-lg font-bold text-emerald-600">
                      +{result.confidenceGap} pts
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{result.explanation}</p>
              </div>

              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Deployment Score Comparison
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="model" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                        {chartData.map((entry) => (
                          <Cell
                            key={entry.fullName}
                            fill={DEPLOY_COLORS[entry.fullName] ?? '#10b981'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="card p-5">
                  <h3 className="mb-2 text-sm font-semibold text-emerald-700">Key Reasons</h3>
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {result.reasons.map((r, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="card p-5">
                  <h3 className="mb-2 text-sm font-semibold text-amber-700">Trade-Offs</h3>
                  <ul className="list-disc space-y-1.5 pl-4 text-sm text-slate-700">
                    {result.tradeOffs.map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Why Other Models Were Not Selected
                </h3>
                <div className="grid gap-3 md:grid-cols-3">
                  {result.whyNotSelected.map((alt) => (
                    <div key={alt.model} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{alt.model}</span>
                        <span className="text-xs font-semibold text-slate-500">{alt.score} pts</span>
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-600">
                        {alt.reasons.map((reason, idx) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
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
          <h3 className="text-sm font-semibold text-slate-900">
            Recent Deployment Recommendations
          </h3>
        </div>
        {history.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            No deployment advisor history yet.
          </p>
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
                  const res = item.result as DeploymentAdvisorResult;
                  return (
                    <tr key={item.id}>
                      <td className="px-5 py-2.5 font-medium text-slate-900">{item.projectName}</td>
                      <td className="px-5 py-2.5">
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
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
