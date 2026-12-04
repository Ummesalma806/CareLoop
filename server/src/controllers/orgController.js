import { z } from 'zod';
import Organization from '../models/Organization.js';
import Branch from '../models/Branch.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ADMIN_LEVELS } from '../config/constants.js';

const isSuper = (u) => u.adminLevel === ADMIN_LEVELS.SUPER;

// Public: signup page lists institutes, then that institute's branches
export const listOrganizations = asyncHandler(async (req, res) => {
  res.json(await Organization.find().select('name').sort('name'));
});
export const listPublicBranches = asyncHandler(async (req, res) => {
  const { organization } = req.query;
  if (!organization || String(organization).length !== 24) return res.json([]);
  res.json(await Branch.find({ organization, isActive: true }).select('name code city').sort('name'));
});

// ---- Admin area ----
export const listBranches = asyncHandler(async (req, res) => {
  const filter = isSuper(req.user) ? { organization: req.user.organization } : { _id: req.user.branch };
  res.json(await Branch.find(filter).sort('name'));
});

export const createBranch = asyncHandler(async (req, res) => {
  const data = z.object({ name: z.string().min(2), code: z.string().min(2).max(5), city: z.string().min(2) }).parse(req.body);
  res.status(201).json(await Branch.create({ ...data, organization: req.user.organization }));
});

export const toggleBranch = asyncHandler(async (req, res) => {
  const b = await Branch.findOne({ _id: req.params.id, organization: req.user.organization });
  if (!b) throw new ApiError(404, 'Branch not found');
  b.isActive = !b.isActive;
  await b.save();
  res.json(b);
});

export const listTeam = asyncHandler(async (req, res) => {
  const filter = { organization: req.user.organization, role: { $in: ['agent', 'admin'] } };
  if (!isSuper(req.user)) filter.branch = req.user.branch;
  res.json(await User.find(filter).populate('branch', 'name code').sort('name'));
});

const memberSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['agent', 'branch_admin']),
  branch: z.string().length(24, 'Choose a branch'),
});

// Staff accounts are created by admins, never by public signup
export const createMember = asyncHandler(async (req, res) => {
  const data = memberSchema.parse(req.body);
  if (!isSuper(req.user) && (data.role !== 'agent' || String(data.branch) !== String(req.user.branch))) {
    throw new ApiError(403, 'A branch admin can only add agents to their own branch');
  }
  const branch = await Branch.findOne({ _id: data.branch, organization: req.user.organization, isActive: true });
  if (!branch) throw new ApiError(400, 'Branch not found');
  const user = await User.create({
    name: data.name, email: data.email, password: data.password, organization: req.user.organization, branch: branch._id,
    role: data.role === 'agent' ? 'agent' : 'admin', adminLevel: data.role === 'branch_admin' ? ADMIN_LEVELS.BRANCH : null,
  });
  await user.populate('branch', 'name code');
  res.status(201).json(user);
});

export const toggleMember = asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, organization: req.user.organization, role: { $in: ['agent', 'admin'] } };
  if (!isSuper(req.user)) { filter.branch = req.user.branch; filter.role = 'agent'; }
  const u = await User.findOne(filter);
  if (!u || u.adminLevel === ADMIN_LEVELS.SUPER) throw new ApiError(404, 'Team member not found');
  if (String(u._id) === String(req.user._id)) throw new ApiError(400, 'You cannot disable your own account');
  u.isActive = !u.isActive;
  await u.save();
  res.json({ _id: u._id, isActive: u.isActive });
});

export const listCustomers = asyncHandler(async (req, res) => {
  const filter = { organization: req.user.organization, role: 'customer' };
  if (!isSuper(req.user)) filter.branch = req.user.branch;
  res.json(await User.find(filter).populate('branch', 'name code').sort('-createdAt').limit(200));
});

// Password reset is done by the person above in the hierarchy:
// owner resets agents, branch admins and customers; a branch admin resets agents and customers of their own branch.
export const resetPassword = asyncHandler(async (req, res) => {
  const { password } = z.object({ password: z.string().min(6, 'Password must be at least 6 characters') }).parse(req.body);
  const filter = { _id: req.params.id, organization: req.user.organization };
  if (!isSuper(req.user)) { filter.branch = req.user.branch; filter.role = { $in: ['agent', 'customer'] }; }
  const u = await User.findOne(filter);
  if (!u || u.adminLevel === ADMIN_LEVELS.SUPER) throw new ApiError(404, 'User not found');
  u.password = password; // hashed by the model before saving
  await u.save();
  res.json({ message: `Password reset for ${u.name}` });
});
