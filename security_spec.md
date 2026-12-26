# Security Specification — Almasrya Cloud System

## Data Invariants
1. Admin privilege is anchored strictly on verified Google Auth email `elmasria700@gmail.com` (`request.auth.token.email_verified == true`) or an admin-approved `users/{uid}` document with `role == 'مدير عام'`, `approved == true`, and `active == true`.
2. Users cannot self-assign roles, set `approved: true`, set `active: true`, or edit another user's profile or UID.
3. Registration requests (`registrationRequests/{uid}`) may only be created by the authenticated verified user matching `{uid}` with `status == 'pending'`.
4. PII (`email`, `phone` in `users/{uid}`) is strictly isolated to the owner or Admin. Staff pickers read from the non-PII `staffDirectory/{uid}` collection.
5. All business collections (`orders`, `customers`, `couriers`, `inventory`, `products`, `expenses`, `treasuryTransactions`, `creditLedger`, `attendance`, `trash`, `alerts`) require verified active staff membership (`isActiveStaff()`) or `isAdmin()`.
6. Only `isAdmin()` may modify `publicConfig/login`, `settings/global`, `order.alertConfig`, approve/reject `registrationRequests`, edit `users/{uid}` roles, or permanently delete from `trash`.
7. Document IDs must pass `isValidId()` regex (`^[a-zA-Z0-9_\-]+$`, `size <= 128`).
8. All string fields checked in rules enforce `.size()` upper bounds, and array fields enforce bounded `.size()`.

## Dirty Dozen Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/orders/o-110` -> DENIED.
2. Unauthenticated write on `/publicConfig/login` -> DENIED.
3. Spoofed admin email with `email_verified: false` reading `/users/otherUid` -> DENIED.
4. Regular user creating `/users/{ownUid}` with `role: 'مدير عام', approved: true` -> DENIED.
5. Regular user updating `/users/{ownUid}` with `role: 'مدير عام'` -> DENIED.
6. Non-admin reading another user's PII doc `/users/otherUid` -> DENIED.
7. Pending (unapproved) user reading `/orders/o-110` -> DENIED.
8. Registration request created for someone else's UID `/registrationRequests/victimUid` -> DENIED.
9. Registration request created with `status: 'approved'` -> DENIED.
10. Non-admin updating `/settings/global` -> DENIED.
11. Non-admin modifying `alertConfig` on `/orders/o-110` -> DENIED.
12. Creating `/orders/invalid$id!with*badchars` with oversized payload -> DENIED.
