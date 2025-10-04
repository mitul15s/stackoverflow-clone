import express from "express";
import { 
  requestPasswordReset, 
  resetPassword, 
  checkResetStatus, 
  generateNewPassword 
} from "../controller/passwordReset.js";

const router = express.Router();

// Request password reset (email or phone)
router.post("/request", requestPasswordReset);

// Reset password using temporary password
router.post("/reset", resetPassword);

// Check reset status and daily limits
router.get("/status", checkResetStatus);

// Generate new random password (utility endpoint)
router.post("/generate-password", generateNewPassword);

export default router;
