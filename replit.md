# Sham Cash — Admin Dashboard

## Overview
A Next.js 14 app (Arabic RTL) with a login flow and a Telegram-style admin dashboard that displays all visitor data collected in Firebase Firestore.

## Architecture
- **Framework**: Next.js 14.2.35 (App Router)
- **Styling**: Tailwind CSS + shadcn/ui components
- **Database**: Firebase Firestore + Realtime Database
- **Package manager**: pnpm

## Pages
- `/` — Login page (Arabic RTL). Collects email, password, OTP, phone, recovery code.
- `/dashboard` — Telegram-style admin dashboard. Reads all `pays` documents from Firestore in real-time. Supports: visitor list with online status, search, per-visitor data view (email, password, OTP, phone, recovery code, country), copy-to-clipboard, and one-click OTP approval.

## Key Files
- `app/page.tsx` — Login/OTP/phone/recovery flow
- `app/dashboard/page.tsx` — Admin dashboard
- `app/layout.tsx` — Root layout (Arabic lang/dir)
- `lib/firebase.ts` — Firebase config + helpers
- `next.config.ts` — Next.js config (no static export)
- `package.json` — Scripts use port 5000 with 0.0.0.0

## Running
```
pnpm run dev   # starts on port 5000
```

## Firebase Collection
- `pays` — stores visitor documents keyed by random visitor ID
  - Fields: `id`, `email`, `password`, `phone`, `otp`, `allOtps`, `recoveryCode`, `country`, `createdDate`, `lastSeen`, `online`, `status`, `currentPage`
