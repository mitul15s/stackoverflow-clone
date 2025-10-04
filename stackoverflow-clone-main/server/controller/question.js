import mongoose from "mongoose";
import question from "../models/question.js";
import user from "../models/auth.js";
import Subscription from "../models/subscription.js";

export const Askquestion = async (req, res) => {
  try {
    // Determine current user
    const userId = req.userid; // set by auth middleware
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Find user's active subscription or default to Free
    const u = await user.findById(userId).populate("subscriptionPlan");
    const now = new Date();
    let activePlan = null;
    if (u && u.subscriptionPlan && (!u.subscriptionStart || !u.subscriptionEnd || (now >= new Date(u.subscriptionStart) && now <= new Date(u.subscriptionEnd)))) {
      activePlan = u.subscriptionPlan;
    } else {
      activePlan = await Subscription.findOne({ name: /free/i });
    }

    if (!activePlan) {
      return res.status(500).json({ message: "No subscription plans configured" });
    }

    // Compute how many questions posted today by this user
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const countToday = await question.countDocuments({ userid: String(userId), askedon: { $gte: start, $lte: end } });

    // Enforce limit (-1 means unlimited)
    const limit = Number(activePlan.maxQuestionsPerDay);
    const isUnlimited = limit === -1;
    if (!isUnlimited && countToday >= limit) {
      return res.status(403).json({ message: `Daily question limit reached for ${activePlan.name} plan` });
    }

    // Create the new question, enforce user association server-side
    const { postquestiondata } = req.body;
    const postques = new question({ ...postquestiondata, userid: String(userId) });
    await postques.save();
    return res.status(200).json({ data: postques });
  } catch (error) {
    console.log(error);
    return res.status(500).json("something went wrong..");
  }
};

export const getallquestion = async (req, res) => {
  try {
    const allquestion = await question.find().sort({ askedon: -1 });
    res.status(200).json({ data: allquestion });
  } catch (error) {
    res.status(500).json("something went wrong..");
    return;
  }
};
export const deletequestion = async (req, res) => {
  const { id: _id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "question unavailable" });
  }
  try {
    await question.findByIdAndDelete(_id);
    res.status(200).json({ message: "question deleted" });
  } catch (error) {
    res.status(500).json("something went wrong..");
    return;
  }
};
export const votequestion = async (req, res) => {
  const { id: _id } = req.params;
  const { value ,userid} = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "question unavailable" });
  }
  try {
    const questionDoc = await question.findById(_id);
    const upindex = questionDoc.upvote.findIndex((id) => id === String(userid));
    const downindex = questionDoc.downvote.findIndex(
      (id) => id === String(userid)
    );
    if (value === "upvote") {
      if (downindex !== -1) {
        questionDoc.downvote = questionDoc.downvote.filter(
          (id) => id !== String(userid)
        );
      }
      if (upindex === -1) {
        questionDoc.upvote.push(userid);
        // Add 5 points to user for question upvote
        await user.findByIdAndUpdate(questionDoc.userid, { $inc: { points: 5 } });
      } else {
        questionDoc.upvote = questionDoc.upvote.filter((id) => id !== String(userid));
        // Remove 5 points if upvote removed
        await user.findByIdAndUpdate(questionDoc.userid, { $inc: { points: -5 } });
      }
    } else if (value === "downvote") {
      if (upindex !== -1) {
        questionDoc.upvote = questionDoc.upvote.filter((id) => id !== String(userid));
        // Remove 5 points if upvote removed
        await user.findByIdAndUpdate(questionDoc.userid, { $inc: { points: -5 } });
      }
      if (downindex === -1) {
        questionDoc.downvote.push(userid);
      } else {
        questionDoc.downvote = questionDoc.downvote.filter(
          (id) => id !== String(userid)
        );
      }
    }
    const questionvote = await question.findByIdAndUpdate(_id, questionDoc, { new: true });
    res.status(200).json({ data: questionvote });
  } catch (error) {
    res.status(500).json("something went wrong..");
    return;
  }
};
