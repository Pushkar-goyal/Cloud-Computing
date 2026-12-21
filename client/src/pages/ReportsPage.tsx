import { useEffect, useState } from 'react';
import { Download, FileBarChart2, Printer, Trash2 } from 'lucide-react';
import { AlertBanner, LoadingState, PageHeader } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatDateTime, formatINR } from '../lib/format';
import type {
  CloudWiseReportPayload,
  DeploymentAdvisorResult,
  ServiceAdvisorResult,
  SimulationDoc,
} from '../types/api';

export function ReportsPage() {
  const [simulations, setSimulations] = useState<SimulationDoc[]>([]);
  const [report, setReport] = useState<CloudWiseReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [simRes, repRes] = await Promise.all([
        api.listSimulations(1, 25),
        api.getLatestReport(),
      ]);
      setSimulations(simRes.items);
      setReport(repRes);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSelectReport = async (simulationId: string) => {
    setError(null);
    try {
      const rep = await api.getReportBySimulation(simulationId);
      setReport(rep);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDeleteSimulation = async (id: string) => {
    try {
      await api.deleteSimulation(id);
      setSimulations((prev) => prev.filter((s) => s.id !== id));
      if (report?.simulation?.id === id) {
        const rep = await api.getLatestReport();
        setReport(rep);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleDownloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudwise-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Loading simulation history & advisory report..." />;

  const serviceRec = report?.latestServiceRecommendation?.result as ServiceAdvisorResult | undefined;
  const deployRec = report?.latestDeploymentRecommendation?.result as
    | DeploymentAdvisorResult
    | undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Persistence & Export"
        title="History & Advisory Reports"
        description="Review saved cost/scaling simulations, generate a combined academic advisory report, and export JSON or print to PDF."
        actions={
          <>
            <button
              type="button"
              disabled={!report}
              onClick={handleDownloadJson}
              className="btn-secondary"
            >
              <Download className="h-4 w-4" /> Export JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary"
            >
              <Printer className="h-4 w-4" /> Print / PDF
            </button>
          </>
        }
      />

      {error && <AlertBanner type="error" message={error} />}

      {/* Combined Advisory Report */}
      {report && (
        <div className="card space-y-5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                <FileBarChart2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{report.title}</h2>
                <p className="text-xs text-slate-500">
                  Generated {formatDateTime(report.generatedAt)} · Rate card: {report.rateCard.name}
                </p>
              </div>
            </div>
          </div>

          <p className="rounded-xl bg-indigo-50/70 p-4 text-sm leading-relaxed text-slate-800">
            {report.finalSummary}
          </p>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Service Model</p>
              <p className="mt-1 text-lg font-bold text-indigo-700">
                {serviceRec?.recommendedModel ?? 'Not evaluated'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Deployment Model
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-700">
                {deployRec?.recommendedModel ?? 'Not evaluated'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Monthly Bill</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {report.simulation
                  ? formatINR(report.simulation.costBreakdown.monthlyTotal)
                  : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Auto-Scale Savings
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-600">
                {report.autoScalingResult
                  ? `${report.autoScalingResult.autoScaling.summary.savingsPercentVsStaticMax}%`
                  : '—'}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-slate-500">{report.disclaimer}</p>
        </div>
      )}

      {/* Simulation History */}
      <div className="card overflow-hidden no-print">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Saved Simulations ({simulations.length})
          </h3>
        </div>
        {simulations.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No saved simulations yet. Save a run from the Cost Calculator or 24h Auto-Scaling
            Simulator.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Source</th>
                  <th className="px-5 py-3 text-right">Monthly Est.</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {simulations.map((sim) => (
                  <tr
                    key={sim.id}
                    className={
                      report?.simulation?.id === sim.id ? 'bg-indigo-50/40' : 'hover:bg-slate-50'
                    }
                  >
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{sim.name}</div>
                      {sim.notes && <div className="text-xs text-slate-500">{sim.notes}</div>}
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {sim.source.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-slate-900">
                      {formatINR(sim.costBreakdown.monthlyTotal)}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatDateTime(sim.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectReport(sim.id)}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Load Report
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSimulation(sim.id)}
                          className="btn-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
