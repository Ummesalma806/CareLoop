import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import Branch from '../models/Branch.js';
import Organization from '../models/Organization.js';
import PasswordOtp from '../models/PasswordOtp.js';
import { sendMail, isMailConfigured } from '../utils/mailer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createDefaultCategories } from '../utils/defaults.js';
import { ROLES, ADMIN_LEVELS } from '../config/constants.js';

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const ROLE_KEYS = ['customer', 'agent', 'branch_admin', 'super_admin'];
const ROLE_LABEL = { customer: 'Customer', agent: 'Agent', branch_admin: 'Branch admin', super_admin: 'Institute owner (super admin)' };
const roleKeyOf = (u) => (u.role === 'admin' ? (u.adminLevel === 'super' ? 'super_admin' : 'branch_admin') : u.role);

const populate = [{ path: 'branch', select: 'name code city' }, { path: 'organization', select: 'name logo.url' }];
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
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  role: z.enum(ROLE_KEYS).optional(),
  organization: z.string().length(24).optional(), // the institute chosen on the login page
});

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
  // The account must belong to the institute that was chosen on the login page
  if (organization && String(user.organization?._id) !== organization) {
    throw new ApiError(403, 'This account does not belong to the selected institute.');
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

// ---- Forgot password: institute OWNERS only, with a 6-digit code sent by email.
// Branch admins and agents are reset by their owner from the Team page.
const OTP_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 5;
const hashCode = (code) => crypto.createHmac('sha256', process.env.JWT_SECRET).update(code).digest('hex');
const findOwner = (email, organization) =>
  User.findOne({ email: email.toLowerCase(), organization, role: ROLES.ADMIN, adminLevel: ADMIN_LEVELS.SUPER, isActive: true });

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email, organization } = z.object({ email: z.string().email(), organization: z.string().length(24) }).parse(req.body);
  if (process.env.NODE_ENV === 'production' && !isMailConfigured()) throw new ApiError(503, 'Email is not set up on this server yet. Contact support.');

  const owner = await findOwner(email, organization);
  if (owner) {
    const existing = await PasswordOtp.findOne({ user: owner._id });
    // At most one code per minute per owner
    if (!existing || Date.now() - existing.lastSentAt.getTime() > 60 * 1000) {
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      await PasswordOtp.findOneAndUpdate(
        { user: owner._id },
        { codeHash: hashCode(code), expiresAt: new Date(Date.now() + OTP_MINUTES * 60 * 1000), attempts: 0, lastSentAt: new Date() },
        { upsert: true }
      );
      try {
        await sendMail({
          to: owner.email,
          subject: 'Your Careloop password reset code',
          text: `Your Careloop password reset code is ${code}. It expires in ${OTP_MINUTES} minutes. If you did not ask for this, you can ignore this email.`,
          html: `<p>Your Careloop password reset code is</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>It expires in ${OTP_MINUTES} minutes. If you did not ask for this, you can ignore this email.</p>`,
        });
      } catch (err) { console.error('Could not send reset email:', err.message); }
    }
  }
  // Same answer whether or not the account exists
  res.json({ message: `If an owner account exists for this email, a 6-digit code has been sent. It expires in ${OTP_MINUTES} minutes.` });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, organization, otp, password } = z.object({
    email: z.string().email(),
    organization: z.string().length(24),
    otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }).parse(req.body);

  const owner = await findOwner(email, organization);
  const record = owner && (await PasswordOtp.findOne({ user: owner._id }));
  if (!record || record.expiresAt < new Date()) throw new ApiError(400, 'Invalid or expired code');
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    await record.deleteOne();
    throw new ApiError(429, 'Too many wrong attempts. Ask for a new code.');
  }
  if (!crypto.timingSafeEqual(Buffer.from(hashCode(otp)), Buffer.from(record.codeHash))) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, 'Invalid or expired code');
  }
  owner.password = password; // hashed by the User model before saving
  await owner.save();
  await record.deleteOne();
  res.json({ message: 'Password updated. You can log in now.' });
});
