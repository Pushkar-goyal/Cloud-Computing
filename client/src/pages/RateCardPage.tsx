import React, { useEffect, useState } from 'react';
import { RotateCcw, Save, Tags } from 'lucide-react';
import { AlertBanner, LoadingState, PageHeader } from '../components/SharedUI';
import { api } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type { RateCardDoc } from '../types/api';

export function RateCardPage() {
  const [active, setActive] = useState<RateCardDoc | null>(null);
  const [disclaimer, setDisclaimer] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
    cpuRatePerVcpuMonth: 250,
    ramRatePerGbMonth: 100,
    storageRatePerGbMonth: 5,
    dataTransferRatePerGb: 2,
    databaseRatePerInstanceMonth: 500,
    platformRatePerAppMonth: 300,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; message: string } | null>(null);

  const load = () => {
    setLoading(true);
    api
      .getRateCards()
      .then((res) => {
        setActive(res.active);
        setDisclaimer(res.disclaimer);
        setForm({
          name: res.active.name,
          description: res.active.description,
          cpuRatePerVcpuMonth: res.active.cpuRatePerVcpuMonth,
          ramRatePerGbMonth: res.active.ramRatePerGbMonth,
          storageRatePerGbMonth: res.active.storageRatePerGbMonth,
          dataTransferRatePerGb: res.active.dataTransferRatePerGb,
          databaseRatePerInstanceMonth: res.active.databaseRatePerInstanceMonth,
          platformRatePerAppMonth: res.active.platformRatePerAppMonth,
        });
      })
      .catch((err: Error) => setFeedback({ type: 'error', message: err.message }))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setSaving(true);
    setFeedback(null);
    try {
      const updated = await api.updateRateCard(active.id, {
        ...form,
        cpuRatePerVcpuMonth: Number(form.cpuRatePerVcpuMonth),
        ramRatePerGbMonth: Number(form.ramRatePerGbMonth),
        storageRatePerGbMonth: Number(form.storageRatePerGbMonth),
        dataTransferRatePerGb: Number(form.dataTransferRatePerGb),
        databaseRatePerInstanceMonth: Number(form.databaseRatePerInstanceMonth),
        platformRatePerAppMonth: Number(form.platformRatePerAppMonth),
      });
      setActive(updated);
      setFeedback({ type: 'success', message: 'Rate card updated successfully.' });
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const reset = await api.resetRateCard();
      setActive(reset);
      setForm({
        name: reset.name,
        description: reset.description,
        cpuRatePerVcpuMonth: reset.cpuRatePerVcpuMonth,
        ramRatePerGbMonth: reset.ramRatePerGbMonth,
        storageRatePerGbMonth: reset.storageRatePerGbMonth,
        dataTransferRatePerGb: reset.dataTransferRatePerGb,
        databaseRatePerInstanceMonth: reset.databaseRatePerInstanceMonth,
        platformRatePerAppMonth: reset.platformRatePerAppMonth,
      });
      setFeedback({ type: 'success', message: 'Reset to default fictional ABES Cloud Rate Card.' });
    } catch (err) {
      setFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading ABES Cloud Rate Card..." />;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Fictional Billing Basis"
        title="ABES Cloud Rate Card"
        description="Inspect or customize unit prices in INR/month. Use this to apply your roll-number personal variant multipliers from the problem statement PDF."
        actions={
          <button type="button" onClick={handleReset} disabled={saving} className="btn-secondary">
            <RotateCcw className="h-4 w-4" /> Reset Defaults
          </button>
        }
      />

      {disclaimer && <AlertBanner type="info" message={disclaimer} />}
      {feedback && <AlertBanner type={feedback.type} message={feedback.message} />}

      <form onSubmit={handleSave} className="card space-y-5 p-6">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <Tags className="h-5 w-5 text-indigo-600" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">Active Rate Schedule (INR)</h2>
            {active && (
              <p className="text-xs text-slate-500">
                Last updated: {formatDateTime(active.updatedAt)}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label-text">Rate Card Name</label>
            <input
              type="text"
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Description</label>
            <input
              type="text"
              className="input-field"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="label-text">vCPU Rate (₹ / vCPU / mo)</label>
            <input
              type="number"
              min={0.01}
              step="any"
              className="input-field"
              value={form.cpuRatePerVcpuMonth}
              onChange={(e) => setForm({ ...form, cpuRatePerVcpuMonth: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label-text">RAM Rate (₹ / GB / mo)</label>
            <input
              type="number"
              min={0.01}
              step="any"
              className="input-field"
              value={form.ramRatePerGbMonth}
              onChange={(e) => setForm({ ...form, ramRatePerGbMonth: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label-text">Block Storage (₹ / GB / mo)</label>
            <input
              type="number"
              min={0}
              step="any"
              className="input-field"
              value={form.storageRatePerGbMonth}
              onChange={(e) => setForm({ ...form, storageRatePerGbMonth: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label-text">Data Transfer (₹ / GB)</label>
            <input
              type="number"
              min={0}
              step="any"
              className="input-field"
              value={form.dataTransferRatePerGb}
              onChange={(e) => setForm({ ...form, dataTransferRatePerGb: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label-text">Managed DB (₹ / inst / mo)</label>
            <input
              type="number"
              min={0}
              step="any"
              className="input-field"
              value={form.databaseRatePerInstanceMonth}
              onChange={(e) =>
                setForm({ ...form, databaseRatePerInstanceMonth: Number(e.target.value) })
              }
            />
          </div>
          <div>
            <label className="label-text">Platform App (₹ / app / mo)</label>
            <input
              type="number"
              min={0}
              step="any"
              className="input-field"
              value={form.platformRatePerAppMonth}
              onChange={(e) =>
                setForm({ ...form, platformRatePerAppMonth: Number(e.target.value) })
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Rate Card'}
          </button>
        </div>
      </form>
    </div>
  );
}
