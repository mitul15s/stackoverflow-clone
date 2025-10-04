import mongoose from "mongoose";
import user from "../models/auth.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
export const Signup = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const exisitinguser = await user.findOne({ email });
    if (exisitinguser) {
      return res.status(404).json({ message: "User already exist" });
    }
    
    const hashpassword = await bcrypt.hash(password, 12);
    const newuser = await user.create({
      name,
      email,
      password: hashpassword,
    });
    
    const token = jwt.sign(
      { email: newuser.email, id: newuser._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    
    res.status(200).json({ data: newuser, token });
  } catch (error) {
    res.status(500).json("something went wrong..");
    return;
  }
};
export const Login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const exisitinguser = await user.findOne({ email });
    if (!exisitinguser) {
      return res.status(404).json({ message: "User does not exist" });
    }

    const ispasswordcrct = await bcrypt.compare(
      password,
      exisitinguser.password
    );
    if (!ispasswordcrct) {
      return res.status(400).json({ message: "Invalid password" });
    }
    const token = jwt.sign(
      { email: exisitinguser.email, id: exisitinguser._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    res.status(200).json({ data: exisitinguser, token });
  } catch (error) {
    res.status(500).json("something went wrong..");
    return;
  }
};
export const getallusers = async (req, res) => {
  try {
    const alluser = await user.find();
    res.status(200).json({ data: alluser });
  } catch (error) {
    res.status(500).json("something went wrong..");
    return;
  }
};
export const updateprofile = async (req, res) => {
  const { id: _id } = req.params;
  const { name, about, tags } = req.body.editForm;
  if (!mongoose.Types.ObjectId.isValid(_id)) {
    return res.status(400).json({ message: "User unavailable" });
  }
  try {
    const updateprofile = await user.findByIdAndUpdate(
      _id,
      { $set: { name: name, about: about, tags: tags } },
      { new: true }
    );
    res.status(200).json({ data: updateprofile });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const GoogleLogin = async (req, res) => {
  const { name, email, googleId } = req.body;
  try {
    // Check if user already exists
    let existingUser = await user.findOne({ email });
    
    if (existingUser) {
      // User exists, generate token and return
      const token = jwt.sign(
        { email: existingUser.email, id: existingUser._id },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
      );
      return res.status(200).json({ data: existingUser, token });
    }
    
    // User doesn't exist, create new user
    const newUser = await user.create({
      name,
      email,
      password: "", // No password for Google users
      googleId: googleId || "",
    });
    
    const token = jwt.sign(
      { email: newUser.email, id: newUser._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );
    
    res.status(200).json({ data: newUser, token });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const LoginWithTempPassword = async (req, res) => {
  const { email, tempPassword } = req.body;
  try {
    const existingUser = await user.findOne({ email });
    if (!existingUser) {
      return res.status(404).json({ message: "User does not exist" });
    }

    // Import PasswordReset model
    const PasswordReset = (await import('../models/passwordReset.js')).default;

    // Find valid reset request with temporary password
    const resetRequest = await PasswordReset.findOne({
      email,
      isUsed: false,
      expiresAt: { $gt: new Date() }
    }).sort({ requestDate: -1 });

    if (!resetRequest) {
      return res.status(400).json({ message: "No valid password reset request found" });
    }

    // Verify temporary password
    const isValidTempPassword = await bcrypt.compare(tempPassword, resetRequest.tempPassword);
    if (!isValidTempPassword) {
      return res.status(400).json({ message: "Invalid temporary password" });
    }

    // Generate JWT token
    const token = jwt.sign(
      { email: existingUser.email, id: existingUser._id },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.status(200).json({
      data: existingUser,
      token,
      requirePasswordChange: true,
      message: "Logged in with temporary password. Please change your password immediately."
    });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};

export const transferPoints = async (req, res) => {
  const { recipientId, pointsToTransfer } = req.body;
  const senderId = req.userid; // from auth middleware

  if (!mongoose.Types.ObjectId.isValid(recipientId)) {
    return res.status(400).json({ message: "Invalid recipient" });
  }

  try {
    const sender = await user.findById(senderId);
    const recipient = await user.findById(recipientId);

    if (!sender || !recipient) {
      return res.status(404).json({ message: "User not found" });
    }

    if (sender.points < 10) {
      return res.status(400).json({ message: "You need at least 10 points to transfer" });
    }

    if (pointsToTransfer > sender.points) {
      return res.status(400).json({ message: "Insufficient points" });
    }

    if (pointsToTransfer <= 0) {
      return res.status(400).json({ message: "Invalid points amount" });
    }

    // Transfer points
    await user.findByIdAndUpdate(senderId, { $inc: { points: -pointsToTransfer } });
    await user.findByIdAndUpdate(recipientId, { $inc: { points: pointsToTransfer } });

    res.status(200).json({ message: "Points transferred successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json("something went wrong..");
    return;
  }
};
