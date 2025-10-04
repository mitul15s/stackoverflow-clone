import mongoose from "mongoose";

const userschema = mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  password: { type: String, required: false }, // Made optional for Google users
  googleId: { type: String, required: false },
  about: { type: String },
  tags: { type: [String] },
  notificationsEnabled: { type: Boolean, default: true },
  friends: { type: [String], default: [] },
  points: { type: Number, default: 0 },
  joinDate: { type: Date, default: Date.now },
  // Subscription fields
  subscriptionPlan: { type: mongoose.Schema.Types.ObjectId, ref: "Subscription", default: null },
  subscriptionStart: { type: Date },
  subscriptionEnd: { type: Date },
});
export default mongoose.model("user", userschema);
