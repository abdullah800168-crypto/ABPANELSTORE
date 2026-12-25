# AB PANEL STORE

**YOUR DIGITAL WORLD, ONE STORE.**

A full-stack digital ecommerce platform built with React, TypeScript, Tailwind CSS, React Router, Recharts, and Firebase (Authentication, Cloud Firestore, Firebase Storage).

## What Is Included
- **Public Storefront**: Home, All Products (search, category filter, sorting, offers toggle), Product Categories, Product Details (gallery, reviews, wishlist), Special Offers, About Us, Contact Us, FAQ, Privacy Policy, Terms & Conditions, Refund Policy.
- **Authentication**: Real Firebase Google Sign-In (`signInWithPopup`) and Email/Password signup, login, email verification, and password reset.
- **Cart & Checkout**: Slide-over cart drawer with coupon validation and Pakistan manual payment methods (Easypaisa, JazzCash, Bank Transfer). Orders remain in `Awaiting Payment` / `Payment Under Review` until manually reviewed by an admin.
- **Customer Dashboard**: Overview, My Orders, Order Details with transaction reference & receipt proof upload, My Wallet, Payment History, My Profile, Notifications, Support Tickets (threaded replies), and Settings.
- **Admin Panel**: Dashboard KPIs, Products CRUD, Categories CRUD, Orders Management, Manual Payment Approval/Rejection, Verified Transactions Ledger, Customers Management, Coupons Management, Reviews Moderation, Banners Management, Support Ticket Replies, Analytics Charts, Website & Payment Settings, and Admin Audit Logs.

## Firebase Configuration Notes
This project uses `firebase-applet-config.json` automatically provisioned for Firebase Authentication and Cloud Firestore (`ai-studio-0483d365-2d1a-4630-bff7-41293514e1fe`).

### Enabling Email/Password Login
Google Sign-In is enabled automatically. To enable Email/Password registration and login:
1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Select project `gen-lang-client-0669628082`.
3. Navigate to **Authentication → Sign-in method**.
4. Enable **Email/Password** and click **Save**.

### Admin Authorization
- Admin access is strictly protected by `firestore.rules` and `storage.rules`.
- Public users cannot assign themselves the `admin` role or modify `walletBalance` / `accountStatus`.
- Additional admins can be granted from the Firebase Console by adding a document at `/admins/{uid}` containing `{ uid, email, grantedAt }`.
- On first admin login, click **Load Starter Catalog to Firestore** on the Admin Dashboard to populate editable categories, products, and default store settings.

### Storage Rules
Deploy `storage.rules` in Firebase Storage to enforce authenticated upload limits (images only, max 5 MB).

## Security Rules Review
The included `firestore.rules` enforces strict validation blueprints, ownership isolation, `request.time` timestamps, and role checks. Please review and test rules in the Firebase Console Rules Playground before sharing widely or accepting live customer payments.

## Deploying to Vercel
1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Build command: `npm run build`, Output directory: `dist`.
4. `vercel.json` is included so SPA routes resolve correctly on refresh.
5. Add your Vercel production domain under **Firebase Console → Authentication → Settings → Authorized domains**.
