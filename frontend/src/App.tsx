import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardPage from './pages/DashboardPage';
import RunConfigPage from './pages/RunConfigPage';
import AgentRuntimePanel from './pages/AgentRuntimePanel';
import ResultsPage from './pages/ResultsPage';
import HistoryPage from './pages/HistoryPage';
import CreditsPage from './pages/CreditsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token');
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <>
      <ToastProvider />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/run" element={<ProtectedRoute><RunConfigPage /></ProtectedRoute>} />
        <Route path="/run/active" element={<ProtectedRoute><AgentRuntimePanel /></ProtectedRoute>} />
        <Route path="/run/results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
        <Route path="/credits" element={<ProtectedRoute><CreditsPage /></ProtectedRoute>} />
      </Routes>
    </>
  );
}
