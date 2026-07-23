import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import StatusStamp from '../../components/StatusStamp';
import client from '../../api/client';

export default function MyVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    client.get('/vouchers/mine').then(({ data }) => setVouchers(data.vouchers)).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this draft voucher? This cannot be undone.')) return;
    await client.delete(`/vouchers/${id}`);
    load();
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Employee</div>
          <h1 className="page-title">My Vouchers</h1>
        </div>
        <a className="btn" href="/create">+ New Voucher</a>
      </div>

      {loading && <p>Loading…</p>}

      {!loading && vouchers.length === 0 && (
        <div className="card empty-state">
          <h3>No vouchers yet</h3>
          <p>Create your first expense voucher to get started.</p>
        </div>
      )}

      {!loading && vouchers.length > 0 && (
        <div className="card" style={{ padding: 0 }}>
          <table className="ledger">
            <thead>
              <tr>
                <th>Voucher #</th>
                <th>Title</th>
                <th>Category</th>
                <th>Expense Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map((v) => (
                <tr key={v.id} className="clickable" onClick={() => navigate(`/voucher/${v.id}`)}>
                  <td className="voucher-num">{v.voucher_number}</td>
                  <td>{v.expense_title}</td>
                  <td>{v.expense_category}</td>
                  <td>{new Date(v.expense_date).toLocaleDateString()}</td>
                  <td className="amount">₹{Number(v.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                  <td><StatusStamp status={v.status} /></td>
                  <td>
                    {v.status === 'draft' && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/edit/${v.id}`); }}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={(e) => handleDelete(e, v.id)}>Delete</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
