# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Identity Integrity**: A document in `/users/{userId}` or `/leaderboard/{userId}` can only be created or updated by `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. **PII Isolation**: `/users/{userId}` and `/access_logs/{logId}` contain `email` and device metadata. Only the document owner (`uid == request.auth.uid`) or verified admin (`rikaziaa906@gmail.com` or `/admins/{uid}`) may read/list them. Non-admin students see only public-safe `/leaderboard/{userId}` entries (no email, no device info).
3. **Immutability & Temporal Integrity**: `uid`, `email`, and `createdAt` in `/users/{userId}` cannot be modified after creation. `createdAt`, `updatedAt`, `lastLoginAt`, and `accessedAt` must match `request.time`.
4. **Access Log Append-Only**: `/access_logs/{logId}` records cannot be modified or deleted by students (only created with `accessedAt == request.time`).
5. **Path & Value Boundaries**: All IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and all strings enforce explicit `.size()` bounds.
6. **Direct-Link Student Access Logs**: `/guest_access_logs/{logId}` allows schema-validated immutable `create` without email/PII so students entering via published link are recorded; `/guest_puzzle_attempts/{recordId}` allows schema-validated `create` and monotonic non-decreasing `update` (`questionsAnswered >= existing`, `earnedPoints >= existing`) on the same `attemptClientId`/`sessionToken`; `get` and `list` are strictly restricted to verified admins (`rikaziaa906@gmail.com` or `/admins/{uid}`).
7. **Same-Name Student Score Summaries**: `/student_score_summaries/{studentKey}` stores zero-PII score/session summaries keyed by deterministic `studentKey` so returning students with the same name can `get` their saved sessions while `list` and `delete` remain restricted to verified admins and updates enforce monotonic non-decreasing scores/sessions.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read on `/users/{uid}`**: `auth: null` -> `get(/users/u1)` -> DENIED.
2. **Unverified Email Spoofing on Admin Check**: `auth: { uid: "attacker", token: { email: "rikaziaa906@gmail.com", email_verified: false } }` -> `list(/access_logs)` -> DENIED.
3. **Cross-User PII Read**: Student A (`uid: "s1"`) attempts `get(/users/s2)` -> DENIED.
4. **Cross-User List Scraping on `/users`**: Student A (`uid: "s1"`) attempts `list(/users)` -> DENIED.
5. **UID Spoofing on Create**: Student A (`uid: "s1"`) writes `/access_logs/log1` with `{ uid: "s2", ... }` -> DENIED.
6. **Shadow Field Injection on Create**: Student A writes `/users/s1` with extra `{ isAdmin: true }` -> DENIED (`hasOnly` check).
7. **Shadow Field Injection on Update**: Student A updates `/users/s1` adding `{ role: "admin" }` -> DENIED (`affectedKeys().hasOnly()` check).
8. **Immutable Field Mutation**: Student A updates `/users/s1` changing `createdAt` or `uid` -> DENIED.
9. **Client-Forged Timestamp**: Student A writes `/access_logs/log1` with `accessedAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED.
10. **Oversized String / Resource Poisoning**: Student A writes `/leaderboard/s1` with `displayName` of 500 characters (`> 100`) -> DENIED.
11. **Malformed Document ID Injection**: Student A writes `/access_logs/bad$id!@#` -> DENIED (`isValidId` regex guard).
12. **Privilege Escalation on `/admins` & Unauthorized Guest Log Read**: Student A attempts to create `/admins/s1` or `list(/guest_access_logs)` -> DENIED.
