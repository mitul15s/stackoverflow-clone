import user from "../models/auth.js";
import Friendship from "../models/friendship.js";

export const sendFriendRequest = async (req, res) => {
  try {
    const { recipientId } = req.body;
    const requesterId = req.userId;

    if (requesterId === recipientId) {
      return res.status(400).json({ message: "Cannot send friend request to yourself" });
    }

    const recipient = await user.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if friendship already exists
    const existingFriendship = await Friendship.findOne({
      $or: [
        { requester: requesterId, recipient: recipientId },
        { requester: recipientId, recipient: requesterId }
      ]
    });

    if (existingFriendship) {
      return res.status(400).json({ message: "Friendship request already exists" });
    }

    const friendship = await Friendship.create({
      requester: requesterId,
      recipient: recipientId,
      status: 'pending'
    });

    res.status(201).json({ data: friendship });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const respondToFriendRequest = async (req, res) => {
  try {
    const { friendshipId } = req.params;
    const { status } = req.body; // 'accepted' or 'declined'
    const userId = req.userId;

    const friendship = await Friendship.findById(friendshipId);
    if (!friendship) {
      return res.status(404).json({ message: "Friendship request not found" });
    }

    if (friendship.recipient.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized to respond to this request" });
    }

    if (friendship.status !== 'pending') {
      return res.status(400).json({ message: "Friendship request already processed" });
    }

    friendship.status = status;
    friendship.updatedAt = new Date();
    await friendship.save();

    res.status(200).json({ data: friendship });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const getFriendRequests = async (req, res) => {
  try {
    const userId = req.userId;
    const { type = 'received' } = req.query; // 'sent' or 'received'

    let query = {};
    if (type === 'sent') {
      query = { requester: userId, status: 'pending' };
    } else {
      query = { recipient: userId, status: 'pending' };
    }

    const requests = await Friendship.find(query)
      .populate(type === 'sent' ? 'recipient' : 'requester', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ data: requests });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const getFriends = async (req, res) => {
  try {
    const userId = req.userId;

    const friendships = await Friendship.find({
      $or: [
        { requester: userId, status: 'accepted' },
        { recipient: userId, status: 'accepted' }
      ]
    })
    .populate('requester', 'name email')
    .populate('recipient', 'name email')
    .sort({ updatedAt: -1 });

    // Format friends list
    const friends = friendships.map(friendship => {
      const friend = friendship.requester._id.toString() === userId 
        ? friendship.recipient 
        : friendship.requester;
      return {
        _id: friend._id,
        name: friend.name,
        email: friend.email,
        friendshipId: friendship._id,
        friendsSince: friendship.updatedAt
      };
    });

    res.status(200).json({ data: friends });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const removeFriend = async (req, res) => {
  try {
    const { friendshipId } = req.params;
    const userId = req.userId;

    const friendship = await Friendship.findById(friendshipId);
    if (!friendship) {
      return res.status(404).json({ message: "Friendship not found" });
    }

    if (friendship.requester.toString() !== userId && friendship.recipient.toString() !== userId) {
      return res.status(403).json({ message: "Not authorized to remove this friendship" });
    }

    await Friendship.findByIdAndDelete(friendshipId);

    res.status(200).json({ message: "Friendship removed successfully" });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    const userId = req.userId;

    if (!query || query.length < 2) {
      return res.status(400).json({ message: "Search query must be at least 2 characters" });
    }

    const users = await user.find({
      _id: { $ne: userId },
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    }).select('name email').limit(20);

    // Check friendship status for each user
    const usersWithStatus = await Promise.all(
      users.map(async (userData) => {
        const friendship = await Friendship.findOne({
          $or: [
            { requester: userId, recipient: userData._id },
            { requester: userData._id, recipient: userId }
          ]
        });

        return {
          _id: userData._id,
          name: userData.name,
          email: userData.email,
          friendshipStatus: friendship ? friendship.status : 'none'
        };
      })
    );

    res.status(200).json({ data: usersWithStatus });
  } catch (e) {
    console.log(e);
    res.status(500).json("something went wrong..");
  }
};
