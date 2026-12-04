import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import Branch from '../models/Branch.js';
import Organization from '../models/Organization.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createDefaultCategories } from '../utils/defaults.js';
import { ROLES, ADMIN_LEVELS } from '../config/constants.js';

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const ROLE_KEYS = ['customer', 'agent', 'branch_admin', 'super_admin'];
const ROLE_LABEL = { customer: 'Customer', agent: 'Agent', branch_admin: 'Branch admin', super_admin: 'Institute owner (super admin)' };
const roleKeyOf = (u) => (u.role === 'admin' ? (u.adminLevel === 'super' ? 'super_admin' : 'branch_admin') : u.role);

const populate = [{ path: 'branch', select: 'name code city' }, { path: 'organization', select: 'name' }];
const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, adminLevel: u.adminLevel, branch: u.branch, organization: u.organization });

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  branch: z.string().length(24, 'Invalid branch'),
});
const instituteSchema = z.object({
  institute: z.string().min(2, 'Institute name is too short').max(80),
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1), role: z.enum(ROLE_KEYS).optional(), organization: z.string().length(24).optional() });

// Public signup is ALWAYS a customer. The branch decides which institute they belong to.
export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  const branch = await Branch.findOne({ _id: data.branch, isActive: true });
  if (!branch) throw new ApiError(400, 'Selected branch is not available');
  const user = await User.create({ ...data, organization: branch.organization, role: ROLES.CUSTOMER });
  await user.populate(populate);
  res.status(201).json({ token: sign(user._id), user: publicUser(user) });
});

// A new institute registers itself and its owner becomes the super admin
export const registerInstitute = asyncHandler(async (req, res) => {
  const data = instituteSchema.parse(req.body);
  if (await User.exists({ email: data.email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists');
  const org = await Organization.create({ name: data.institute });
  try {
    const user = await User.create({ name: data.name, email: data.email, password: data.password, role: ROLES.ADMIN, adminLevel: ADMIN_LEVELS.SUPER, organization: org._id });
    await createDefaultCategories(org._id);
    await user.populate(populate);
    res.status(201).json({ token: sign(user._id), user: publicUser(user) });
  } catch (err) {
    await Organization.deleteOne({ _id: org._id }); // do not leave an empty institute behind
    throw err;
  }
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, role, organization } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select('+password').populate(populate);
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'Account disabled');
  if (organization && String(user.organization?._id) !== organization) {
    throw new ApiError(403, `This account does not belong to ${user.organization?.name || 'this institute'}. Go back and choose your own institute.`);
  }
  if (role && roleKeyOf(user) !== role) {
    throw new ApiError(403, `This account is not a ${ROLE_LABEL[role]} account. Choose the role you registered with.`);
  }
  res.json({ token: sign(user._id), user: publicUser(user) });
});

export const me = asyncHandler(async (req, res) => {
  await req.user.populate(populate);
  res.json({ user: publicUser(req.user) });
});
