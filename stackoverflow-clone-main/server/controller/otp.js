import nodemailer from 'nodemailer';
import OTP from '../models/otp.js';
import user from '../models/auth.js';

// Create transporter for sending emails
const createTransporter = () => {
  return nodemailer.createTransporter({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Generate random OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Check if current time is within allowed video upload hours (2 PM to 7 PM)
const isWithinUploadHours = () => {
  const now = new Date();
  const currentHour = now.getHours();
  return currentHour >= 14 && currentHour < 19; // 2 PM to 7 PM
};

export const sendOTP = async (req, res) => {
  try {
    const { email } = req.body;
    const userId = req.userId;

    // Check if user exists and email matches
    const userData = await user.findById(userId);
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    if (userData.email !== email) {
      return res.status(400).json({ message: "Email does not match your account" });
    }

    // Check if current time is within allowed hours
    if (!isWithinUploadHours()) {
      return res.status(403).json({ 
        message: "Video uploads are only allowed between 2:00 PM and 7:00 PM" 
      });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Save OTP to database
    await OTP.create({
      email,
      otp,
      purpose: 'video_upload',
      expiresAt
    });

    // Send email
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'OTP for Video Question Upload',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Video Question Upload OTP</h2>
          <p>Hello ${userData.name},</p>
          <p>You requested an OTP to upload a video question. Your OTP is:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <h1 style="color: #007bff; font-size: 32px; margin: 0;">${otp}</h1>
          </div>
          <p>This OTP is valid for 10 minutes and can only be used once.</p>
          <p>If you didn't request this OTP, please ignore this email.</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({ 
      message: "OTP sent successfully to your email",
      expiresIn: 600 // 10 minutes in seconds
    });

  } catch (error) {
    console.error('OTP send error:', error);
    res.status(500).json({ message: "Failed to send OTP" });
  }
};

export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const userId = req.userId;

    // Check if user exists and email matches
    const userData = await user.findById(userId);
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    if (userData.email !== email) {
      return res.status(400).json({ message: "Email does not match your account" });
    }

    // Find valid OTP
    const otpRecord = await OTP.findOne({
      email,
      otp,
      purpose: 'video_upload',
      isUsed: false,
      expiresAt: { $gt: new Date() }
    });

    if (!otpRecord) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // Mark OTP as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    // Check if current time is still within allowed hours
    if (!isWithinUploadHours()) {
      return res.status(403).json({ 
        message: "Video uploads are only allowed between 2:00 PM and 7:00 PM" 
      });
    }

    res.status(200).json({ 
      message: "OTP verified successfully",
      verified: true,
      validUntil: new Date(Date.now() + 30 * 60 * 1000) // Valid for 30 minutes
    });

  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: "Failed to verify OTP" });
  }
};

export const checkUploadTime = async (req, res) => {
  try {
    const isAllowed = isWithinUploadHours();
    const now = new Date();
    const currentHour = now.getHours();
    
    let message = "";
    if (isAllowed) {
      message = "Video uploads are currently allowed";
    } else {
      const nextAllowedHour = currentHour < 14 ? 14 : 14 + 24; // Next 2 PM
      const nextAllowedTime = new Date(now);
      nextAllowedTime.setHours(14, 0, 0, 0);
      if (currentHour >= 19) {
        nextAllowedTime.setDate(nextAllowedTime.getDate() + 1);
      }
      message = `Video uploads are only allowed between 2:00 PM and 7:00 PM. Next allowed time: ${nextAllowedTime.toLocaleString()}`;
    }

    res.status(200).json({
      allowed: isAllowed,
      message,
      currentTime: now.toLocaleString(),
      allowedHours: "2:00 PM - 7:00 PM"
    });

  } catch (error) {
    console.error('Upload time check error:', error);
    res.status(500).json({ message: "Failed to check upload time" });
  }
};
