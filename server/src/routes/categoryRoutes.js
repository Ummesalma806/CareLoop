import { Router } from 'express';
import Category from '../models/Category.js';
import asyncHandler from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.get('/', protect, asyncHandler(async (req, res) => {
  res.json(await Category.find({ organization: req.user.organization, isActive: true }).select('name description').sort('name'));
}));
export default router;
