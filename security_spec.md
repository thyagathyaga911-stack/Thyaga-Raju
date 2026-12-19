# CampusVault Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & Email Verification**: All write operations require `request.auth != null && request.auth.token.email_verified == true`.
2. **No Self-Assigned Privilege Escalation**: A registering user may only create `/users/{uid}` with `role == 'student'` (unless their verified email matches the bootstrapped administrator email). Users may never change their own `role` during updates.
3. **Quarantine & Non-Publication Guarantee**: Documents with `verificationStatus == 'rejected'` or `'needs_review'` cannot be created with `isPublished == true`. Only Admins can publish non-verified documents or override AI verification logs.
4. **PII Isolation**: `/users/{userId}` (containing `email` and `rollOrEmployeeId`) is readable only by the owner (`request.auth.uid == userId`) or an Admin.
5. **Owner-Scoped Interactions**: Bookmarks and Feedback are strictly scoped to `userId == request.auth.uid`.
6. **Temporal & Relational Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, `createdAt` and `uploaderId`/`uid` are immutable on update.
7. **Atomic Counter Protection**: Published material/questionPaper download counter increments are restricted to `affectedKeys().hasOnly(['downloadCount', 'updatedAt'])` with `downloadCount == existing().downloadCount + 1`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Promotion on Registration**: `POST /users/{uid}` with `role: "admin"` by a standard user -> `PERMISSION_DENIED`.
2. **Role Mutation on Profile Update**: `PATCH /users/{uid}` modifying `role: "teacher"` by the profile owner -> `PERMISSION_DENIED`.
3. **PII Scraping**: `GET /users` or `GET /users/{otherUid}` by a student -> `PERMISSION_DENIED`.
4. **Publishing Rejected Material**: `POST /materials/{id}` with `verificationStatus: "rejected", isPublished: true` -> `PERMISSION_DENIED`.
5. **Unpublished Material Scraping**: `GET /materials/{unpublishedId}` by a student who is not the uploader -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: `POST /materials/{id}` including an extra ghost field `isOfficialExamLeak: true` -> `PERMISSION_DENIED`.
7. **Email Spoofing**: Write attempt where `request.auth.token.email == 'thyagathyaga911@gmail.com'` but `email_verified == false` -> `PERMISSION_DENIED`.
8. **Teacher Impersonation on Question Papers**: `POST /questionPapers/{id}` by a user with `role: "student"` -> `PERMISSION_DENIED`.
9. **Verification Log Tampering**: `PATCH /verificationLogs/{id}` by a student/teacher attempting to set `finalStatus: "admin_approved"` -> `PERMISSION_DENIED`.
10. **Download Count Manipulation**: `PATCH /materials/{id}` setting `downloadCount: 99999` or mutating `title` under a download action -> `PERMISSION_DENIED`.
11. **Oversized ID Poisoning**: `POST /materials/{150-char-id}` or ID containing `/` or `$` -> `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: `POST /announcements/{id}` with a backdated `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
