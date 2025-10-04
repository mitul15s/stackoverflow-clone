import mongoose from "mongoose";

const passwordResetSchema = mongoose.Schema({
  email: { type: String, required: true },
  phone: { type: String },
  resetToken: { type: String, required: true },
  tempPassword: { type: String, required: true },
  isUsed: { type: Boolean, default: false },
  requestDate: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  resetMethod: { type: String, enum: ['email', 'phone'], required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true }
});

// Auto-delete expired reset requests
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Index for checking daily limits
passwordResetSchema.index({ email: 1, requestDate: 1 });
passwordResetSchema.index({ userId: 1, requestDate: 1 });

export default mongoose.model("passwordReset", passwordResetSchema);
