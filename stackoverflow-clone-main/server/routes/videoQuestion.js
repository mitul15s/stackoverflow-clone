import express from "express";
import auth from "../middleware/auth.js";
import multer from "multer";
import { uploadVideoQuestion, validateVideoFile, getVideoQuestions } from "../controller/videoQuestion.js";

const router = express.Router();

// Configure multer for video uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/webm'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed'), false);
    }
  }
});

// All video question routes require authentication
router.use(auth);

// Upload video question (requires OTP verification)
router.post("/upload", upload.single('video'), uploadVideoQuestion);

// Validate video file before upload
router.post("/validate", upload.single('video'), validateVideoFile);

// Get all video questions
router.get("/", getVideoQuestions);

export default router;
