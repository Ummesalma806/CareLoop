import mongoose from 'mongoose';

// One organization = one institute. Everything else (branches, users, tickets...) belongs to one.
const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    logo: { url: String, publicId: String }, // optional institute logo (stored on Cloudinary)
  },
  { timestamps: true }
);
organizationSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default mongoose.model('Organization', organizationSchema);
