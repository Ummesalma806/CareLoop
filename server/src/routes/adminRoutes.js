import { Router } from 'express';
import { getStats, listAgents } from '../controllers/adminController.js';
import { listBranches, createBranch, toggleBranch, listTeam, createMember, toggleMember, listCustomers, resetPassword } from '../controllers/orgController.js';
import { protect, authorize } from '../middleware/auth.js';
import ApiError from '../utils/ApiError.js';

const requireSuper = (req, res, next) =>
  req.user.adminLevel === 'super' ? next() : next(new ApiError(403, 'Only the institute owner can do this'));

const router = Router();
router.use(protect, authorize('admin'));
router.get('/stats', getStats);
router.get('/agents', listAgents);
router.get('/branches', listBranches);
router.post('/branches', requireSuper, createBranch);
router.patch('/branches/:id/toggle', requireSuper, toggleBranch);
router.get('/team', listTeam);
router.post('/team', createMember);
router.patch('/team/:id/toggle', toggleMember);
router.get('/customers', listCustomers);
router.post('/users/:id/reset-password', resetPassword);
export default router;
