import { Router } from 'express';
import { listCanned, createCanned, updateCanned, deleteCanned } from '../controllers/cannedController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect);
router.get('/', authorize('agent', 'admin'), listCanned);
router.post('/', authorize('admin'), createCanned);
router.put('/:id', authorize('admin'), updateCanned);
router.delete('/:id', authorize('admin'), deleteCanned);
export default router;
