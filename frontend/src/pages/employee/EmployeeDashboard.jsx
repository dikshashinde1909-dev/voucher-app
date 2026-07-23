import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import client from '../../api/client';

export default function EmployeeDashboard() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    client.get('/dashboard/employee').then(({ data }) => setSummary(data.summary));
  }, []);

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Employee</div>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <a className="btn" href="/create">+ New Voucher</a>
      </div>

      {summary && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Total Vouchers</div>
            <div className="stat-value">{summary.totalCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Draft</div>
            <div className="stat-value">{summary.draft}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending Approval</div>
            <div className="stat-value">{summary.pending}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Approved</div>
            <div className="stat-value">{summary.approved}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Rejected</div>
            <div className="stat-value">{summary.rejected}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Amount Claimed</div>
            <div className="stat-value">₹{Number(summary.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>
      )}

      <div className="card">
        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
          Head to <a href="/mine" style={{ color: 'var(--brass-ink)', fontWeight: 600 }}>My Vouchers</a> to track status, or create a new voucher from the button above.
        </p>
      </div>
    </Layout>
  );
}
