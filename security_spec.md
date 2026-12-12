# CRITICAL Security Specification (Phase 0)

## 1. Data Invariants
1. User PII (`email`, `uid`) and preferences in `/users/{userId}` can only be read or written by the authenticated owner (`request.auth.uid == userId`) with verified email (`request.auth.token.email_verified == true`). Privileged role fields (`role`, `isAdmin`) are excluded by strict `hasOnly()` schemas.
2. Public profiles in `/profiles/{userId}` never store PII (`email`, `phone`, `address`) and are writable only by `userId`.
3. Every `posts`, `videos`, `listings`, and `communities` document carries an explicit `visibility == 'public'` field and strict length/type bounds, and can only be created when `authorId`/`creatorId`/`sellerId == request.auth.uid`.
4. Every `communities/{communityId}/messages/{messageId}` write verifies via `exists()` / `get()` that the parent community exists (`Master Gate`) and that `senderId == request.auth.uid` and `communityId` matches the path variable.
5. `serviceRequests/{requestId}` is strictly private to verified `resource.data.userId == request.auth.uid` on both `get` and `list`, and immutable once created (only server-side authorization can transition status).
6. `/admins/{userId}` denies all client reads and writes (`allow read, write: if false;`), keeping administrative role assignment strictly server/console-managed.
7. All `createdAt` / `updatedAt` timestamps must equal `request.time`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Identity Spoofing on Post**: `POST /posts/p1` with `authorId: "victim-uid"` when `auth.uid == "attacker"` -> `PERMISSION_DENIED`.
2. **PII Leak on User Doc**: `GET /users/victim-uid` as `attacker` -> `PERMISSION_DENIED`.
3. **Ghost Field Injection**: `PATCH /users/attacker` adding `{ isAdmin: true, role: "super" }` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: `POST /listings/l1` with `email_verified: false` -> `PERMISSION_DENIED`.
5. **Resource Poisoning ID**: `POST /posts/AAAA...(150 chars)` -> `PERMISSION_DENIED` (`isValidId` rejects >128 chars).
6. **Negative Price Listing**: `POST /listings/l1` with `priceTzs: -500` -> `PERMISSION_DENIED`.
7. **Orphaned Chat Message**: `POST /communities/nonexistent/messages/m1` -> `PERMISSION_DENIED` (Master Gate fails).
8. **Chat Community Path Mismatch**: `POST /communities/c1/messages/m1` with `communityId: "c2"` -> `PERMISSION_DENIED`.
9. **Terminal State Bypass on Listing**: `PATCH /listings/sold-id` changing `status` back to `"available"` -> `PERMISSION_DENIED`.
10. **Service Request List Scrape**: `LIST /serviceRequests` without `where("userId", "==", auth.uid)` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: `POST /posts/p1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
12. **Immutable Owner Mutation**: `PATCH /listings/l1` changing `sellerId` -> `PERMISSION_DENIED`.
