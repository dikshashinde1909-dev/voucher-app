import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import StatusStamp from '../components/StatusStamp';
import client from '../api/client';

const STATUS_OPTIONS = ['', 'draft', 'pending', 'approved', 'rejected'];

export default function AllVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');

  const load = () => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (status) params.status = status;
    params.sortBy = sortBy;
    params.sortDir = sortDir;
    client.get('/vouchers', { params }).then(({ data }) => setVouchers(data.vouchers)).finally(() => setLoading(false));
  };

  useEffect(load, [status, sortBy, sortDir]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    load();
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">All Records</div>
          <h1 className="page-title">All Vouchers</h1>
        </div>
      </div>

      <form className="filters-bar" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          placeholder="Search voucher #, employee, or title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s ? s[0].toUpperCase() + s.slice(1) : 'All Statuses'}</option>)}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="created_at">Sort: Created Date</option>
          <option value="expense_date">Sort: Expense Date</option>
          <option value="amount">Sort: Amount</option>
          <option value="voucher_number">Sort: Voucher Number</option>
          <option value="status">Sort: Status</option>
        </select>
        <select value={sortDir} onChange={(e) => setSortDir(e.target.value)}>
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
        <button className="btn btn-secondary btn-sm" type="submit">Search</button>
      </form>

      {loading && <p>Loading…</p>}

      {!loading && vouchers.length === 0 && (
        <div className="card empty-state">
          <h3>No vouchers match these filters</h3>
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
                <th>Category</th>
                <th>Amount</th>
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
                  <td>{v.expense_category}</td>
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
