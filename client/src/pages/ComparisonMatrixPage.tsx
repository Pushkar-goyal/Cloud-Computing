import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertBanner, LoadingState, PageHeader } from '../components/SharedUI';
import { api } from '../lib/api';
import type { ComparisonMatrixResponse } from '../types/api';

export function ComparisonMatrixPage() {
  const [data, setData] = useState<ComparisonMatrixResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getComparisonMatrix()
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading cloud comparison matrices..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Concepts Reference · Unit 2"
        title="Cloud Comparison Matrix"
        description="Side-by-side comparison of IaaS, PaaS, SaaS service models and Public, Private, Hybrid, Community deployment models."
      />

      {error && <AlertBanner type="error" message={error} />}

      {data && (
        <>
          <section className="card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Service Models: IaaS vs PaaS vs SaaS
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Model</th>
                    <th className="px-4 py-3">Provider Manages</th>
                    <th className="px-4 py-3">You Manage</th>
                    <th className="px-4 py-3">Control</th>
                    <th className="px-4 py-3">Maintenance</th>
                    <th className="px-4 py-3">Best For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.serviceModels.map((row) => (
                    <tr key={row.model}>
                      <td className="px-4 py-3 font-bold text-indigo-700">
                        <div>{row.model}</div>
                        <div className="text-[11px] font-normal text-slate-500">{row.fullName}</div>
                      </td>
                      <td className="px-4 py-3">{row.managedByProvider}</td>
                      <td className="px-4 py-3">{row.managedByUser}</td>
                      <td className="px-4 py-3 font-medium">{row.controlLevel}</td>
                      <td className="px-4 py-3">{row.maintenanceEffort}</td>
                      <td className="px-4 py-3">{row.bestFor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 p-5">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.serviceModels.map((m) => ({
                      model: m.model,
                      Control: m.controlScore,
                      Ease: m.easeScore,
                      Scalability: m.scalabilityScore,
                      'Cost Efficiency': m.relativeCostScore,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="model" />
                    <YAxis domain={[0, 5]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Control" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Ease" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Scalability" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Cost Efficiency" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Deployment Models: Public vs Private vs Hybrid vs Community
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Model</th>
                    <th className="px-4 py-3">Ownership</th>
                    <th className="px-4 py-3">Tenancy</th>
                    <th className="px-4 py-3">CapEx / OpEx</th>
                    <th className="px-4 py-3">Scalability</th>
                    <th className="px-4 py-3">Key Trade-Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {data.deploymentModels.map((row) => (
                    <tr key={row.model}>
                      <td className="px-4 py-3 font-bold text-emerald-700">{row.model}</td>
                      <td className="px-4 py-3">{row.ownership}</td>
                      <td className="px-4 py-3">{row.tenancy}</td>
                      <td className="px-4 py-3">
                        {row.capex} / {row.opex}
                      </td>
                      <td className="px-4 py-3">{row.scalability}</td>
                      <td className="px-4 py-3">{row.keyTradeOff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 p-5">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.deploymentModels.map((m) => ({
                      model: m.model.replace(' Cloud', ''),
                      Security: m.securityScore,
                      'Cost Eff.': m.costEfficiencyScore,
                      Scalability: m.scalabilityScore,
                      Control: m.controlScore,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="model" />
                    <YAxis domain={[0, 5]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Security" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Cost Eff." fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Scalability" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Control" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
