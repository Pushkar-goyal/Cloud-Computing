import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AutoScalingPage } from './pages/AutoScalingPage';
import { ComparisonMatrixPage } from './pages/ComparisonMatrixPage';
import { CostCalculatorPage } from './pages/CostCalculatorPage';
import { DashboardPage } from './pages/DashboardPage';
import { DeploymentAdvisorPage } from './pages/DeploymentAdvisorPage';
import { RateCardPage } from './pages/RateCardPage';
import { ReportsPage } from './pages/ReportsPage';
import { ServiceAdvisorPage } from './pages/ServiceAdvisorPage';

export default function App() {
  return (
    <Layout>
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
    </Layout>
  );
}
