import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import VoucherForm from '../../components/VoucherForm';
import client from '../../api/client';

export default function CreateVoucher() {
  const navigate = useNavigate();

  const handleCreate = async (form) => {
    const { data } = await client.post('/vouchers', form);
    navigate(`/voucher/${data.voucher.id}`);
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <div className="page-eyebrow">Employee</div>
          <h1 className="page-title">Create Voucher</h1>
        </div>
      </div>
      <VoucherForm onSubmit={handleCreate} submitLabel="Save Draft" />
    </Layout>
  );
}
