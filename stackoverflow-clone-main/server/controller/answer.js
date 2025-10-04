import mongoose from "mongoose";
import question from "../models/question.js";
import user from "../models/auth.js";

export const Askanswer = async (req, res) => {
  const { id: _id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "question unavailable" });
  }
  const { noofanswer, answerbody, useranswered, userid } = req.body;
  updatenoofanswer(_id, noofanswer);

  try {
    const updatequestion = await question.findByIdAndUpdate(_id, {
      $addToSet: { answer: [{ answerbody, useranswered, userid }] },
    });
    // Add 5 points to user for answering
    await user.findByIdAndUpdate(userid, { $inc: { points: 5 } });
    res.status(200).json({ data: updatequestion });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const voteanswer = async (req, res) => {
  const { id: _id } = req.params;
  const { value, userid, answerid } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "question unavailable" });
  }
  try {
    const questionDoc = await question.findById(_id);
    const answer = questionDoc.answer.id(answerid);
    if (!answer) {
      return res.status(400).json({ message: "answer unavailable" });
    }
    const upindex = answer.upvotes.findIndex((id) => id === String(userid));
    const downindex = answer.downvotes.findIndex((id) => id === String(userid));
    if (value === "upvote") {
      if (downindex !== -1) {
        answer.downvotes = answer.downvotes.filter((id) => id !== String(userid));
      }
      if (upindex === -1) {
        answer.upvotes.push(userid);
        // Add 5 points if answer reaches 5 upvotes
        if (answer.upvotes.length === 5) {
          await user.findByIdAndUpdate(answer.userid, { $inc: { points: 5 } });
        }
      } else {
        answer.upvotes = answer.upvotes.filter((id) => id !== String(userid));
        // Remove 5 points if upvotes drop below 5
        if (answer.upvotes.length === 4) {
          await user.findByIdAndUpdate(answer.userid, { $inc: { points: -5 } });
        }
      }
    } else if (value === "downvote") {
      if (upindex !== -1) {
        answer.upvotes = answer.upvotes.filter((id) => id !== String(userid));
        // Remove 5 points if upvotes drop below 5
        if (answer.upvotes.length === 4) {
          await user.findByIdAndUpdate(answer.userid, { $inc: { points: -5 } });
        }
      }
      if (downindex === -1) {
        answer.downvotes.push(userid);
      } else {
        answer.downvotes = answer.downvotes.filter((id) => id !== String(userid));
      }
    }
    await questionDoc.save();
    res.status(200).json({ data: questionDoc });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};
const updatenoofanswer = async (_id, noofanswer) => {
  try {
    await question.findByIdAndUpdate(_id, { $set: { noofanswer: noofanswer } });
  } catch (error) {
    console.log(error);
  }
};
export const deleteanswer = async (req, res) => {
  const { id: _id } = req.params;
  const { noofanswer, answerid } = req.body;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "question unavailable" });
  }
  if (!mongoose.Types.ObjectId.isValid(answerid)) {
    return res.status(400).json({ message: "answer unavailable" });
  }
  updatenoofanswer(_id, noofanswer);
  try {
    // Find the answer to get the userid before deleting
    const questionDoc = await question.findById(_id);
    const answerToDelete = questionDoc.answer.id(answerid);
    if (answerToDelete) {
      // Reduce 5 points from user for deleting answer
      await user.findByIdAndUpdate(answerToDelete.userid, { $inc: { points: -5 } });
    }
    const updatequestion = await question.updateOne(
      { _id },
      {
        $pull: { answer: { _id: answerid } },
      }
    );
    res.status(200).json({ data: updatequestion });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};
