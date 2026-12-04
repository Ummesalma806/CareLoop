import Notification from '../models/Notification.js';
import User from '../models/User.js';
import Branch from '../models/Branch.js';

// Creates one notification per user. A failed notification must never break the main action.
export async function notify(userIds, { ticket, title, message }, exceptId) {
  try {
    const ids = [...new Set(userIds.filter(Boolean).map(String))].filter((id) => id !== String(exceptId));
    if (!ids.length) return;
    await Notification.insertMany(ids.map((user) => ({ user, ticket, title, message })));
  } catch (err) {
    console.error('notify failed:', err.message);
  }
}

// Everyone who works on a branch's tickets: its agents, its branch admin and the super admin of the same institute
export async function staffOf(branchId) {
  const branch = await Branch.findById(branchId).select('organization');
  if (!branch) return [];
  const users = await User.find({
    isActive: true,
    $or: [
      { role: 'agent', branch: branchId },
      { role: 'admin', adminLevel: 'branch', branch: branchId },
      { role: 'admin', adminLevel: 'super', organization: branch.organization },
    ],
  }).select('_id');
  return users.map((u) => u._id);
}
