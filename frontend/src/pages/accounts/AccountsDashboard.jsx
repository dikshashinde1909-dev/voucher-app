import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusStamp from '../../components/StatusStamp';
import client from '../../api/client';

export default function AccountsDashboard() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    client.get('/dashboard/accounts').then(({ data }) => setData(data));
  }, []);

  const summary = data?.summary;

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Accounts Team</div>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <a className="btn" href="/all">View All Vouchers</a>
      </div>

      {summary && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Total Vouchers</div>
            <div className="stat-value">{summary.totalCount}</div>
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
            <div className="stat-label">Total Approved Expense</div>
            <div className="stat-value">₹{Number(summary.approvedAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>
      )}

      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Recently Approved Vouchers</h2>
      {data && data.recentApproved.length === 0 && (
        <div className="card empty-state"><h3>No approved vouchers yet</h3></div>
      )}
      {data && data.recentApproved.length > 0 && (
        <div className="card" style={{ padding: 0 }}>
          <table className="ledger">
            <thead>
              <tr>
                <th>Voucher #</th>
                <th>Employee</th>
                <th>Title</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentApproved.map((v) => (
                <tr key={v.id} className="clickable" onClick={() => navigate(`/voucher/${v.id}`)}>
                  <td className="voucher-num">{v.voucher_number}</td>
                  <td>{v.employee_name}</td>
                  <td>{v.expense_title}</td>
                  <td className="amount">₹{Number(v.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td><StatusStamp status={v.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
