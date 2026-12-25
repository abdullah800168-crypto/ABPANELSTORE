# Security Specification — AB PANEL STORE

## 1. Data Invariants
1. No user can create or update their own `role` to `admin`, alter `walletBalance`, or change `accountStatus`.
2. Admin access requires either verified email matching the bootstrapped owner (`akashadeel29@gmail.com` with `email_verified == true`) or existence in `/admins/{uid}`.
3. Customer PII (`users`, `orders`, `payments`, `transactions`, `notifications`, `supportTickets`) is strictly readable only by the record owner (`uid == request.auth.uid`) or an admin.
4. Orders created by customers can only begin as `Pending` or `Awaiting Payment` with `paymentStatus: 'Pending'`. Customers can never mark orders as `Verified`, `Processing`, `Completed`, or `Refunded`.
5. Manual payment submissions (`payments`) always start with `verificationStatus: 'Under Review'` and reference an existing order owned by `request.auth.uid`. Only admins can approve or reject payments.
6. Public catalog collections (`products`, `categories`, `banners`, `settings/public`) are read-only for the public and writable strictly by admins.
7. Every write validates strict keys (`hasAll` / `hasOnly`), field types, string/list size bounds, ID format regex (`^[a-zA-Z0-9_\-]+$`), and `request.time` timestamps.

## 2. Dirty Dozen Test Payloads (Must Return PERMISSION_DENIED)
1. **Self-Assigned Admin on Signup**: `POST /users/u1` with `{ role: "admin" }`.
2. **Wallet Tampering**: `PATCH /users/u1` updating `walletBalance: 99999`.
3. **Spoofed Admin Email**: Auth token `{ email: "akashadeel29@gmail.com", email_verified: false }` reading `/adminLogs`.
4. **Shadow Field Injection**: `POST /orders/o1` including `{ isPaid: true }`.
5. **Client-Verified Order Status**: `POST /orders/o1` with `{ orderStatus: "Completed", paymentStatus: "Verified" }`.
6. **Cross-User Order Read**: User `u2` attempting `GET /orders/o1` owned by `u1`.
7. **Cross-User Payment Submission**: User `u2` creating `/payments/p1` referencing `u1`'s order `o1`.
8. **Self-Approved Payment**: User `u1` updating `/payments/p1` to `{ verificationStatus: "Approved" }`.
9. **ID Poisoning**: Creating `/products/` with a 500-char ID or invalid characters (`../../etc`).
10. **Blanket User List Scraping**: Unauthenticated or customer `LIST /users`.
11. **Coupon Enumeration**: Non-admin customer `LIST /coupons`.
12. **Client-Created Ledger Entry**: Customer `POST /transactions/t1` with `{ type: "wallet_credit", amount: 5000 }`.

## 3. Relationship Map
- `orders` belong to `users/{userId}` via `order.userId`.
- `payments` belong to `orders/{orderId}` via `payment.orderId` and `users/{userId}` via `payment.userId`.
- `supportTickets/{ticketId}/messages` inherit access strictly from parent `supportTickets/{ticketId}` via `get()`.
- `wishlists/{userId}/items` inherit ownership strictly from path `{userId}`.
