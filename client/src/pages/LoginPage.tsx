import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Calculator,
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { HealthResponse } from '../types/api';

const EVALUATOR_TEST_EMAIL = 'evaluator@abes.ac.in';
const EVALUATOR_TEST_PASSWORD = 'CloudWise@2026';

export function LoginPage() {
  const navigate = useNavigate();
  const { user, login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    if (user) {
      navigate('/', { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        // leave null
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickEvaluatorLogin() {
    setMode('login');
    setEmail(EVALUATOR_TEST_EMAIL);
    setPassword(EVALUATOR_TEST_PASSWORD);
    setError(null);
    setSubmitting(true);
    try {
      await login(EVALUATOR_TEST_EMAIL, EVALUATOR_TEST_PASSWORD);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluator login failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Hero Panel */}
      <div className="relative flex flex-col justify-between bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900 px-8 py-10 text-white lg:col-span-6 lg:px-12 lg:py-12">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/20 ring-1 ring-white/20">
              <Cloud className="h-6 w-6 text-indigo-200" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight">CloudWise</div>
              <div className="text-xs font-medium text-indigo-200/90">
                Cloud Hackathon 2026 · 25VA302 · Problem 2
              </div>
            </div>
          </div>

          <h1 className="mt-10 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Service-Model, Cost Advisor & 24h Auto-Scaling Simulator
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-indigo-100/80">
            Academic cloud decision platform powered by the fictional{' '}
            <span className="font-semibold text-white">ABES Cloud Rate Card</span>. Compare
            IaaS, PaaS, and SaaS stacks, evaluate deployment models, and simulate 24-hour
            elasticity with zero paid cloud services.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: Layers,
                title: 'IaaS / PaaS / SaaS Advisor',
                desc: 'Transparent rule-based scoring & rationale.',
              },
              {
                icon: ShieldCheck,
                title: 'Deployment Advisor',
                desc: 'Public, Private, Hybrid & Community Cloud.',
              },
              {
                icon: Calculator,
                title: 'ABES Cloud Rate Card',
                desc: 'Monthly & annual INR cost comparison.',
              },
              {
                icon: Activity,
                title: '24h Auto-Scaling Sim',
                desc: 'CPU thresholds, cooldowns & savings charts.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <Icon className="h-5 w-5 text-indigo-300" />
                <div className="mt-2.5 text-sm font-semibold">{title}</div>
                <div className="mt-0.5 text-xs text-indigo-100/75">{desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Health Pill */}
        <div className="mt-10 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {health ? 'API & Health Endpoint Online' : 'Connecting to backend /health...'}
            </div>
            {health && (
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-indigo-100">
                commit: {health.commit}
              </span>
            )}
          </div>
          {health && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-indigo-100/75">
              <span>Problem: {health.problem}</span>
              <span>Roll No: {health.roll_no}</span>
              <span>Storage: {health.storageBackend}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex items-center justify-center px-6 py-12 lg:col-span-6 lg:px-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
              <KeyRound className="h-3.5 w-3.5" />
              Evaluator & Student Portal
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
              {mode === 'login' ? 'Sign in to CloudWise' : 'Create a demo student account'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {mode === 'login'
                ? 'Use the dedicated evaluator test account below or your registered demo account.'
                : 'Register a local demo account to explore CloudWise.'}
            </p>
          </div>

          {/* Evaluator Quick Access Card */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Evaluator Test Login (For Marking Only)
                </div>
                <div className="mt-2 space-y-0.5 font-mono text-xs text-slate-800">
                  <div>
                    <span className="text-slate-500">Email:</span> {EVALUATOR_TEST_EMAIL}
                  </div>
                  <div>
                    <span className="text-slate-500">Password:</span> {EVALUATOR_TEST_PASSWORD}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-emerald-900/75">
                  Disposable test account made only for evaluation. Never enter personal passwords.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleQuickEvaluatorLogin}
              disabled={submitting}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              One-Click Sign In as Evaluator
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-lg py-2 transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="name">
                  Full Name
                </label>
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ananya Sharma"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="email">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="evaluator@abes.ac.in"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Sign In' : 'Create Account & Sign In'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500">
            Zero-cost academic simulation · Fictional ABES Cloud rates · Free tier only
          </p>
        </div>
      </div>
    </div>
  );
}
