# Troubleshooting Guide

## Common Issues and Solutions

### 1. Network Error / AxiosError

**Error Message:** `Runtime AxiosError: Network Error`

**Cause:** The frontend cannot connect to the backend server.

#### **Solutions:**

#### **A. Start the Backend Server**
```bash
# Navigate to server directory
cd stackoverflow-clone-main/server

# Start the server
npm start
```

The server should start on `http://localhost:5000` and show:
```
✅ Connected to MongoDB
🚀 Server running on port 5000
```

#### **B. Check Server Status**
1. Open browser and go to `http://localhost:5000`
2. You should see: "Stackoverflow clone is running perfect"
3. If not, check the server logs for errors

#### **C. Environment Variables**
Make sure you have a `.env` file in the `server` directory with:
```env
MONGODB_URL=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
PORT=5000
```

#### **D. Database Connection**
- Ensure MongoDB is running
- Check your MongoDB connection string
- Verify network connectivity to MongoDB

### 2. OTP/Video Upload Issues

**Error Message:** `Failed to check upload time` or `Server connection failed`

#### **Solutions:**

#### **A. Server Not Running**
- Follow steps in "Start the Backend Server" above
- The frontend will show a yellow warning when server is disconnected

#### **B. Authentication Issues**
- Make sure you're logged in
- Check if your JWT token is valid
- Try logging out and logging back in

#### **C. Email Configuration**
For OTP functionality, ensure:
```env
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password  # Not your regular password!
```

**Gmail App Password Setup:**
1. Enable 2-factor authentication on Gmail
2. Go to Google Account settings
3. Generate an "App Password" for this application
4. Use the app password (not your regular password)

### 3. Frontend Development Server

**Error Message:** Frontend not loading or build errors

#### **Solutions:**

#### **A. Start Frontend Server**
```bash
# Navigate to frontend directory
cd stackoverflow-clone-main/stack

# Install dependencies (if needed)
npm install

# Start development server
npm run dev
```

#### **B. Check Dependencies**
```bash
# Update dependencies
npm install

# Clear cache if needed
npm cache clean --force
```

### 4. Database Issues

**Error Message:** `MongoDB connection error`

#### **Solutions:**

#### **A. Local MongoDB**
```bash
# Start MongoDB service (Windows)
net start MongoDB

# Start MongoDB service (macOS/Linux)
sudo systemctl start mongod
```

#### **B. MongoDB Atlas (Cloud)**
- Check your connection string
- Verify IP whitelist settings
- Ensure cluster is running

### 5. Port Conflicts

**Error Message:** `Port 5000 already in use`

#### **Solutions:**

#### **A. Kill Process on Port**
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID_NUMBER> /F

# macOS/Linux
lsof -ti:5000 | xargs kill -9
```

#### **B. Use Different Port**
Change in `.env`:
```env
PORT=5001
```

### 6. CORS Issues

**Error Message:** `CORS policy` errors in browser console

#### **Solutions:**

#### **A. Check Server CORS Configuration**
The server should have:
```javascript
app.use(cors());
```

#### **B. Frontend URL Configuration**
Check `axiosinstance.js`:
```javascript
const BASE_URL = "http://localhost:5000";
```

### 7. Firebase Issues (Video Upload)

**Error Message:** Firebase configuration errors

#### **Solutions:**

#### **A. Firebase Configuration**
Ensure Firebase is properly configured in both:
- Frontend: `src/lib/firebase.ts`
- Backend: Environment variables

#### **B. Firebase Storage Rules**
Update Firebase Storage rules to allow uploads:
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Quick Diagnostic Steps

### 1. Check All Services
```bash
# 1. Check if MongoDB is running
# 2. Start backend server
cd server && npm start

# 3. Start frontend (in new terminal)
cd stack && npm run dev

# 4. Test connection
curl http://localhost:5000
```

### 2. Check Browser Console
- Open Developer Tools (F12)
- Look for error messages in Console tab
- Check Network tab for failed requests

### 3. Check Server Logs
- Look at terminal where server is running
- Check for error messages or stack traces
- Verify all routes are loaded correctly

## Getting Help

If you're still experiencing issues:

1. **Check the error message carefully**
2. **Look at browser console for more details**
3. **Verify all services are running**
4. **Check environment variables**
5. **Try restarting all services**

## Error Handling Improvements

The application now includes:
- ✅ **Graceful error handling** for network issues
- ✅ **Server status indicators** in the UI
- ✅ **User-friendly error messages**
- ✅ **Automatic retry mechanisms**
- ✅ **Fallback behavior** when server is unavailable

The frontend will continue to work even when the server is temporarily unavailable, with appropriate warnings shown to users.
