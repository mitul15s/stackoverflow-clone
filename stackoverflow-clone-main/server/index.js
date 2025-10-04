import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import userroutes from "./routes/auth.js";
import questionroute from "./routes/question.js";
import answerroutes from "./routes/answer.js";
import publicroutes from "./routes/public.js";
import friendshiproutes from "./routes/friendship.js";
import otproutes from "./routes/otp.js";
import videoQuestionroutes from "./routes/videoQuestion.js";
import passwordResetroutes from "./routes/passwordReset.js";
import subscriptionRoutes from "./routes/subscription.js";
import Subscription from "./models/subscription.js";

const app = express();
dotenv.config();
app.use(express.json({ limit: "30mb", extended: true }));
app.use(express.urlencoded({ limit: "30mb", extended: true }));
app.use(cors());

app.get("/", (req, res) => {
  res.send("Stackoverflow clone is running perfect");
});

app.use('/user', userroutes);
app.use('/question', questionroute);
app.use('/answer', answerroutes);
app.use('/public', publicroutes);
app.use('/friendship', friendshiproutes);
app.use('/otp', otproutes);
app.use('/video-question', videoQuestionroutes);
app.use('/password-reset', passwordResetroutes);
app.use('/subscription', subscriptionRoutes);
import paymentRoutes from "./routes/payment.js";
app.use('/payment', paymentRoutes);

const PORT = process.env.PORT || 5000;
const databaseurl = process.env.MONGODB_URL;

async function seedSubscriptions() {
  const defaults = [
    { name: 'free', price: 0, maxQuestionsPerDay: 1, description: 'Free plan: 1 question/day' },
    { name: 'bronze', price: 100, maxQuestionsPerDay: 5, description: 'Bronze plan: 5 questions/day' },
    { name: 'silver', price: 300, maxQuestionsPerDay: 10, description: 'Silver plan: 10 questions/day' },
    { name: 'gold', price: 1000, maxQuestionsPerDay: -1, description: 'Gold plan: Unlimited questions/day' },
  ];
  for (const plan of defaults) {
    const existing = await Subscription.findOne({ name: plan.name });
    if (!existing) {
      await Subscription.create(plan);
      console.log(`➡️ Seeded plan: ${plan.name}`);
    }
  }
}

mongoose
  .connect(databaseurl, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log("✅ Connected to MongoDB");
    await seedSubscriptions();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
  });
