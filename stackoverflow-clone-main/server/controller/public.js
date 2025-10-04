import user from "../models/auth.js";
import PublicPost from "../models/publicPost.js";
import Friendship from "../models/friendship.js";

const canUserPostToday = async (userId) => {
  const u = await user.findById(userId);
  if (!u) return { allowed: false, reason: "User not found" };
  
  // Get accepted friendships count
  const friendsCount = await Friendship.countDocuments({
    $or: [
      { requester: userId, status: 'accepted' },
      { recipient: userId, status: 'accepted' }
    ]
  });
  
  let quota = 0;
  if (friendsCount === 0) quota = 0;
  else if (friendsCount === 1) quota = 1;
  else if (friendsCount === 2) quota = 2;
  else if (friendsCount > 10) quota = Infinity;
  else quota = 1; // for 3-10 friends

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const countToday = await PublicPost.countDocuments({ 
    userId, 
    createdAt: { $gte: start, $lte: end },
    isActive: true 
  });
  
  if (quota === 0) return { allowed: false, reason: "No friends, cannot post" };
  if (quota === Infinity) return { allowed: true };
  return { 
    allowed: countToday < quota, 
    reason: countToday >= quota ? "Daily post limit reached" : undefined,
    quota,
    used: countToday
  };
};

export const createPost = async (req, res) => {
  try {
    const { mediaUrl, mediaType = "text", content } = req.body;
    const userId = req.userId;
    
    const u = await user.findById(userId);
    if (!u) return res.status(404).json({ message: "User not found" });
    
    const check = await canUserPostToday(userId);
    if (!check.allowed) {
      return res.status(403).json({ 
        message: check.reason || "Not allowed",
        quota: check.quota,
        used: check.used
      });
    }
    
    const post = await PublicPost.create({
      userId,
      userName: u.name,
      content,
      mediaUrl,
      mediaType,
    });
    
    res.status(200).json({ 
      data: post,
      quota: check.quota,
      used: check.used + 1
    });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const listFeed = async (req, res) => {
  try {
    const posts = await PublicPost.find({ isActive: true })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('userId', 'name email');
    res.status(200).json({ data: posts });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const likePost = async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const post = await PublicPost.findById(id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    const idx = post.likes.findIndex((x) => x === String(userId));
    if (idx === -1) post.likes.push(String(userId));
    else post.likes = post.likes.filter((x) => x !== String(userId));
    const saved = await post.save();
    res.status(200).json({ data: saved });
  } catch {
    res.status(500).json("something went wrong..");
  }
};

export const sharePost = async (req, res) => {
  try {
    const { id } = req.params;
    const post = await PublicPost.findByIdAndUpdate(id, { $inc: { shares: 1 } }, { new: true });
    if (!post) return res.status(404).json({ message: "Post not found" });
    res.status(200).json({ data: post });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    const userId = req.userId;
    
    const userData = await user.findById(userId);
    if (!userData) return res.status(404).json({ message: "User not found" });
    
    const post = await PublicPost.findById(id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    
    const comment = {
      userId,
      userName: userData.name,
      content
    };
    
    post.comments.push(comment);
    const savedPost = await post.save();
    
    res.status(200).json({ data: savedPost });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    const userId = req.userId;
    
    const post = await PublicPost.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });
    
    const comment = post.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });
    
    // Only allow user to delete their own comments
    if (comment.userId !== userId) {
      return res.status(403).json({ message: "Not authorized to delete this comment" });
    }
    
    comment.remove();
    const savedPost = await post.save();
    
    res.status(200).json({ data: savedPost });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const getUserPostQuota = async (req, res) => {
  try {
    const userId = req.userId;
    const check = await canUserPostToday(userId);
    res.status(200).json({ 
      allowed: check.allowed,
      quota: check.quota,
      used: check.used,
      reason: check.reason
    });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

