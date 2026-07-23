const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const ctrl = require('../controllers/voucherController');

router.use(authenticate);

// Employee
router.post('/', authorize('employee'), ctrl.createVoucher);
router.put('/:id', authorize('employee'), ctrl.updateVoucher);
router.delete('/:id', authorize('employee'), ctrl.deleteVoucher);
router.post('/:id/submit', authorize('employee'), ctrl.submitVoucher);
router.get('/mine', authorize('employee'), ctrl.getMyVouchers);

// Director + Accounts (list/search/filter/sort all vouchers)
router.get('/', authorize('director', 'accounts'), ctrl.getAllVouchers);
router.get('/pending/list', authorize('director'), ctrl.getPendingApprovals);
router.post('/:id/approve', authorize('director'), ctrl.approveVoucher);
router.post('/:id/reject', authorize('director'), ctrl.rejectVoucher);

// Signature upload (employee on own draft, director while approving)
router.post('/:id/signature', authorize('employee', 'director'), upload.single('signature'), ctrl.uploadSignature);

// Shared: view a single voucher (ownership/role checked in controller)
router.get('/:id', ctrl.getVoucherById);

module.exports = router;
