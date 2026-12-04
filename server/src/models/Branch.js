import mongoose from 'mongoose';

const branchSchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true, minlength: 2, maxlength: 5 }, // e.g. KHI
    city: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
    ticketCounter: { type: Number, default: 0 }, // used to build keys like KHI-0042
  },
  { timestamps: true }
);
branchSchema.index({ organization: 1, code: 1 }, { unique: true }); // code is unique inside one institute

// Atomic increment, so two tickets never get the same key
branchSchema.statics.nextTicketKey = async function (branchId) {
  const b = await this.findByIdAndUpdate(branchId, { $inc: { ticketCounter: 1 } }, { new: true });
  return `${b.code}-${String(b.ticketCounter).padStart(4, '0')}`;
};

export default mongoose.model('Branch', branchSchema);
