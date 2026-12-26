import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './context/AuthContext';
import { AutoScalingPage } from './pages/AutoScalingPage';
import { ComparisonMatrixPage } from './pages/ComparisonMatrixPage';
import { CostCalculatorPage } from './pages/CostCalculatorPage';
import { DashboardPage } from './pages/DashboardPage';
import { DeploymentAdvisorPage } from './pages/DeploymentAdvisorPage';
import { LoginPage } from './pages/LoginPage';
import { RateCardPage } from './pages/RateCardPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServiceAdvisorPage } from './pages/ServiceAdvisorPage';

function ProtectedShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-medium text-slate-600">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/*"
        element={
          <ProtectedShell>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/service-advisor" element={<ServiceAdvisorPage />} />
              <Route path="/deployment-advisor" element={<DeploymentAdvisorPage />} />
              <Route path="/cost-calculator" element={<CostCalculatorPage />} />
              <Route path="/autoscaling" element={<AutoScalingPage />} />
              <Route path="/rate-card" element={<RateCardPage />} />
              <Route path="/matrix" element={<ComparisonMatrixPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </ProtectedShell>
        }
      />
    </Routes>
  );
}
