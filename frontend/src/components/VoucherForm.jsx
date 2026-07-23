import { useState } from 'react';

const CATEGORIES = ['Travel', 'Meals & Entertainment', 'Office Supplies', 'Accommodation', 'Communication', 'Training', 'Other'];

export default function VoucherForm({ initial, onSubmit, submitLabel = 'Save Draft' }) {
  const [form, setForm] = useState({
    department: initial?.department || '',
    expense_title: initial?.expense_title || '',
    expense_category: initial?.expense_category || CATEGORIES[0],
    expense_date: initial?.expense_date ? initial.expense_date.slice(0, 10) : '',
    amount: initial?.amount || '',
    expense_description: initial?.expense_description || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card">
      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-grid">
        <div className="field">
          <label htmlFor="department">Department</label>
          <input id="department" value={form.department} onChange={update('department')} required placeholder="e.g. Engineering" />
        </div>

        <div className="field">
          <label htmlFor="expense_category">Expense Category</label>
          <select id="expense_category" value={form.expense_category} onChange={update('expense_category')} required>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="field span-2">
          <label htmlFor="expense_title">Expense Title</label>
          <input id="expense_title" value={form.expense_title} onChange={update('expense_title')} required placeholder="e.g. Client visit taxi fare" />
        </div>

        <div className="field">
          <label htmlFor="expense_date">Expense Date</label>
          <input id="expense_date" type="date" value={form.expense_date} onChange={update('expense_date')} required />
        </div>

        <div className="field">
          <label htmlFor="amount">Amount (₹)</label>
          <input id="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={update('amount')} required />
        </div>

        <div className="field span-2">
          <label htmlFor="expense_description">Description</label>
          <textarea id="expense_description" value={form.expense_description} onChange={update('expense_description')} placeholder="Additional details about this expense" />
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <button className="btn" type="submit" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
