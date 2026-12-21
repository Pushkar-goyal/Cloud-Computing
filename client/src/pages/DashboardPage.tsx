import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bookmark,
  Calculator,
  Compass,
  IndianRupee,
  Layers,
  ShieldCheck,
  Tags,
} from 'lucide-react';
import { AlertBanner, LoadingState, PageHeader, StatCard } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatDateTime, formatINR } from '../lib/format';
import type { DashboardStats } from '../types/api';

export function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .dashboard()
      .then(setStats)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="25VA302 · Problem 2"
        title="CloudWise Console"
        description="Recommend IaaS/PaaS/SaaS and cloud deployment models, estimate monthly costs with the fictional ABES Cloud Rate Card, and simulate 24-hour auto-scaling."
        actions={
          <>
            <Link to="/service-advisor" className="btn-primary">
              Start Advisor <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/autoscaling" className="btn-secondary">
              Run 24h Sim
            </Link>
          </>
        }
      />

      {error && <AlertBanner type="error" message={`Could not load dashboard stats: ${error}`} />}

      {loading ? (
        <LoadingState label="Loading CloudWise dashboard..." />
      ) : (
        stats && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Simulations"
                value={String(stats.totalSimulations)}
                sublabel="Saved cost & scaling runs"
                icon={<Activity className="h-5 w-5" />}
                tone="indigo"
              />
              <StatCard
                label="Saved Configs"
                value={String(stats.totalConfigurations)}
                sublabel="Reusable workload templates"
                icon={<Bookmark className="h-5 w-5" />}
                tone="sky"
              />
              <StatCard
                label="Advisory Decisions"
                value={String(stats.totalRecommendations)}
                sublabel="Service & deployment runs"
                icon={<Compass className="h-5 w-5" />}
                tone="emerald"
              />
              <StatCard
                label="Avg Monthly Estimate"
                value={formatINR(stats.averageMonthlyCost, 0)}
                sublabel={`Latest: ${formatINR(stats.latestMonthlyCost, 0)}`}
                icon={<IndianRupee className="h-5 w-5" />}
                tone="amber"
              />
            </div>

            {/* Feature Launchpad */}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <Link
                to="/service-advisor"
                className="card group p-5 transition hover:border-indigo-300 hover:shadow-md"
              >
                <div className="mb-3 inline-flex rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                  <Layers className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-slate-900 group-hover:text-indigo-700">
                  Service Model Advisor
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Rule-based scoring for IaaS vs PaaS vs SaaS with transparent rationale.
                </p>
              </Link>

              <Link
                to="/deployment-advisor"
                className="card group p-5 transition hover:border-emerald-300 hover:shadow-md"
              >
                <div className="mb-3 inline-flex rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-slate-900 group-hover:text-emerald-700">
                  Deployment Advisor
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Public, Private, Hybrid, or Community Cloud recommendation engine.
                </p>
              </Link>

              <Link
                to="/cost-calculator"
                className="card group p-5 transition hover:border-amber-300 hover:shadow-md"
              >
                <div className="mb-3 inline-flex rounded-xl bg-amber-50 p-2.5 text-amber-600">
                  <Calculator className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-slate-900 group-hover:text-amber-700">
                  Cost Calculator
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Estimate and compare monthly cloud bills on the ABES Cloud Rate Card.
                </p>
              </Link>

              <Link
                to="/autoscaling"
                className="card group p-5 transition hover:border-sky-300 hover:shadow-md"
              >
                <div className="mb-3 inline-flex rounded-xl bg-sky-50 p-2.5 text-sky-600">
                  <Activity className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-slate-900 group-hover:text-sky-700">
                  24h Auto-Scaling
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Watch elastic scaling react to diurnal traffic with cooldown &amp; savings.
                </p>
              </Link>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {/* Recent Simulations */}
              <div className="card overflow-hidden lg:col-span-2">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <h2 className="text-base font-semibold text-slate-900">Recent Simulations</h2>
                  <Link
                    to="/reports"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    View all →
                  </Link>
                </div>
                {stats.recentSimulations.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No saved simulations yet. Run the Cost Calculator or 24-Hour Auto-Scaling
                    Simulator and click Save to see records here.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Name</th>
                          <th className="px-5 py-3 font-semibold">Source</th>
                          <th className="px-5 py-3 font-semibold text-right">Monthly Est.</th>
                          <th className="px-5 py-3 font-semibold">Created</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {stats.recentSimulations.map((sim) => (
                          <tr key={sim.id} className="hover:bg-slate-50">
                            <td className="px-5 py-3 font-medium text-slate-900">{sim.name}</td>
                            <td className="px-5 py-3">
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                {sim.source.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right font-semibold text-slate-900">
                              {formatINR(sim.costBreakdown.monthlyTotal, 0)}
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-500">
                              {formatDateTime(sim.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Active Rate Card Snapshot */}
              <div className="card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Tags className="h-4 w-4 text-indigo-600" />
                    <h2 className="text-base font-semibold text-slate-900">Active Rate Card</h2>
                  </div>
                  <Link
                    to="/rate-card"
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Edit
                  </Link>
                </div>
                <p className="text-sm font-medium text-slate-800">{stats.activeRateCard.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Fictional academic rates (INR/month)
                </p>
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">vCPU</dt>
                    <dd className="font-semibold text-slate-900">
                      ₹{stats.activeRateCard.cpuRatePerVcpuMonth} / vCPU
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Memory (RAM)</dt>
                    <dd className="font-semibold text-slate-900">
                      ₹{stats.activeRateCard.ramRatePerGbMonth} / GB
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Block Storage</dt>
                    <dd className="font-semibold text-slate-900">
                      ₹{stats.activeRateCard.storageRatePerGbMonth} / GB
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Data Transfer</dt>
                    <dd className="font-semibold text-slate-900">
                      ₹{stats.activeRateCard.dataTransferRatePerGb} / GB
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Managed DB</dt>
                    <dd className="font-semibold text-slate-900">
                      ₹{stats.activeRateCard.databaseRatePerInstanceMonth} / inst
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Platform App</dt>
                    <dd className="font-semibold text-slate-900">
                      ₹{stats.activeRateCard.platformRatePerAppMonth} / app
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                  Storage backend: <strong>{stats.storageBackend}</strong>. Edit the rate card to
                  apply your roll-number personal variant.
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
