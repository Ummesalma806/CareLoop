import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
categorySchema.index({ organization: 1, name: 1 }, { unique: true });

export default mongoose.model('Category', categorySchema);
