import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import VoucherDetails from './pages/VoucherDetails';
import AllVouchers from './pages/AllVouchers';

import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import CreateVoucher from './pages/employee/CreateVoucher';
import EditVoucher from './pages/employee/EditVoucher';
import MyVouchers from './pages/employee/MyVouchers';

import DirectorDashboard from './pages/director/DirectorDashboard';
import PendingApprovals from './pages/director/PendingApprovals';

import AccountsDashboard from './pages/accounts/AccountsDashboard';

function RoleHome() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'employee') return <EmployeeDashboard />;
  if (user.role === 'director') return <DirectorDashboard />;
  if (user.role === 'accounts') return <AccountsDashboard />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/" element={<ProtectedRoute><RoleHome /></ProtectedRoute>} />

          <Route path="/create" element={<ProtectedRoute roles={['employee']}><CreateVoucher /></ProtectedRoute>} />
          <Route path="/edit/:id" element={<ProtectedRoute roles={['employee']}><EditVoucher /></ProtectedRoute>} />
          <Route path="/mine" element={<ProtectedRoute roles={['employee']}><MyVouchers /></ProtectedRoute>} />

          <Route path="/pending" element={<ProtectedRoute roles={['director']}><PendingApprovals /></ProtectedRoute>} />
          <Route path="/all" element={<ProtectedRoute roles={['director', 'accounts']}><AllVouchers /></ProtectedRoute>} />

          <Route path="/voucher/:id" element={<ProtectedRoute><VoucherDetails /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
