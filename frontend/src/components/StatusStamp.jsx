const LABELS = {
  draft: 'Draft',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

export default function StatusStamp({ status, large = false }) {
  const cls = `stamp stamp-${status} ${large ? 'stamp-large' : ''}`.trim();
  return <span className={cls}>{LABELS[status] || status}</span>;
}
