# Video Question Upload Feature Setup

## Overview
This feature allows students to upload video questions with OTP authentication, file size/duration limits, and time restrictions.

## Features Implemented

### 1. OTP Authentication
- Email-based OTP verification before video upload
- 6-digit OTP valid for 10 minutes
- One-time use OTPs
- Automatic cleanup of expired OTPs

### 2. Video Upload Restrictions
- **File Size**: Maximum 50MB
- **Duration**: Maximum 2 minutes (validation needed)
- **File Types**: MP4, AVI, MOV, WMV, WEBM
- **Time Window**: Only between 2:00 PM and 7:00 PM

### 3. Enhanced Question Model
- Added video-specific fields to question schema
- OTP verification tracking
- Video metadata storage

## Environment Variables Required

Add these to your `.env` file in the server directory:

```env
# Email Configuration (for OTP)
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password

# Firebase Configuration (for video storage)
FIREBASE_API_KEY=your_firebase_api_key
FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_project.appspot.com
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id
```

## Dependencies Added

The following packages were added to `package.json`:
- `nodemailer`: For sending OTP emails
- `multer`: For handling file uploads
- `ffprobe-static`: For video duration validation (optional)

## API Endpoints

### OTP Management
- `POST /otp/send` - Send OTP to email
- `POST /otp/verify` - Verify OTP
- `GET /otp/check-time` - Check if upload time is allowed

### Video Questions
- `POST /video-question/upload` - Upload video question (requires OTP)
- `POST /video-question/validate` - Validate video file
- `GET /video-question/` - Get all video questions

## Frontend Features

### Ask Question Page Updates
- Toggle between text and video questions
- Time restriction warnings
- OTP verification flow
- Video file selection with validation
- Progress indicators and status messages

### User Experience
- Clear visual feedback for each step
- Disabled states when requirements not met
- File size and type validation
- Real-time upload time checking

## Setup Instructions

1. **Install Dependencies**:
   ```bash
   cd server
   npm install nodemailer multer ffprobe-static
   ```

2. **Configure Email**:
   - Set up Gmail App Password for EMAIL_PASS
   - Add your Gmail address to EMAIL_USER

3. **Configure Firebase**:
   - Set up Firebase Storage
   - Add Firebase config to environment variables

4. **Start Server**:
   ```bash
   npm start
   ```

## Usage Flow

1. User navigates to Ask Question page
2. Selects "Video Question" option
3. System checks if current time is within allowed hours (2 PM - 7 PM)
4. User enters email and requests OTP
5. User receives OTP via email
6. User enters and verifies OTP
7. User selects video file (validated for size/type)
8. User submits video question
9. Video is uploaded to Firebase Storage
10. Question is saved with video metadata

## Security Features

- OTP expiration (10 minutes)
- One-time use OTPs
- Email verification required
- Time-based upload restrictions
- File type and size validation
- User authentication required

## Database Models

### OTP Model
```javascript
{
  email: String,
  otp: String,
  purpose: String, // 'video_upload'
  isUsed: Boolean,
  expiresAt: Date,
  createdAt: Date
}
```

### Enhanced Question Model
```javascript
{
  // ... existing fields
  isVideoQuestion: Boolean,
  videoUrl: String,
  videoDuration: Number, // seconds
  videoSize: Number, // bytes
  otpVerified: Boolean
}
```

## Error Handling

- Invalid file types/sizes
- Expired or invalid OTPs
- Time restriction violations
- Network/upload failures
- User authentication errors

## Future Enhancements

- Video duration validation using ffprobe
- Video thumbnail generation
- Video compression
- Multiple video format support
- Video streaming optimization
