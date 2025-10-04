import question from '../models/question.js';
import user from '../models/auth.js';
import OTP from '../models/otp.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { initializeApp } from 'firebase/app';

// Initialize Firebase (you'll need to add your Firebase config)
const firebaseConfig = {
  // Add your Firebase config here
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

const firebaseApp = initializeApp(firebaseConfig);

// Check if current time is within allowed video upload hours (2 PM to 7 PM)
const isWithinUploadHours = () => {
  const now = new Date();
  const currentHour = now.getHours();
  return currentHour >= 14 && currentHour < 19; // 2 PM to 7 PM
};

// Get video duration using a simple approach (you might want to use ffprobe for more accuracy)
const getVideoDuration = (file) => {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      window.URL.revokeObjectURL(video.src);
      resolve(video.duration);
    };
    video.src = URL.createObjectURL(file);
  });
};

export const uploadVideoQuestion = async (req, res) => {
  try {
    const { questiontitle, questionbody, questiontags, email, otp } = req.body;
    const userId = req.userId;
    const videoFile = req.file;

    // Parse questiontags if it's a JSON string
    let tags = questiontags;
    if (typeof questiontags === 'string') {
      try {
        tags = JSON.parse(questiontags);
      } catch (e) {
        tags = [questiontags];
      }
    }

    // Check if user exists
    const userData = await user.findById(userId);
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    // Verify email matches user's email
    if (userData.email !== email) {
      return res.status(400).json({ message: "Email does not match your account" });
    }

    // Check if current time is within allowed hours
    if (!isWithinUploadHours()) {
      return res.status(403).json({ 
        message: "Video uploads are only allowed between 2:00 PM and 7:00 PM" 
      });
    }

    // Verify OTP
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

    // Check if video file exists
    if (!videoFile) {
      return res.status(400).json({ message: "Video file is required" });
    }

    // Validate video file size (50MB = 50 * 1024 * 1024 bytes)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (videoFile.size > maxSize) {
      return res.status(400).json({ 
        message: "Video file size must be less than 50MB" 
      });
    }

    // Validate video file type
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm'];
    if (!allowedTypes.includes(videoFile.mimetype)) {
      return res.status(400).json({ 
        message: "Only video files (MP4, AVI, MOV, WMV, WEBM) are allowed" 
      });
    }

    // For now, we'll assume the video duration is valid
    // In a real implementation, you'd use ffprobe to get actual duration
    // This is a placeholder - you might want to implement proper video duration checking
    const estimatedDuration = 120; // Assume 2 minutes for now

    // Upload video to Firebase Storage
    const storage = getStorage(firebaseApp);
    const videoPath = `video-questions/${userId}/${Date.now()}_${videoFile.originalname}`;
    const videoRef = ref(storage, videoPath);
    
    // Convert buffer to blob for Firebase upload
    const videoBlob = new Blob([videoFile.buffer], { type: videoFile.mimetype });
    await uploadBytes(videoRef, videoBlob);
    const videoUrl = await getDownloadURL(videoRef);

    // Mark OTP as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    // Create video question
    const videoQuestion = new question({
      questiontitle,
      questionbody,
      questiontags: tags,
      userposted: userData.name,
      userid: userId,
      isVideoQuestion: true,
      videoUrl,
      videoDuration: estimatedDuration,
      videoSize: videoFile.size,
      otpVerified: true
    });

    await videoQuestion.save();

    res.status(200).json({ 
      data: videoQuestion,
      message: "Video question uploaded successfully"
    });

  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({ message: "Failed to upload video question" });
  }
};

export const validateVideoFile = async (req, res) => {
  try {
    const videoFile = req.file;

    if (!videoFile) {
      return res.status(400).json({ message: "No video file provided" });
    }

    // Validate file size (50MB)
    const maxSize = 50 * 1024 * 1024;
    if (videoFile.size > maxSize) {
      return res.status(400).json({ 
        message: "Video file size must be less than 50MB",
        maxSize: maxSize,
        currentSize: videoFile.size
      });
    }

    // Validate file type
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm'];
    if (!allowedTypes.includes(videoFile.mimetype)) {
      return res.status(400).json({ 
        message: "Only video files (MP4, AVI, MOV, WMV, WEBM) are allowed",
        allowedTypes
      });
    }

    // Check upload time
    if (!isWithinUploadHours()) {
      return res.status(403).json({ 
        message: "Video uploads are only allowed between 2:00 PM and 7:00 PM" 
      });
    }

    res.status(200).json({ 
      message: "Video file is valid",
      fileInfo: {
        name: videoFile.originalname,
        size: videoFile.size,
        type: videoFile.mimetype
      }
    });

  } catch (error) {
    console.error('Video validation error:', error);
    res.status(500).json({ message: "Failed to validate video file" });
  }
};

export const getVideoQuestions = async (req, res) => {
  try {
    const videoQuestions = await question.find({ isVideoQuestion: true })
      .sort({ askedon: -1 })
      .populate('userid', 'name email');

    res.status(200).json({ data: videoQuestions });
  } catch (error) {
    console.error('Get video questions error:', error);
    res.status(500).json({ message: "Failed to fetch video questions" });
  }
};
