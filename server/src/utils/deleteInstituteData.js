import { v2 as cloudinary } from 'cloudinary';
import './cloudinary.js'; // makes sure Cloudinary is configured
import Ticket from '../models/Ticket.js';
import TicketComment from '../models/TicketComment.js';
import Satisfaction from '../models/Satisfaction.js';
import Notification from '../models/Notification.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';
import Category from '../models/Category.js';
import CannedReply from '../models/CannedReply.js';
import Branch from '../models/Branch.js';
import User from '../models/User.js';
import Organization from '../models/Organization.js';

// Cloudinary needs the right resource type to delete a file
const typeOf = (f) => (f.mimeType?.startsWith('image/') ? 'image' : /^(video|audio)\//.test(f.mimeType || '') ? 'video' : 'raw');

// Best effort: a file that cannot be removed never blocks the deletion
async function removeFiles(files) {
  const list = files.filter((f) => f?.publicId);
  for (let i = 0; i < list.length; i += 20) {
    await Promise.allSettled(list.slice(i, i + 20).map((f) => cloudinary.uploader.destroy(f.publicId, { resource_type: typeOf(f) })));
  }
}

// Permanently removes one institute and everything that belongs to it
export default async function deleteInstituteData(orgId) {
  const tickets = await Ticket.find({ organization: orgId }).select('attachments').lean();
  const ticketIds = tickets.map((t) => t._id);
  const comments = await TicketComment.find({ ticket: { $in: ticketIds } }).select('attachments').lean();
  const userIds = await User.distinct('_id', { organization: orgId });
  const org = await Organization.findById(orgId).select('logo').lean();
  const files = [...(org?.logo?.publicId ? [{ publicId: org.logo.publicId, mimeType: 'image/png' }] : []), ...tickets.flatMap((t) => t.attachments || []), ...comments.flatMap((c) => c.attachments || [])];

  await Promise.all([
    Notification.deleteMany({ $or: [{ user: { $in: userIds } }, { ticket: { $in: ticketIds } }] }),
    Satisfaction.deleteMany({ ticket: { $in: ticketIds } }),
    TicketComment.deleteMany({ ticket: { $in: ticketIds } }),
    KnowledgeArticle.deleteMany({ organization: orgId }),
    CannedReply.deleteMany({ organization: orgId }),
  ]);
  await Ticket.deleteMany({ organization: orgId });
  await Category.deleteMany({ organization: orgId });
  await Branch.deleteMany({ organization: orgId });
  await removeFiles(files);
  // Accounts and the institute itself go last, so a failure earlier can still be retried by the owner
  await User.deleteMany({ organization: orgId });
  await Organization.deleteOne({ _id: orgId });
}
