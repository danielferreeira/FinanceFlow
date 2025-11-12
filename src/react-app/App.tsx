import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router";
import DashboardPage from "@/react-app/pages/Dashboard";

export default function App() {
  // Don't let React Router handle API routes - they should be handled by the backend
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/api/')) {
    return null;
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
      </Routes>
    </Router>
  );
}
