import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusStamp from '../../components/StatusStamp';
import client from '../../api/client';

export default function DirectorDashboard() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    client.get('/dashboard/director').then(({ data }) => setData(data));
  }, []);

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Director</div>
          <h1 className="page-title">Dashboard</h1>
        </div>
        <a className="btn" href="/pending">Review Pending Approvals</a>
      </div>

      {data && (
        <div className="stat-grid">
          <div className="stat-card">
            <div className="stat-label">Pending Approval</div>
            <div className="stat-value">{data.pendingApprovalCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Pending Amount</div>
            <div className="stat-value">₹{Number(data.totalPendingAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Approved Today</div>
            <div className="stat-value">{data.approvedToday}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Rejected Today</div>
            <div className="stat-value">{data.rejectedToday}</div>
          </div>
        </div>
      )}

      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Recent Voucher Activity</h2>
      {data && data.recentActivity.length === 0 && (
        <div className="card empty-state"><h3>No activity yet</h3></div>
      )}
      {data && data.recentActivity.length > 0 && (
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
              {data.recentActivity.map((v) => (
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
