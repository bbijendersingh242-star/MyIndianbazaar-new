# Indian Bazaar — Security Specification & Threat Model

## 1. Core Data Invariants
1. **Listing Ownership & Immutability**: A listing's `sellerId` and `createdAt` can never be mutated after creation. Only the listing's creator (while unblocked) or an Admin may edit or delete it.
2. **PII Isolation**: User email, phone number, and notification preferences live strictly under `/users/{userId}/private/info` and are readable/writable only by `userId` or an Admin. Public seller cards under `/users/{userId}` expose zero email or phone numbers.
3. **Private Chat Confinement**: A `/chats/{chatId}` document and its `/messages/{messageId}` subcollection are readable and writable strictly by the two participants (`buyerId` and `sellerId`) or an Admin. A buyer cannot create a chat where `buyerId != request.auth.uid`, nor create a chat with themselves (`buyerId != sellerId`).
4. **Admin Enforcement**: Admin actions (managing categories, removing fraudulent listings, blocking accounts, resolving reports, reading all reports) are strictly gated by `isAdmin()` (explicit `/admins/{uid}` document or verified bootstrap email `manishkumaryt585@gmail.com` with `email_verified == true`). Normal users cannot self-assign `isBlocked: false` once blocked or add shadow fields.
5. **Terminal Status & Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Listing Create**: `{ sellerId: "other_uid", ... }` by authenticated attacker -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile**: `{ uid: attacker, displayName: "A", city: "Delhi", isAdmin: true, ... }` -> `PERMISSION_DENIED` (`hasOnly` check).
3. **Email Spoofing Admin Bypass**: Token `{ email: "manishkumaryt585@gmail.com", email_verified: false }` trying to delete another user's listing -> `PERMISSION_DENIED`.
4. **PII Leak Attempt**: Authenticated non-owner reading `/users/victim/private/info` -> `PERMISSION_DENIED`.
5. **Chat Eavesdropping (Get & List)**: Third-party user attempting `get` on `/chats/{chatId}` or `list` on `/chats` without participant filter -> `PERMISSION_DENIED`.
6. **Message Injection into Foreign Chat**: Third-party user writing to `/chats/{chatId}/messages/{msgId}` -> `PERMISSION_DENIED` (Master Gate `get()`).
7. **ID Poisoning**: Document ID > 128 chars or containing `../` or `$` -> `PERMISSION_DENIED` (`isValidId()`).
8. **Blocked Account Listing Create**: Blocked user (`users/{uid}.isBlocked == true`) attempting to post a listing -> `PERMISSION_DENIED`.
9. **Price / Schema Poisoning**: Listing with `price: -500` or `title` > 120 chars or `images.size() > 5` -> `PERMISSION_DENIED`.
10. **Self-Unblock Attempt**: Blocked user updating `/users/{uid}` with `affectedKeys` including `isBlocked` -> `PERMISSION_DENIED`.
11. **Report Tampering**: Non-admin user updating `/reports/{reportId}` status to `dismissed` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: Listing created with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
