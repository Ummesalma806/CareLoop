import mongoose from 'mongoose';

// One active reset code per owner. MongoDB removes it automatically once it expires.
const passwordOtpSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  codeHash: { type: String, required: true }, // the code itself is never stored
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  attempts: { type: Number, default: 0 },
  lastSentAt: { type: Date, default: Date.now },
});

export default mongoose.model('PasswordOtp', passwordOtpSchema);
