import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const publicPostSchema = mongoose.Schema(
  {
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    content: { type: String, default: "" },
    mediaUrl: { type: String },
    mediaType: { type: String, enum: ["image", "video", "text"], default: "text" },
    likes: { type: [String], default: [] },
    shares: { type: Number, default: 0 },
    comments: [commentSchema],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("public_post", publicPostSchema);

