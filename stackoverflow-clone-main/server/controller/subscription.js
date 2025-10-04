import mongoose from "mongoose";
import Subscription from "../models/subscription.js";

export const getAllSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find();
    res.status(200).json({ data: subscriptions });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const createSubscription = async (req, res) => {
  const { name, price, maxQuestionsPerDay, description } = req.body;
  try {
    const newSubscription = await Subscription.create({
      name,
      price,
      maxQuestionsPerDay,
      description,
    });
    res.status(201).json({ data: newSubscription });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const updateSubscription = async (req, res) => {
  const { id } = req.params;
  const { name, price, maxQuestionsPerDay, description } = req.body;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Subscription unavailable" });
  }
  try {
    const updatedSubscription = await Subscription.findByIdAndUpdate(
      id,
      { name, price, maxQuestionsPerDay, description },
      { new: true }
    );
    res.status(200).json({ data: updatedSubscription });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const deleteSubscription = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Subscription unavailable" });
  }
  try {
    await Subscription.findByIdAndDelete(id);
    res.status(200).json({ message: "Subscription deleted" });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};
