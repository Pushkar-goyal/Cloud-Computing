import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Calculator,
  Cloud,
  FileBarChart2,
  Grid2x2,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Tags,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { cn } from '../lib/format';
import type { HealthResponse } from '../types/api';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/service-advisor', label: 'Service Advisor', icon: Layers },
  { to: '/deployment-advisor', label: 'Deployment Advisor', icon: ShieldCheck },
  { to: '/cost-calculator', label: 'Cost Calculator', icon: Calculator },
  { to: '/autoscaling', label: '24h Auto-Scaling', icon: Activity },
  { to: '/rate-card', label: 'Rate Card', icon: Tags },
  { to: '/matrix', label: 'Comparison Matrix', icon: Grid2x2 },
  { to: '/reports', label: 'History & Reports', icon: FileBarChart2 },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  async function handleSignOut() {
    await logout();
    navigate('/login', { replace: true });
  }

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    api
      .health()
      .then((res) => {
        if (active) {
          setHealth(res);
          setHealthError(false);
        }
      })
      .catch(() => {
        if (active) setHealthError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden no-print">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">CloudWise</div>
            <div className="text-[11px] text-slate-500">25VA302 Cloud Simulator</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((v) => !v)}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 no-print',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900">CloudWise</div>
            <div className="text-[11px] font-medium text-slate-500">ABES Cloud Advisor</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-2.5 border-t border-slate-200 p-4">
          {user && (
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                    <UserCheck className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                    <span className="truncate">{user.name}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-slate-500">{user.email}</div>
                </div>
                <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-700">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 p-3 text-xs">
            <div className="flex items-center gap-2 font-semibold text-slate-700">
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  health ? 'bg-emerald-500' : healthError ? 'bg-rose-500' : 'bg-amber-400'
                )}
              />
              {health ? 'API Online' : healthError ? 'API Unreachable' : 'Checking API...'}
            </div>
            {health && (
              <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                <p>
                  Storage: <span className="font-semibold text-slate-700">{health.storageBackend}</span>
                </p>
                <p>
                  Commit: <span className="font-mono font-semibold text-slate-700">{health.commit}</span>
                </p>
              </div>
            )}
            <p className="mt-2 border-t border-slate-200 pt-2 text-[11px] leading-snug text-slate-500">
              Zero-cost academic simulation using fictional ABES Cloud rates.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
