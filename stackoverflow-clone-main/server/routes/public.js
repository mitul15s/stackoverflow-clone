import express from "express";
import auth from "../middleware/auth.js";
import { 
  createPost, 
  listFeed, 
  likePost, 
  sharePost, 
  addComment, 
  deleteComment, 
  getUserPostQuota 
} from "../controller/public.js";

const router = express.Router();

// Public feed (no auth required)
router.get("/feed", listFeed);

// Post management (auth required)
router.post("/post", auth, createPost);
router.get("/quota", auth, getUserPostQuota);

// Post interactions (auth required)
router.post("/like/:id", auth, likePost);
router.post("/share/:id", auth, sharePost);
router.post("/comment/:id", auth, addComment);
router.delete("/comment/:postId/:commentId", auth, deleteComment);

export default router;

