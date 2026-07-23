import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusStamp from '../../components/StatusStamp';
import client from '../../api/client';

export default function PendingApprovals() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    client.get('/vouchers/pending/list').then(({ data }) => setVouchers(data.vouchers)).finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Director</div>
          <h1 className="page-title">Pending Approvals</h1>
        </div>
      </div>

      {loading && <p>Loading…</p>}

      {!loading && vouchers.length === 0 && (
        <div className="card empty-state">
          <h3>Nothing waiting on you</h3>
          <p>All submitted vouchers have been reviewed.</p>
        </div>
      )}

      {!loading && vouchers.length > 0 && (
        <div className="card" style={{ padding: 0 }}>
          <table className="ledger">
            <thead>
              <tr>
                <th>Voucher #</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Title</th>
                <th>Amount</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map((v) => (
                <tr key={v.id} className="clickable" onClick={() => navigate(`/voucher/${v.id}`)}>
                  <td className="voucher-num">{v.voucher_number}</td>
                  <td>{v.employee_name}</td>
                  <td>{v.department}</td>
                  <td>{v.expense_title}</td>
                  <td className="amount">₹{Number(v.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td>{new Date(v.created_at).toLocaleDateString()}</td>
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
