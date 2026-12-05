import mongoose from 'mongoose';

// A saved reply that agents can insert into a ticket with one click. Shared by the whole institute.
// The text may contain {{customer}}, {{agent}} and {{ticket}}, filled in when the reply is inserted.
const cannedReplySchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    body: { type: String, required: true, trim: true, maxlength: 2000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

export default mongoose.model('CannedReply', cannedReplySchema);
