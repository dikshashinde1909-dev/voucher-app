import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../../components/Layout';
import VoucherForm from '../../components/VoucherForm';
import client from '../../api/client';

export default function EditVoucher() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    client.get(`/vouchers/${id}`)
      .then(({ data }) => setVoucher(data.voucher))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load voucher.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpdate = async (form) => {
    await client.put(`/vouchers/${id}`, form);
    navigate(`/voucher/${id}`);
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Employee</div>
          <h1 className="page-title">Edit Draft Voucher</h1>
        </div>
      </div>

      {loading && <p>Loading…</p>}
      {error && <div className="alert alert-error">{error}</div>}
      {voucher && voucher.status !== 'draft' && (
        <div className="alert alert-error">Only draft vouchers can be edited.</div>
      )}
      {voucher && voucher.status === 'draft' && (
        <VoucherForm initial={voucher} onSubmit={handleUpdate} submitLabel="Save Changes" />
      )}
    </Layout>
  );
}
