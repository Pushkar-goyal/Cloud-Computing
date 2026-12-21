import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Bar,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Pause, Play, RotateCcw, Save, TrendingDown } from 'lucide-react';
import { AlertBanner, PageHeader, StatCard } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatINR, formatNumber } from '../lib/format';
import type { AutoScalingParams, AutoScalingResult } from '../types/api';

const SPEED_MS: Record<AutoScalingParams['simulationSpeed'], number> = {
  '0.5x': 1100,
  '1x': 600,
  '2x': 300,
  '4x': 140,
};

const initialParams: AutoScalingParams = {
  minInstances: 1,
  maxInstances: 8,
  initialInstances: 2,
  scaleUpCpuThreshold: 75,
  scaleDownCpuThreshold: 30,
  cooldownHours: 2,
  instanceVcpu: 2,
  instanceRamGb: 4,
  instanceStorageGb: 20,
  sharedDatabases: 1,
  sharedPlatformApps: 0,
  simulationSpeed: '1x',
};

export function AutoScalingPage() {
  const [simName, setSimName] = useState('Campus Diurnal Load Test');
  const [params, setParams] = useState<AutoScalingParams>(initialParams);
  const [result, setResult] = useState<AutoScalingResult | null>(null);
  const [visibleHour, setVisibleHour] = useState(23);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const runSimulation = async (saveToHistory: boolean) => {
    setBusy(true);
    setFeedback(null);
    setPlaying(false);
    try {
      const response = await api.runAutoScaling({
        ...params,
        name: simName.trim() || undefined,
        saveToHistory,
      });
      setResult(response.autoScaling);
      setVisibleHour(saveToHistory ? 23 : 23);
      if (saveToHistory) {
        setFeedback({
          type: 'success',
          message: `Saved 24-hour auto-scaling simulation "${simName}" to History & Reports.`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    runSimulation(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!playing || !result) return;
    const timer = window.setInterval(() => {
      setVisibleHour((h) => {
        if (h >= 23) {
          setPlaying(false);
          return 23;
        }
        return h + 1;
      });
    }, SPEED_MS[params.simulationSpeed]);
    return () => window.clearInterval(timer);
  }, [playing, result, params.simulationSpeed]);

  const handlePlayToggle = () => {
    if (!result) return;
    if (playing) {
      setPlaying(false);
      return;
    }
    if (visibleHour >= 23) setVisibleHour(0);
    setPlaying(true);
  };

  const chartData = useMemo(() => {
    if (!result) return [];
    const maxHourly = result.summary.staticMaxBaseline24hCost / 24;
    return result.snapshots.slice(0, visibleHour + 1).map((snap, idx) => ({
      hourLabel: snap.hourLabel,
      cpu: snap.cpuUtilization,
      memory: snap.memoryUtilization,
      instances: snap.activeInstances,
      requests: snap.incomingRequests,
      cumulativeCost: snap.cumulativeCost,
      staticMaxCumulative: Number((maxHourly * (idx + 1)).toFixed(2)),
    }));
  }, [result, visibleHour]);

  const currentSnapshot = result?.snapshots[visibleHour] ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSimulation(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Elasticity · Unit 1 & 3"
        title="24-Hour Auto-Scaling Simulator"
        description="Simulate a deterministic 24-hour university/SaaS diurnal workload with CPU scale-up/down thresholds, cooldown suppression, and cost savings vs static peak provisioning."
        actions={
          <>
            <button
              type="button"
              disabled={!result}
              onClick={handlePlayToggle}
              className="btn-secondary"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {playing ? 'Pause Playback' : 'Animate 24h'}
            </button>
            <button
              type="button"
              disabled={!result}
              onClick={() => {
                setPlaying(false);
                setVisibleHour(23);
              }}
              className="btn-secondary"
            >
              <RotateCcw className="h-4 w-4" /> Show All
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runSimulation(true)}
              className="btn-primary"
            >
              <Save className="h-4 w-4" /> Save Run
            </button>
          </>
        }
      />

      {feedback && <AlertBanner type={feedback.type} message={feedback.message} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <form onSubmit={handleSubmit} className="card space-y-4 p-5 lg:col-span-4">
          <h2 className="text-base font-semibold text-slate-900">Scaling Policy</h2>

          <div>
            <label className="label-text">Simulation Name</label>
            <input
              type="text"
              className="input-field"
              value={simName}
              onChange={(e) => setSimName(e.target.value)}
            />
          </div>

          <div className="grid gap-3 grid-cols-3">
            <div>
              <label className="label-text">Min Inst</label>
              <input
                type="number"
                min={1}
                max={50}
                className="input-field"
                value={params.minInstances}
                onChange={(e) =>
                  setParams({ ...params, minInstances: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">Init Inst</label>
              <input
                type="number"
                min={1}
                max={100}
                className="input-field"
                value={params.initialInstances}
                onChange={(e) =>
                  setParams({ ...params, initialInstances: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">Max Inst</label>
              <input
                type="number"
                min={1}
                max={100}
                className="input-field"
                value={params.maxInstances}
                onChange={(e) =>
                  setParams({ ...params, maxInstances: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2">
            <div>
              <label className="label-text">Scale-Up CPU %</label>
              <input
                type="number"
                min={40}
                max={98}
                className="input-field"
                value={params.scaleUpCpuThreshold}
                onChange={(e) =>
                  setParams({ ...params, scaleUpCpuThreshold: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">Scale-Down CPU %</label>
              <input
                type="number"
                min={5}
                max={70}
                className="input-field"
                value={params.scaleDownCpuThreshold}
                onChange={(e) =>
                  setParams({ ...params, scaleDownCpuThreshold: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2">
            <div>
              <label className="label-text">Cooldown (hrs)</label>
              <input
                type="number"
                min={1}
                max={6}
                className="input-field"
                value={params.cooldownHours}
                onChange={(e) =>
                  setParams({ ...params, cooldownHours: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label-text">Playback Speed</label>
              <select
                className="input-field"
                value={params.simulationSpeed}
                onChange={(e) =>
                  setParams({
                    ...params,
                    simulationSpeed: e.target.value as AutoScalingParams['simulationSpeed'],
                  })
                }
              >
                <option value="0.5x">0.5x (Slow)</option>
                <option value="1x">1x (Normal)</option>
                <option value="2x">2x (Fast)</option>
                <option value="4x">4x (Rapid)</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Per-Instance Sizing
            </p>
            <div className="grid gap-3 grid-cols-3">
              <div>
                <label className="label-text">vCPU</label>
                <input
                  type="number"
                  min={1}
                  max={64}
                  className="input-field"
                  value={params.instanceVcpu}
                  onChange={(e) =>
                    setParams({ ...params, instanceVcpu: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="label-text">RAM GB</label>
                <input
                  type="number"
                  min={1}
                  max={256}
                  className="input-field"
                  value={params.instanceRamGb}
                  onChange={(e) =>
                    setParams({ ...params, instanceRamGb: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="label-text">Disk GB</label>
                <input
                  type="number"
                  min={10}
                  max={2000}
                  className="input-field"
                  value={params.instanceStorageGb}
                  onChange={(e) =>
                    setParams({ ...params, instanceStorageGb: Number(e.target.value) })
                  }
                />
              </div>
            </div>
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            <Activity className="h-4 w-4" />
            {busy ? 'Simulating...' : 'Run Simulation'}
          </button>

          {result && (
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">
                Scrubber: Hour {currentSnapshot?.hourLabel ?? '00:00'}
              </div>
              <input
                type="range"
                min={0}
                max={23}
                value={visibleHour}
                onChange={(e) => {
                  setPlaying(false);
                  setVisibleHour(Number(e.target.value));
                }}
                className="mt-2 w-full accent-indigo-600"
              />
              {currentSnapshot && (
                <p className="mt-1.5 text-[11px] text-slate-500">{currentSnapshot.note}</p>
              )}
            </div>
          )}
        </form>

        {/* Charts & KPIs */}
        <div className="space-y-6 lg:col-span-8">
          {result && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="24h Auto-Scaled Cost"
                  value={formatINR(result.summary.total24hCost)}
                  sublabel={`30d proj: ${formatINR(result.summary.projected30DayCost, 0)}`}
                  icon={<Activity className="h-5 w-5" />}
                  tone="indigo"
                />
                <StatCard
                  label="Savings vs Static Max"
                  value={`${result.summary.savingsPercentVsStaticMax}%`}
                  sublabel={`Saved ${formatINR(result.summary.savingsVsStaticMax)}`}
                  icon={<TrendingDown className="h-5 w-5" />}
                  tone="emerald"
                />
                <StatCard
                  label="Scaling Events"
                  value={`${result.summary.totalScaleUpEvents}↑ / ${result.summary.totalScaleDownEvents}↓`}
                  sublabel={`Peak: ${result.summary.peakInstances} inst (avg ${result.summary.avgInstances})`}
                  icon={<Activity className="h-5 w-5" />}
                  tone="amber"
                />
                <StatCard
                  label="Requests Handled"
                  value={formatNumber(result.summary.totalRequestsHandled)}
                  sublabel={`Peak CPU: ${result.summary.peakCpuUtilization}%`}
                  icon={<Activity className="h-5 w-5" />}
                  tone="sky"
                />
              </div>

              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  CPU Utilization vs Active Instances (24 Hours)
                </h3>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="hourLabel" tick={{ fontSize: 11 }} />
                      <YAxis
                        yAxisId="left"
                        domain={[0, 100]}
                        tick={{ fontSize: 11 }}
                        label={{ value: 'CPU %', angle: -90, position: 'insideLeft', fontSize: 11 }}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        allowDecimals={false}
                        tick={{ fontSize: 11 }}
                        label={{ value: 'Instances', angle: 90, position: 'insideRight', fontSize: 11 }}
                      />
                      <Tooltip />
                      <Legend />
                      <ReferenceLine
                        yAxisId="left"
                        y={params.scaleUpCpuThreshold}
                        stroke="#ef4444"
                        strokeDasharray="4 4"
                      />
                      <ReferenceLine
                        yAxisId="left"
                        y={params.scaleDownCpuThreshold}
                        stroke="#10b981"
                        strokeDasharray="4 4"
                      />
                      <Bar
                        yAxisId="right"
                        dataKey="instances"
                        name="Active Instances"
                        fill="#c7d2fe"
                        radius={[4, 4, 0, 0]}
                      />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="cpu"
                        name="CPU %"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        dot={{ r: 2.5 }}
                      />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="memory"
                        name="Memory %"
                        stroke="#0ea5e9"
                        strokeWidth={1.8}
                        dot={false}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Cumulative Cost: Auto-Scaling vs Static Max Capacity
                </h3>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="hourLabel" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: number) => formatINR(val)} />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="staticMaxCumulative"
                        name="Static Max Baseline"
                        stroke="#94a3b8"
                        fill="#e2e8f0"
                        fillOpacity={0.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="cumulativeCost"
                        name="Auto-Scaled Cost"
                        stroke="#10b981"
                        fill="#a7f3d0"
                        fillOpacity={0.55}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Scaling Events Log */}
      {result && (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Scaling Events Log ({result.events.length})
            </h3>
            <span className="text-xs text-slate-500">Rate card: {result.rateCardName}</span>
          </div>
          {result.events.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No scaling actions triggered with these thresholds.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Hour</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Instances</th>
                    <th className="px-4 py-2.5">CPU</th>
                    <th className="px-4 py-2.5">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.events.map((ev, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-700">
                        {ev.hourLabel}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`rounded-full px-2 py-0.5 font-semibold ${
                            ev.action === 'scale_up'
                              ? 'bg-rose-50 text-rose-700'
                              : ev.action === 'scale_down'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {ev.action.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {ev.fromInstances} → {ev.toInstances}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{ev.cpuUtilization}%</td>
                      <td className="px-4 py-2.5 text-slate-600">{ev.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
