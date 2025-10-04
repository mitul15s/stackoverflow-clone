# Stack Overflow–style Platform

A full‑stack Q&A platform with rewards, subscriptions, and a social feed.

- Frontend: Next.js/React (stack/)
- Backend: Node.js/Express + MongoDB (server/)
- Media: Firebase Storage • Email: Nodemailer/SMTP
- Payments: Stripe & Razorpay (10:00–10:59 IST window)

## Features
- Ask/answer questions, points (+5 per answer; +5 when answer reaches 5 upvotes; reversible)
- User points visible with secure point transfer (requires ≥10 points)
- Public Space: text/image/video posts with like/comment/share and friend‑based daily quotas
- Video questions: OTP via email, ≤2 minutes, ≤50 MB, uploads 2–7 PM
- Forgot password: 1/day via email/phone, letters‑only generator
- Subscriptions: Free/Bronze/Silver/Gold gate daily question limits; invoice email after payment

## Quick start (dev)
1. Server
   ```bash
   cd server
   npm install
   # copy .env.example to .env and fill values
   npm run start
   ```
2. Frontend
   ```bash
   cd ../stack
   npm install
   # copy .env.local.example to .env.local and set NEXT_PUBLIC_BACKEND_URL
   npm run dev
   ```

## Environment templates
- server/.env.example
- stack/.env.local.example

> Secrets are not committed; see the example env files and provide your own values locally.
