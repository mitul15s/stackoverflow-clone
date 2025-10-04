import nodemailer from 'nodemailer';
import bcrypt from 'bcryptjs';
import user from '../models/auth.js';
import PasswordReset from '../models/passwordReset.js';
import { generateRandomPassword, generateResetToken } from '../utils/passwordGenerator.js';

// Create transporter for sending emails
const createTransporter = () => {
  // Nodemailer API is createTransport (not createTransporter)
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });
};

// Check if user has already requested password reset today
const checkDailyLimit = async (userId, email) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayRequests = await PasswordReset.countDocuments({
    $or: [
      { userId: userId },
      { email: email }
    ],
    requestDate: {
      $gte: today,
      $lt: tomorrow
    }
  });

  return todayRequests;
};

export const requestPasswordReset = async (req, res) => {
  try {
    const { email, phone, resetMethod } = req.body;

    // Validate input
    if (!resetMethod || !['email', 'phone'].includes(resetMethod)) {
      return res.status(400).json({ message: "Invalid reset method. Use 'email' or 'phone'" });
    }

    if (resetMethod === 'email' && !email) {
      return res.status(400).json({ message: "Email is required for email reset" });
    }

    if (resetMethod === 'phone' && !phone) {
      return res.status(400).json({ message: "Phone number is required for phone reset" });
    }

    // Find user by email or phone
    let userData;
    if (resetMethod === 'email') {
      userData = await user.findOne({ email });
      if (!userData) {
        return res.status(404).json({ message: "No account found with this email address" });
      }
    } else {
      // For phone reset, you'd need to add phone field to user model
      // For now, we'll use email as fallback
      userData = await user.findOne({ email });
      if (!userData) {
        return res.status(404).json({ message: "No account found with this phone number" });
      }
    }

    // Check daily limit
    const requestsToday = await checkDailyLimit(userData._id, userData.email);
    if (requestsToday >= 1) {
      return res.status(429).json({ 
        message: "You can only request password reset once per day. Please try again tomorrow.",
        canRetryAfter: "24 hours",
        requestsToday: requestsToday
      });
    }

    // Generate new password and reset token
    const tempPassword = generateRandomPassword(12);
    const resetToken = generateResetToken();
    const hashedTempPassword = await bcrypt.hash(tempPassword, 12);

    // Set expiration time (24 hours)
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // Save reset request
    const resetRequest = await PasswordReset.create({
      email: userData.email,
      phone: phone || null,
      resetToken,
      tempPassword: hashedTempPassword,
      expiresAt,
      resetMethod,
      userId: userData._id
    });

    // Send email with temporary password
    const transporter = createTransporter();
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userData.email,
      subject: 'Password Reset Request - Temporary Password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #333; text-align: center;">Password Reset Request</h2>
          
          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p>Hello <strong>${userData.name}</strong>,</p>
            <p>You requested a password reset for your account. Here is your temporary password:</p>
            
            <div style="background-color: #e3f2fd; padding: 15px; text-align: center; margin: 20px 0; border-radius: 5px;">
              <h3 style="color: #1976d2; margin: 0; font-size: 24px; letter-spacing: 2px;">
                ${tempPassword}
              </h3>
            </div>
            
            <div style="background-color: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107;">
              <h4 style="color: #856404; margin-top: 0;">Important Instructions:</h4>
              <ol style="color: #856404; margin: 0;">
                <li>Use this temporary password to log into your account</li>
                <li>Change your password immediately after logging in</li>
                <li>This temporary password expires in 24 hours</li>
                <li>You can only request password reset once per day</li>
              </ol>
            </div>
          </div>
          
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h4 style="color: #666; margin-top: 0;">Security Information:</h4>
            <ul style="color: #666; margin: 0;">
              <li>Reset Method: ${resetMethod}</li>
              <li>Request Time: ${new Date().toLocaleString()}</li>
              <li>Expires: ${expiresAt.toLocaleString()}</li>
            </ul>
          </div>
          
          <p style="color: #666; font-size: 12px; text-align: center; margin-top: 30px;">
            If you didn't request this password reset, please ignore this email or contact support.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      message: "Password reset email sent successfully",
      resetMethod,
      expiresIn: "24 hours",
      canRequestAgain: "tomorrow"
    });

  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ message: "Failed to process password reset request" });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, tempPassword, newPassword } = req.body;

    if (!email || !tempPassword || !newPassword) {
      return res.status(400).json({ message: "Email, temporary password, and new password are required" });
    }

    // Find valid reset request
    const resetRequest = await PasswordReset.findOne({
      email,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ requestDate: -1 });

    if (!resetRequest) {
      return res.status(400).json({ message: "Invalid or expired reset request" });
    }

    // Verify temporary password
    const isValidTempPassword = await bcrypt.compare(tempPassword, resetRequest.tempPassword);
    if (!isValidTempPassword) {
      return res.status(400).json({ message: "Invalid temporary password" });
    }

    // Find user
    const userData = await user.findById(resetRequest.userId);
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    // Update user password
    userData.password = hashedNewPassword;
    await userData.save();

    // Mark reset request as used
    resetRequest.isUsed = true;
    await resetRequest.save();

    res.status(200).json({
      message: "Password reset successfully",
      success: true
    });

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ message: "Failed to reset password" });
  }
};

export const checkResetStatus = async (req, res) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Find user
    const userData = await user.findOne({ email });
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check daily limit
    const requestsToday = await checkDailyLimit(userData._id, email);
    const canRequest = requestsToday < 1;

    // Check if there's an active reset request
    const activeReset = await PasswordReset.findOne({
      email,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ requestDate: -1 });

    res.status(200).json({
      canRequestReset: canRequest,
      requestsToday,
      hasActiveReset: !!activeReset,
      activeResetExpires: activeReset ? activeReset.expiresAt : null,
      nextRequestAllowed: !canRequest ? "tomorrow" : "now"
    });

  } catch (error) {
    console.error('Check reset status error:', error);
    res.status(500).json({ message: "Failed to check reset status" });
  }
};

export const generateNewPassword = async (req, res) => {
  try {
    const { length = 12 } = req.body;

    if (length < 8 || length > 20) {
      return res.status(400).json({ message: "Password length must be between 8 and 20 characters" });
    }

    const newPassword = generateRandomPassword(length);

    res.status(200).json({
      password: newPassword,
      requirements: {
        length: `${length} characters`,
        contains: "Only uppercase and lowercase letters",
        excludes: "No numbers or special characters"
      }
    });

  } catch (error) {
    console.error('Password generation error:', error);
    res.status(500).json({ message: "Failed to generate password" });
  }
};
