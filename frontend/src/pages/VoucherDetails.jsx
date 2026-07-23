import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import StatusStamp from '../components/StatusStamp';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function VoucherDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const fileInputRef = useRef(null);

  const load = () => {
    setLoading(true);
    client.get(`/vouchers/${id}`)
      .then(({ data }) => setVoucher(data.voucher))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load voucher.'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id]);

  const handleSignatureUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('signature', file);
      await client.post(`/vouchers/${id}/signature`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to upload signature.');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    setBusy(true);
    setError('');
    try {
      await client.post(`/vouchers/${id}/submit`);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit voucher.');
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    setBusy(true);
    setError('');
    try {
      await client.post(`/vouchers/${id}/approve`);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve voucher.');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setError('Please provide a rejection reason.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await client.post(`/vouchers/${id}/reject`, { rejection_reason: rejectReason });
      setShowReject(false);
      load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject voucher.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Layout><p>Loading…</p></Layout>;
  if (error && !voucher) return <Layout><div className="alert alert-error">{error}</div></Layout>;
  if (!voucher) return null;

  const isOwnerEmployee = user.role === 'employee' && voucher.employee_id === user.id;
  const isDirector = user.role === 'director';

  return (
    <Layout>
      <div className="detail-header">
        <div>
          <div className="page-eyebrow">Voucher Details</div>
          <h1 className="page-title voucher-num">{voucher.voucher_number}</h1>
        </div>
        <StatusStamp status={voucher.status} large />
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="detail-section">
          <h3>Basic Information</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Voucher Date</div><div className="value">{new Date(voucher.voucher_date).toLocaleDateString()}</div></div>
            <div className="detail-item"><div className="label">Expense Date</div><div className="value">{new Date(voucher.expense_date).toLocaleDateString()}</div></div>
            <div className="detail-item"><div className="label">Department</div><div className="value">{voucher.department}</div></div>
            <div className="detail-item"><div className="label">Category</div><div className="value">{voucher.expense_category}</div></div>
            <div className="detail-item span-2"><div className="label">Expense Title</div><div className="value">{voucher.expense_title}</div></div>
            <div className="detail-item span-2"><div className="label">Description</div><div className="value">{voucher.expense_description || '—'}</div></div>
            <div className="detail-item"><div className="label">Amount</div><div className="value amount">₹{Number(voucher.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div></div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Employee</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Name</div><div className="value">{voucher.employee_name}</div></div>
            <div className="detail-item"><div className="label">Employee ID</div><div className="value">{voucher.employee_code || '—'}</div></div>
          </div>
        </div>

        <div className="detail-section">
          <h3>Signatures</h3>
          <div className="sig-pair">
            <div className="sig-block">
              <div className="label" style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 8 }}>Employee Signature</div>
              {voucher.employee_signature_url
                ? <img src={voucher.employee_signature_url} alt="Employee signature" />
                : <span className="missing">Not uploaded</span>}
            </div>
            <div className="sig-block">
              <div className="label" style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 8 }}>Director Signature</div>
              {voucher.director_signature_url
                ? <img src={voucher.director_signature_url} alt="Director signature" />
                : <span className="missing">Not yet signed</span>}
            </div>
          </div>
        </div>

        {(voucher.status === 'approved' || voucher.status === 'rejected') && (
          <div className="detail-section">
            <h3>Approval Information</h3>
            <div className="detail-grid">
              {voucher.status === 'approved' && (
                <div className="detail-item"><div className="label">Approval Date</div><div className="value">{new Date(voucher.approval_date).toLocaleString()}</div></div>
              )}
              {voucher.status === 'rejected' && (
                <div className="detail-item span-2"><div className="label">Rejection Reason</div><div className="value">{voucher.rejection_reason}</div></div>
              )}
            </div>
          </div>
        )}

        <div className="detail-section" style={{ marginBottom: 0 }}>
          <h3>Audit</h3>
          <div className="detail-grid">
            <div className="detail-item"><div className="label">Created</div><div className="value">{new Date(voucher.created_at).toLocaleString()}</div></div>
            <div className="detail-item"><div className="label">Last Updated</div><div className="value">{new Date(voucher.updated_at).toLocaleString()}</div></div>
          </div>
        </div>
      </div>

      {/* Employee actions on their own draft */}
      {isOwnerEmployee && voucher.status === 'draft' && (
        <div className="card">
          <h3 style={{ fontFamily: 'var(--body-font)', fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-soft)', marginBottom: 14 }}>Complete &amp; Submit</h3>
          {!voucher.employee_signature_url && (
            <div className="signature-box" style={{ marginBottom: 14 }}>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--ink-soft)' }}>Upload your signature to enable submission.</p>
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleSignatureUpload} disabled={busy} />
            </div>
          )}
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary" onClick={() => navigate(`/edit/${voucher.id}`)} disabled={busy}>Edit Voucher</button>
            <button className="btn" onClick={handleSubmit} disabled={busy || !voucher.employee_signature_url}>
              {busy ? 'Submitting…' : 'Submit for Approval'}
            </button>
          </div>
        </div>
      )}

      {/* Director actions on pending vouchers */}
      {isDirector && voucher.status === 'pending' && (
        <div className="card">
          <h3 style={{ fontFamily: 'var(--body-font)', fontSize: 14, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-soft)', marginBottom: 14 }}>Review Voucher</h3>
          {!voucher.director_signature_url && (
            <div className="signature-box" style={{ marginBottom: 14 }}>
              <p style={{ margin: '0 0 10px', fontSize: 13, color: 'var(--ink-soft)' }}>Upload your signature to enable approval.</p>
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleSignatureUpload} disabled={busy} />
            </div>
          )}

          {showReject && (
            <div className="field" style={{ marginBottom: 14 }}>
              <label htmlFor="rejection_reason">Rejection Reason</label>
              <textarea id="rejection_reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Explain why this voucher is being rejected" />
            </div>
          )}

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-approve" onClick={handleApprove} disabled={busy || !voucher.director_signature_url}>
              {busy ? 'Working…' : 'Approve'}
            </button>
            {!showReject && (
              <button className="btn btn-reject" onClick={() => setShowReject(true)} disabled={busy}>Reject</button>
            )}
            {showReject && (
              <>
                <button className="btn btn-reject" onClick={handleReject} disabled={busy}>Confirm Reject</button>
                <button className="btn btn-secondary" onClick={() => setShowReject(false)} disabled={busy}>Cancel</button>
              </>
            )}
          </div>
        </div>
      )}
    </Layout>
  );
}
