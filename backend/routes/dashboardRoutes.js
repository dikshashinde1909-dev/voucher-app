const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const ctrl = require('../controllers/voucherController');

router.use(authenticate);

router.get('/employee', authorize('employee'), ctrl.employeeDashboard);
router.get('/director', authorize('director'), ctrl.directorDashboard);
router.get('/accounts', authorize('accounts'), ctrl.accountsDashboard);

module.exports = router;
