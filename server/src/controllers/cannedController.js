import { z } from 'zod';
import CannedReply from '../models/CannedReply.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ADMIN_LEVELS } from '../config/constants.js';

const schema = z.object({
  title: z.string().trim().min(2, 'Give the reply a short title').max(60),
  body: z.string().trim().min(2, 'The reply text is empty').max(2000),
});

// The owner can change any reply. A branch admin can change only the ones they created.
const editable = (req) => {
  const f = { _id: req.params.id, organization: req.user.organization };
  if (req.user.adminLevel !== ADMIN_LEVELS.SUPER) f.createdBy = req.user._id;
  return f;
};

export const listCanned = asyncHandler(async (req, res) => {
  res.json(await CannedReply.find({ organization: req.user.organization }).select('title body createdBy').sort('title'));
});

export const createCanned = asyncHandler(async (req, res) => {
  const data = schema.parse(req.body);
  res.status(201).json(await CannedReply.create({ ...data, organization: req.user.organization, createdBy: req.user._id }));
});

export const updateCanned = asyncHandler(async (req, res) => {
  const data = schema.parse(req.body);
  const reply = await CannedReply.findOneAndUpdate(editable(req), data, { new: true });
  if (!reply) throw new ApiError(404, 'Reply not found, or you can only edit replies you created');
  res.json(reply);
});

export const deleteCanned = asyncHandler(async (req, res) => {
  const reply = await CannedReply.findOneAndDelete(editable(req));
  if (!reply) throw new ApiError(404, 'Reply not found, or you can only delete replies you created');
  res.json({ message: 'Deleted' });
});
