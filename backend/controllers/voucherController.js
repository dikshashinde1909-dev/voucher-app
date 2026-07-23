const pool = require('../config/db');

const REQUIRED_FIELDS = ['department', 'expense_title', 'expense_date', 'expense_category', 'amount'];

function validateVoucherPayload(body) {
  const missing = REQUIRED_FIELDS.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
  if (missing.length) {
    return `Missing required field(s): ${missing.join(', ')}.`;
  }
  if (Number(body.amount) <= 0) {
    return 'Amount must be greater than zero.';
  }
  return null;
}

async function generateVoucherNumber() {
  const year = new Date().getFullYear();
  const { rows } = await pool.query("SELECT nextval('voucher_number_seq') AS n");
  const n = String(rows[0].n).padStart(5, '0');
  return `VCH-${year}-${n}`;
}

// -------------------- Employee actions --------------------

async function createVoucher(req, res) {
  const error = validateVoucherPayload(req.body);
  if (error) return res.status(400).json({ error });

  const { department, expense_title, expense_category, expense_description, expense_date, amount, voucher_date } = req.body;

  try {
    const voucherNumber = await generateVoucherNumber();
    const { rows } = await pool.query(
      `INSERT INTO vouchers
        (voucher_number, voucher_date, expense_date, department, expense_title, expense_category, expense_description, amount, employee_id, status)
       VALUES ($1, COALESCE($2, CURRENT_DATE), $3, $4, $5, $6, $7, $8, $9, 'draft')
       RETURNING *`,
      [voucherNumber, voucher_date || null, expense_date, department, expense_title, expense_category, expense_description || null, amount, req.user.id]
    );
    res.status(201).json({ voucher: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create voucher.' });
  }
}

async function updateVoucher(req, res) {
  const { id } = req.params;
  const error = validateVoucherPayload(req.body);
  if (error) return res.status(400).json({ error });

  try {
    const existing = await getOwnedDraft(id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Draft voucher not found or you do not have permission to edit it.' });
    }

    const { department, expense_title, expense_category, expense_description, expense_date, amount, voucher_date } = req.body;
    const { rows } = await pool.query(
      `UPDATE vouchers SET
        department = $1, expense_title = $2, expense_category = $3, expense_description = $4,
        expense_date = $5, amount = $6, voucher_date = COALESCE($7, voucher_date)
       WHERE id = $8 RETURNING *`,
      [department, expense_title, expense_category, expense_description || null, expense_date, amount, voucher_date || null, id]
    );
    res.json({ voucher: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update voucher.' });
  }
}

async function deleteVoucher(req, res) {
  const { id } = req.params;
  try {
    const existing = await getOwnedDraft(id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Draft voucher not found or you do not have permission to delete it.' });
    }
    await pool.query('DELETE FROM vouchers WHERE id = $1', [id]);
    res.json({ message: 'Voucher deleted.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete voucher.' });
  }
}

async function getOwnedDraft(id, employeeId) {
  const { rows } = await pool.query(
    "SELECT * FROM vouchers WHERE id = $1 AND employee_id = $2 AND status = 'draft'",
    [id, employeeId]
  );
  return rows[0];
}

async function submitVoucher(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query('SELECT * FROM vouchers WHERE id = $1 AND employee_id = $2', [id, req.user.id]);
    const voucher = rows[0];

    if (!voucher) return res.status(404).json({ error: 'Voucher not found.' });
    if (voucher.status !== 'draft') return res.status(400).json({ error: 'Only draft vouchers can be submitted.' });
    if (!voucher.employee_signature_url) {
      return res.status(400).json({ error: 'Employee signature is required before submission.' });
    }

    const updated = await pool.query(
      "UPDATE vouchers SET status = 'pending' WHERE id = $1 RETURNING *",
      [id]
    );
    res.json({ voucher: updated.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit voucher.' });
  }
}

async function getMyVouchers(req, res) {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM vouchers WHERE employee_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json({ vouchers: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vouchers.' });
  }
}

// -------------------- Shared read access --------------------

async function getVoucherById(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      `SELECT v.*, u.name AS employee_name, u.employee_code
       FROM vouchers v JOIN users u ON u.id = v.employee_id
       WHERE v.id = $1`,
      [id]
    );
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ error: 'Voucher not found.' });

    // Employees may only view their own vouchers; director/accounts may view all.
    if (req.user.role === 'employee' && voucher.employee_id !== req.user.id) {
      return res.status(403).json({ error: 'You do not have permission to view this voucher.' });
    }

    res.json({ voucher });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch voucher.' });
  }
}

// -------------------- Director / Accounts: list all with search/filter/sort --------------------

async function getAllVouchers(req, res) {
  const {
    search, status, department, category, dateFrom, dateTo, amountMin, amountMax,
    sortBy = 'created_at', sortDir = 'desc',
  } = req.query;

  const allowedSort = ['created_at', 'amount', 'expense_date', 'voucher_number', 'status'];
  const sortColumn = allowedSort.includes(sortBy) ? sortBy : 'created_at';
  const direction = sortDir.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const clauses = [];
  const values = [];

  if (search) {
    values.push(`%${search}%`);
    clauses.push(`(v.voucher_number ILIKE $${values.length} OR u.name ILIKE $${values.length} OR v.expense_title ILIKE $${values.length})`);
  }
  if (status) {
    values.push(status);
    clauses.push(`v.status = $${values.length}`);
  }
  if (department) {
    values.push(department);
    clauses.push(`v.department = $${values.length}`);
  }
  if (category) {
    values.push(category);
    clauses.push(`v.expense_category = $${values.length}`);
  }
  if (dateFrom) {
    values.push(dateFrom);
    clauses.push(`v.expense_date >= $${values.length}`);
  }
  if (dateTo) {
    values.push(dateTo);
    clauses.push(`v.expense_date <= $${values.length}`);
  }
  if (amountMin) {
    values.push(amountMin);
    clauses.push(`v.amount >= $${values.length}`);
  }
  if (amountMax) {
    values.push(amountMax);
    clauses.push(`v.amount <= $${values.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  try {
    const { rows } = await pool.query(
      `SELECT v.*, u.name AS employee_name, u.employee_code
       FROM vouchers v JOIN users u ON u.id = v.employee_id
       ${where}
       ORDER BY ${sortColumn === 'status' ? 'v.status' : `v.${sortColumn}`} ${direction}`,
      values
    );
    res.json({ vouchers: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vouchers.' });
  }
}

async function getPendingApprovals(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT v.*, u.name AS employee_name, u.employee_code
       FROM vouchers v JOIN users u ON u.id = v.employee_id
       WHERE v.status = 'pending'
       ORDER BY v.created_at ASC`
    );
    res.json({ vouchers: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch pending approvals.' });
  }
}

// -------------------- Director actions --------------------

async function approveVoucher(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query('SELECT * FROM vouchers WHERE id = $1', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ error: 'Voucher not found.' });
    if (voucher.status !== 'pending') return res.status(400).json({ error: 'Only pending vouchers can be approved.' });
    if (!voucher.director_signature_url) {
      return res.status(400).json({ error: 'Director signature is required before approval.' });
    }

    const updated = await pool.query(
      `UPDATE vouchers SET status = 'approved', approval_date = NOW(), reviewed_by = $1, rejection_reason = NULL
       WHERE id = $2 RETURNING *`,
      [req.user.id, id]
    );
    res.json({ voucher: updated.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to approve voucher.' });
  }
}

async function rejectVoucher(req, res) {
  const { id } = req.params;
  const { rejection_reason } = req.body;

  if (!rejection_reason || !rejection_reason.trim()) {
    return res.status(400).json({ error: 'A rejection reason is required.' });
  }

  try {
    const { rows } = await pool.query('SELECT * FROM vouchers WHERE id = $1', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ error: 'Voucher not found.' });
    if (voucher.status !== 'pending') return res.status(400).json({ error: 'Only pending vouchers can be rejected.' });

    const updated = await pool.query(
      `UPDATE vouchers SET status = 'rejected', rejection_reason = $1, reviewed_by = $2, approval_date = NULL
       WHERE id = $3 RETURNING *`,
      [rejection_reason.trim(), req.user.id, id]
    );
    res.json({ voucher: updated.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to reject voucher.' });
  }
}

// -------------------- Signature upload (employee on own draft, director on approval) --------------------

async function uploadSignature(req, res) {
  const { id } = req.params;
  if (!req.file) return res.status(400).json({ error: 'No signature image uploaded.' });

  const fileUrl = `/uploads/signatures/${req.file.filename}`;

  try {
    const { rows } = await pool.query('SELECT * FROM vouchers WHERE id = $1', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ error: 'Voucher not found.' });

    if (req.user.role === 'employee') {
      if (voucher.employee_id !== req.user.id || voucher.status !== 'draft') {
        return res.status(403).json({ error: 'You can only add a signature to your own draft vouchers.' });
      }
      const updated = await pool.query(
        'UPDATE vouchers SET employee_signature_url = $1 WHERE id = $2 RETURNING *',
        [fileUrl, id]
      );
      return res.json({ voucher: updated.rows[0] });
    }

    if (req.user.role === 'director') {
      if (voucher.status !== 'pending') {
        return res.status(400).json({ error: 'Director signature can only be added to a pending voucher.' });
      }
      const updated = await pool.query(
        'UPDATE vouchers SET director_signature_url = $1 WHERE id = $2 RETURNING *',
        [fileUrl, id]
      );
      return res.json({ voucher: updated.rows[0] });
    }

    return res.status(403).json({ error: 'You do not have permission to upload a signature.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to upload signature.' });
  }
}

// -------------------- Dashboards --------------------

async function employeeDashboard(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(amount),0)::numeric AS total
       FROM vouchers WHERE employee_id = $1 GROUP BY status`,
      [req.user.id]
    );
    res.json({ summary: buildSummary(rows) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
}

async function directorDashboard(req, res) {
  try {
    const pendingCount = await pool.query("SELECT COUNT(*)::int AS c, COALESCE(SUM(amount),0)::numeric AS total FROM vouchers WHERE status = 'pending'");
    const approvedToday = await pool.query("SELECT COUNT(*)::int AS c FROM vouchers WHERE status = 'approved' AND approval_date::date = CURRENT_DATE");
    const rejectedToday = await pool.query("SELECT COUNT(*)::int AS c FROM vouchers WHERE status = 'rejected' AND updated_at::date = CURRENT_DATE");
    const recent = await pool.query(
      `SELECT v.*, u.name AS employee_name FROM vouchers v JOIN users u ON u.id = v.employee_id
       ORDER BY v.updated_at DESC LIMIT 10`
    );

    res.json({
      pendingApprovalCount: pendingCount.rows[0].c,
      totalPendingAmount: pendingCount.rows[0].total,
      approvedToday: approvedToday.rows[0].c,
      rejectedToday: rejectedToday.rows[0].c,
      recentActivity: recent.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
}

async function accountsDashboard(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(amount),0)::numeric AS total
       FROM vouchers GROUP BY status`
    );
    const recentApproved = await pool.query(
      `SELECT v.*, u.name AS employee_name FROM vouchers v JOIN users u ON u.id = v.employee_id
       WHERE v.status = 'approved' ORDER BY v.approval_date DESC LIMIT 10`
    );
    res.json({ summary: buildSummary(rows), recentApproved: recentApproved.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
}

function buildSummary(rows) {
  const base = { draft: 0, pending: 0, approved: 0, rejected: 0, totalCount: 0, totalAmount: 0, approvedAmount: 0 };
  for (const r of rows) {
    base[r.status] = r.count;
    base.totalCount += r.count;
    base.totalAmount += Number(r.total);
    if (r.status === 'approved') base.approvedAmount = Number(r.total);
  }
  return base;
}

module.exports = {
  createVoucher, updateVoucher, deleteVoucher, submitVoucher, getMyVouchers,
  getVoucherById, getAllVouchers, getPendingApprovals,
  approveVoucher, rejectVoucher, uploadSignature,
  employeeDashboard, directorDashboard, accountsDashboard,
};
