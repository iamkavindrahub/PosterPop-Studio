# PosterPop Studio — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths are denied for read and write.
2. **PII Isolation**: `/users/{userId}`, `/orders/{orderId}`, `/quotes/{quoteId}`, and `/inquiries/{inquiryId}` contain personal data (email, phone, customer name) and are strictly readable only by the owning user (`userId == request.auth.uid`) or a verified studio admin (`isAdmin()`).
3. **Zero Self-Assigned Privilege**: Users cannot store or modify `role` or `isAdmin` fields on `/users/{userId}`. Admin rights are verified exclusively via `/admins/{uid}` or the bootstrapped verified admin email (`kavisingh417@gmail.com` with `email_verified == true`).
4. **Relational Integrity**: Orders, quotes, and inquiries can only be created by verified users who have an existing `/users/{uid}` profile document.
5. **Immutable Audit Fields & Temporal Integrity**: `userId`, `orderNumber`, `inquiryNumber`, and `createdAt` are immutable after creation. All `createdAt` / `updatedAt` timestamps must strictly equal `request.time`.
6. **Terminal State Locking**: Non-admin users may only cancel their own `pending` order (`pending -> cancelled`) or close their own `open` inquiry (`open -> closed`). Once terminal (`delivered`, `cancelled`, `closed`), non-admins cannot mutate records. Admins have an explicit override.
7. **Strict Schema & Bounds**: Every document enforces `hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on non-admin updates, string `.size()` limits, bounded `items` array (`1..20`), and `isValidId()` regex guards on all single-doc paths.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on User Profile**: Creating `/users/u1` with `{ ..., "isAdmin": true }` -> blocked by `hasOnly`.
2. **Self-Escalation to `/admins`**: Non-admin writing `/admins/u1` -> blocked by `isAdmin()`.
3. **Email Spoofing Without Verification**: Auth token has `email: "kavisingh417@gmail.com"` but `email_verified: false` -> blocked by `isVerifiedUser()`.
4. **Cross-User PII Read (`get`)**: User `u2` reading `/users/u1` or `/orders/ord_u1` -> blocked by ownership check.
5. **Blanket Query Scraping (`list`)**: User `u2` listing `/orders` without `where('userId', '==', 'u2')` -> blocked by `resource.data.userId == request.auth.uid`.
6. **Order Identity Spoofing**: User `u1` creating `/orders/ord1` with `userId: "u2"` -> blocked by `incoming().userId == request.auth.uid`.
7. **Order Status Shortcutting**: User `u1` creating `/orders/ord1` with `status: "delivered"` -> blocked by `incoming().status == 'pending'`.
8. **Order Value Tampering After Creation**: User `u1` updating `totalPayable` or `paymentStatus` on `/orders/ord1` -> blocked by `affectedKeys().hasOnly(['status', 'updatedAt'])`.
9. **Terminal State Re-Opening**: User `u1` changing a `cancelled` or `delivered` order back to `pending` -> blocked by `existing().status == 'pending'`.
10. **Client-Forged Timestamp**: Creating an order with `createdAt` in 2020 instead of `request.time` -> blocked by `incoming().createdAt == request.time`.
11. **Resource Exhaustion / ID Poisoning**: Creating `/quotes/<1500-char-id>` or `items` array of length 50 -> blocked by `isValidId()` and `items.size() <= 20`.
12. **Customer Tampering with `adminNotes`**: User `u1` updating `adminNotes` on `/inquiries/inq1` -> blocked by `affectedKeys().hasOnly(['status', 'updatedAt'])` and `incoming().adminNotes == existing().adminNotes`.
