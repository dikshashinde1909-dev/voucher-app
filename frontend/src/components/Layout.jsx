import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NAV_BY_ROLE = {
  employee: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/create', label: 'Create Voucher' },
    { to: '/mine', label: 'My Vouchers' },
  ],
  director: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/pending', label: 'Pending Approvals' },
    { to: '/all', label: 'All Vouchers' },
  ],
  accounts: [
    { to: '/', label: 'Dashboard', end: true },
    { to: '/all', label: 'All Vouchers' },
  ],
};

const ROLE_LABEL = {
  employee: 'Employee',
  director: 'Director',
  accounts: 'Accounts Team',
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const links = NAV_BY_ROLE[user?.role] || [];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">Voucher Register</div>
        <div className="sidebar-tagline">Expense Approval</div>

        <div className="sidebar-role">{ROLE_LABEL[user?.role]}</div>
        <div className="sidebar-user">{user?.name}</div>

        <ul className="nav-list">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink
                to={l.to}
                end={l.end}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <button className="logout-btn" onClick={handleLogout}>Log out</button>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}
