import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkPlus, Calculator, GitCompare, Save, Trash2 } from 'lucide-react';
import { AlertBanner, PageHeader } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatINR } from '../lib/format';
import type {
  CostCalculationResult,
  CostComparisonResponse,
  RateCardDoc,
  ResourceConfig,
  SavedConfigurationDoc,
} from '../types/api';

const PIE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const DEFAULT_COMPARE: Array<ResourceConfig & { label: string }> = [
  {
    label: 'Starter (Small)',
    vcpu: 2,
    ramGb: 4,
    storageGb: 50,
    dataTransferGb: 100,
    databaseInstances: 1,
    platformApps: 1,
  },
  {
    label: 'Balanced (Mid)',
    vcpu: 4,
    ramGb: 16,
    storageGb: 200,
    dataTransferGb: 500,
    databaseInstances: 1,
    platformApps: 2,
  },
  {
    label: 'Enterprise (Peak)',
    vcpu: 8,
    ramGb: 32,
    storageGb: 500,
    dataTransferGb: 1500,
    databaseInstances: 2,
    platformApps: 4,
  },
];

export function CostCalculatorPage() {
  const [configName, setConfigName] = useState('My Web App Stack');
  const [config, setConfig] = useState<ResourceConfig>({
    vcpu: 4,
    ramGb: 8,
    storageGb: 100,
    dataTransferGb: 250,
    databaseInstances: 1,
    platformApps: 1,
  });
  const [activeRateCard, setActiveRateCard] = useState<RateCardDoc | null>(null);
  const [calculation, setCalculation] = useState<CostCalculationResult | null>(null);
  const [savedConfigs, setSavedConfigs] = useState<SavedConfigurationDoc[]>([]);
  const [compareItems, setCompareItems] = useState<Array<ResourceConfig & { label: string }>>(DEFAULT_COMPARE);
  const [comparison, setComparison] = useState<CostComparisonResponse | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const loadSaved = () => {
    api
      .listConfigurations(15)
      .then((res) => setSavedConfigs(res.items))
      .catch(() => {});
  };

  useEffect(() => {
    api
      .getRateCards()
      .then((res) => setActiveRateCard(res.active))
      .catch(() => {});
    loadSaved();
    api
      .calculateCost({ config })
      .then((res) => setCalculation(res.calculation))
      .catch((err: Error) => setFeedback({ type: 'error', message: err.message }));
    api
      .compareCosts({ configurations: DEFAULT_COMPARE })
      .then(setComparison)
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCalculate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.calculateCost({
        config: {
          vcpu: Number(config.vcpu),
          ramGb: Number(config.ramGb),
          storageGb: Number(config.storageGb),
          dataTransferGb: Number(config.dataTransferGb),
          databaseInstances: Number(config.databaseInstances),
          platformApps: Number(config.platformApps),
        },
        rateCardId: activeRateCard?.id,
      });
      setCalculation(res.calculation);
      setActiveRateCard(res.rateCard);
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveConfig = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await api.saveConfiguration({
        name: configName.trim() || 'Untitled Config',
        description: `${config.vcpu} vCPU, ${config.ramGb} GB RAM, ${config.storageGb} GB Storage`,
        config,
        rateCardId: activeRateCard?.id,
      });
      setFeedback({ type: 'success', message: `Saved configuration "${configName}".` });
      loadSaved();
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSimulation = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await api.createSimulation({
        name: configName.trim() || 'Cost Simulation',
        notes: 'Saved from ABES Cloud Cost Calculator.',
        config,
        rateCardId: activeRateCard?.id,
      });
      setFeedback({
        type: 'success',
        message: `Saved "${configName}" to Simulation History & Reports.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const handleAddToCompare = async () => {
    const next = [
      ...compareItems.slice(0, 5),
      { ...config, label: configName.trim() || `Config ${compareItems.length + 1}` },
    ];
    setCompareItems(next);
    try {
      const res = await api.compareCosts({ configurations: next, rateCardId: activeRateCard?.id });
      setComparison(res);
      setFeedback({ type: 'success', message: 'Added current configuration to comparison.' });
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await api.deleteConfiguration(id);
      setSavedConfigs((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    }
  };

  const pieData =
    calculation?.items
      .filter((i) => i.subtotal > 0)
      .map((i) => ({ name: i.label, value: i.subtotal })) ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Cloud Economics · Unit 1 & 2"
        title="ABES Cloud Cost Calculator"
        description="Compute monthly, hourly, and annual estimates using the fictional ABES Cloud Rate Card (720 hrs/month billing basis)."
      />

      {feedback && <AlertBanner type={feedback.type} message={feedback.message} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleCalculate} className="card space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Resource Configuration</h2>
            {activeRateCard && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                {activeRateCard.name}
              </span>
            )}
          </div>

          <div>
            <label className="label-text">Configuration Name</label>
            <input
              type="text"
              className="input-field"
              value={configName}
              onChange={(e) => setConfigName(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">vCPU Cores</label>
              <input
                type="number"
                min={1}
                max={1024}
                className="input-field"
                value={config.vcpu}
                onChange={(e) => setConfig({ ...config, vcpu: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label-text">RAM (GB)</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                max={16384}
                className="input-field"
                value={config.ramGb}
                onChange={(e) => setConfig({ ...config, ramGb: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label-text">Block Storage (GB)</label>
              <input
                type="number"
                min={0}
                max={1000000}
                className="input-field"
                value={config.storageGb}
                onChange={(e) => setConfig({ ...config, storageGb: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label-text">Data Transfer (GB)</label>
              <input
                type="number"
                min={0}
                max={10000000}
                className="input-field"
                value={config.dataTransferGb}
                onChange={(e) => setConfig({ ...config, dataTransferGb: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="label-text">Database Instances</label>
              <input
                type="number"
                min={0}
                max={500}
                className="input-field"
                value={config.databaseInstances}
                onChange={(e) =>
                  setConfig({ ...config, databaseInstances: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">Platform Apps</label>
              <input
                type="number"
                min={0}
                max={500}
                className="input-field"
                value={config.platformApps}
                onChange={(e) => setConfig({ ...config, platformApps: Number(e.target.value) })}
              />
            </div>
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            <Calculator className="h-4 w-4" />
            Calculate Monthly Bill
          </button>

          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={busy} onClick={handleSaveConfig} className="btn-secondary">
              <BookmarkPlus className="h-4 w-4" /> Save Config
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveSimulation}
              className="btn-secondary"
            >
              <Save className="h-4 w-4" /> Log Simulation
            </button>
          </div>
          <button
            type="button"
            onClick={handleAddToCompare}
            className="btn-secondary w-full border-indigo-200 text-indigo-700 hover:bg-indigo-50"
          >
            <GitCompare className="h-4 w-4" /> Add to Comparison Chart
          </button>
        </form>

        {/* Breakdown */}
        <div className="space-y-6 lg:col-span-7">
          {calculation && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="card bg-indigo-600 p-5 text-white">
                  <p className="text-xs font-semibold uppercase tracking-wide text-indigo-100">
                    Monthly Total
                  </p>
                  <p className="mt-2 text-2xl font-extrabold">
                    {formatINR(calculation.monthlyTotal)}
                  </p>
                  <p className="mt-1 text-[11px] text-indigo-100">720 hrs/month basis</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Annual Estimate
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatINR(calculation.annualEstimate, 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">12 × monthly total</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Hourly Rate
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatINR(calculation.hourlyEstimate, 4)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">Per running hour</p>
                </div>
              </div>

              <div className="card grid gap-4 p-5 md:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">Cost Share</h3>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          innerRadius={42}
                        >
                          {pieData.map((entry, idx) => (
                            <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val: number) => formatINR(val)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-slate-900">Line Items</h3>
                  <div className="space-y-2 text-xs">
                    {calculation.items.map((item, idx) => (
                      <div
                        key={item.key}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          <div>
                            <div className="font-semibold text-slate-800">{item.label}</div>
                            <div className="text-[11px] text-slate-500">
                              {item.quantity} {item.unit} × ₹{item.rate}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-slate-900">{formatINR(item.subtotal)}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.percentageOfTotal}%
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="card bg-slate-900 p-4 text-xs text-slate-200">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Transparent Formula
                </div>
                <code className="break-all font-mono">{calculation.formulaSummary}</code>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Side-by-side comparison */}
      {comparison && (
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Side-by-Side Monthly Cost Comparison
              </h2>
              <p className="text-xs text-slate-500">
                Lowest: <strong>{comparison.lowestCostLabel}</strong> · Max monthly spread:{' '}
                <strong>{formatINR(comparison.maxMonthlySpread)}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompareItems(DEFAULT_COMPARE);
                api.compareCosts({ configurations: DEFAULT_COMPARE }).then(setComparison);
              }}
              className="btn-secondary text-xs"
            >
              Reset Comparison
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparison.items.map((item) => ({
                  name: item.label,
                  monthly: item.calculation.monthlyTotal,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Bar dataKey="monthly" fill="#4f46e5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Saved Configs */}
      <div className="card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">Saved Configurations</h3>
        </div>
        {savedConfigs.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">No saved configurations yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-2.5">Name</th>
                  <th className="px-5 py-2.5">Resources</th>
                  <th className="px-5 py-2.5 text-right">Monthly Total</th>
                  <th className="px-5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {savedConfigs.map((c) => (
                  <tr key={c.id}>
                    <td className="px-5 py-2.5 font-medium text-slate-900">{c.name}</td>
                    <td className="px-5 py-2.5 text-xs text-slate-600">
                      {c.config.vcpu} vCPU · {c.config.ramGb} GB RAM · {c.config.storageGb} GB Disk ·{' '}
                      {c.config.databaseInstances} DB
                    </td>
                    <td className="px-5 py-2.5 text-right font-semibold text-slate-900">
                      {formatINR(c.costSnapshot.monthlyTotal)}
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setConfigName(c.name);
                            setConfig(c.config);
                            setCalculation(c.costSnapshot);
                          }}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSaved(c.id)}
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
