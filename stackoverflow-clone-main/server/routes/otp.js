import express from "express";
import auth from "../middleware/auth.js";
import { sendOTP, verifyOTP, checkUploadTime } from "../controller/otp.js";

const router = express.Router();

// All OTP routes require authentication
router.use(auth);

// Send OTP for video upload
router.post("/send", sendOTP);

// Verify OTP for video upload
router.post("/verify", verifyOTP);

// Check if current time allows video uploads
router.get("/check-time", checkUploadTime);

export default router;
