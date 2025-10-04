import express from "express";
import {
  createStripePaymentIntent,
  createRazorpayOrder,
  confirmPayment,
} from "../controller/payment.js";

const router = express.Router();

router.post("/stripe/create-payment-intent", createStripePaymentIntent);
router.post("/razorpay/create-order", createRazorpayOrder);
router.post("/confirm", confirmPayment);

export default router;
