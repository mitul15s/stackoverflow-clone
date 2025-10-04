import express from "express";
import auth from "../middleware/auth.js";
import { 
  sendFriendRequest, 
  respondToFriendRequest, 
  getFriendRequests, 
  getFriends, 
  removeFriend, 
  searchUsers 
} from "../controller/friendship.js";

const router = express.Router();

// All friendship routes require authentication
router.use(auth);

// Friend request management
router.post("/request", sendFriendRequest);
router.put("/request/:friendshipId", respondToFriendRequest);
router.get("/requests", getFriendRequests);

// Friends management
router.get("/", getFriends);
router.delete("/:friendshipId", removeFriend);

// User search
router.get("/search", searchUsers);

export default router;
