import { Router } from 'express';
import { z } from 'zod';
import Category from '../models/Category.js';
import asyncHandler from '../utils/asyncHandler.js';
import { protect } from '../middleware/auth.js';
import { pickCategory } from '../utils/suggestCategory.js';

const router = Router();
router.get('/', protect, asyncHandler(async (req, res) => {
  res.json(await Category.find({ organization: req.user.organization, isActive: true }).select('name description').sort('name'));
}));

// POST /api/categories/suggest  { subject, description }  ->  { category: { _id, name } | null }
router.post('/suggest', protect, asyncHandler(async (req, res) => {
  const { subject, description } = z.object({ subject: z.string().max(200).default(''), description: z.string().max(5000).default('') }).parse(req.body);
  const categories = await Category.find({ organization: req.user.organization, isActive: true }).select('name');
  const c = pickCategory(subject, description, categories);
  res.json({ category: c ? { _id: c._id, name: c.name } : null });
}));
export default router;
