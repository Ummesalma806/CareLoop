import Notification from '../models/Notification.js';
import User from '../models/User.js';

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

// Everyone who works on a branch's tickets: its agents, its branch admin and the super admins
export async function staffOf(branch) {
  const users = await User.find({
    isActive: true,
    $or: [{ role: 'agent', branch }, { role: 'admin', adminLevel: 'branch', branch }, { role: 'admin', adminLevel: 'super' }],
  }).select('_id');
  return users.map((u) => u._id);
}
