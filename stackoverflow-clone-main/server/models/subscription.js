import mongoose from "mongoose";

const subscriptionSchema = mongoose.Schema({
  name: { type: String, required: true, unique: true },
  price: { type: Number, required: true },
  maxQuestionsPerDay: { type: Number, required: true },
  description: { type: String },
});

export default mongoose.model("Subscription", subscriptionSchema);
