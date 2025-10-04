import Stripe from "stripe";
import Razorpay from "razorpay";
import { sendInvoiceEmail } from "../utils/emailService.js";
import Subscription from "../models/subscription.js";
import user from "../models/auth.js";

// Initialize Stripe and Razorpay safely
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const razorpay = (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
  ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
  : null;

// Helper to check if current time is between 10-11 AM IST
const isPaymentAllowed = () => {
  const now = new Date();
  // Convert to IST
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istOffset = 5.5 * 60 * 60000;
  const istTime = new Date(utc + istOffset);
  const hours = istTime.getHours();
  return hours === 10; // 10:00:00 - 10:59:59 IST
};

export const createStripePaymentIntent = async (req, res) => {
  if (!isPaymentAllowed()) {
    return res.status(403).json({ message: "Payments allowed only between 10-11 AM IST" });
  }
  if (!stripe) {
    return res.status(500).json({ message: "Stripe not configured on server" });
  }
  const { planId, userId } = req.body;
  try {
    const plan = await Subscription.findById(planId);
    if (!plan) {
      return res.status(404).json({ message: "Subscription plan not found" });
    }
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(plan.price * 100), // in paise
      currency: "inr",
      metadata: { userId, planId },
    });
    res.status(200).json({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Stripe payment intent creation failed" });
  }
};

export const createRazorpayOrder = async (req, res) => {
  if (!isPaymentAllowed()) {
    return res.status(403).json({ message: "Payments allowed only between 10-11 AM IST" });
  }
  if (!razorpay) {
    return res.status(500).json({ message: "Razorpay not configured on server" });
  }
  const { planId, userId } = req.body;
  try {
    const plan = await Subscription.findById(planId);
    if (!plan) {
      return res.status(404).json({ message: "Subscription plan not found" });
    }
    const options = {
      amount: Math.round(plan.price * 100), // in paise
      currency: "INR",
      receipt: `receipt_${userId}_${Date.now()}`,
    };
    const order = await razorpay.orders.create(options);
    res.status(200).json({ order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Razorpay order creation failed" });
  }
};

export const confirmPayment = async (req, res) => {
  const { userId, planId, paymentMethod, paymentDetails } = req.body;
  try {
    const plan = await Subscription.findById(planId);
    if (!plan) {
      return res.status(404).json({ message: "Subscription plan not found" });
    }
    // TODO: Verify paymentDetails with payment gateway webhook or API

    // Update user subscription info (requires fields in user schema)
    await user.findByIdAndUpdate(userId, {
      subscriptionPlan: plan._id,
      subscriptionStart: new Date(),
      subscriptionEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    });

    // Send invoice email
    const userData = await user.findById(userId);
    const emailContent = `
      <h1>Subscription Invoice</h1>
      <p>Dear ${userData.name},</p>
      <p>Thank you for subscribing to the ${plan.name} plan.</p>
      <p>Price: ₹${plan.price}</p>
      <p>Valid for 30 days.</p>
      <p>Regards,<br/>StackOverflow Clone Team</p>
    `;
    await sendInvoiceEmail(userData.email, "Subscription Invoice", emailContent);

    res.status(200).json({ message: "Subscription activated and invoice sent" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Payment confirmation failed" });
  }
};
