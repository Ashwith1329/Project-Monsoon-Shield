# Narmada River Conservation & Environmental Intelligence — Security Spec

## 1. Data Invariants
1. **Identity Integrity**: Every user-authored record (`UserProfile.uid`, `UserPrivateInfo.uid`, `PollutionReport.reporterUid`, `ReportVote.voterUid`, `WaterQualitySample.recordedByUid`, `AssistantLog.uid`) MUST equal `request.auth.uid`.
2. **No Self-Assigned Roles**: On `users/{userId}` creation, `role` MUST be `'citizen'`. Only an existing admin (`admins/{uid}` or verified bootstrapped admin email) can modify roles or admin-only collections (`monitoringStations`, `hotspots`).
3. **PII Isolation**: User email addresses are stored exclusively under `users/{userId}/private/{docId}` and NEVER inside `pollutionReports`, `waterQualitySamples`, or public `users/{userId}` docs. Only `isOwner(userId)` or `isAdmin()` may read `users/{userId}` or `users/{userId}/private/{docId}`.
4. **Master Gate & Atomicity**: A vote under `pollutionReports/{reportId}/votes/{voterId}` requires `voterId == request.auth.uid`, an existing parent `pollutionReports/{reportId}`, and atomic increment of `upvotes` on the parent report (`getAfter` / `existsAfter`).
5. **Global Consistency Invariant**: Every `waterQualitySamples/{sampleId}` creation MUST reference a valid existing `monitoringStations/{stationId}`.
6. **Temporal Integrity & Immutability**: `createdAt` and `updatedAt` MUST match `request.time`; `createdAt`, `reporterUid`, `uid`, and `stationId` are immutable after creation.
7. **Terminal State Locking**: Once a `PollutionReport` reaches `status == 'Resolved'`, non-admin users cannot edit it.
8. **Strict Key & Size Enforcement**: Every `create` checks `hasAll` and `hasOnly` (no shadow fields); every string enforces bounded `.size()` and every ID enforces `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Report**: `{ ..., "isOfficial": true }` -> **DENIED** by `hasOnly`.
2. **Identity Spoofing on Report**: `{ "reporterUid": "other-user-uid", ... }` -> **DENIED** by `reporterUid == request.auth.uid`.
3. **Self-Admin Escalation on User Profile**: `{ "uid": "me", "role": "officer", ... }` -> **DENIED** by `role == 'citizen'`.
4. **Unverified Email Write**: Signed-in token with `email_verified: false` creating a `pollutionReport` -> **DENIED** by `isVerifiedUser()`.
5. **ID Poisoning**: Path `pollutionReports/` + 250-char junk ID `$$$...` -> **DENIED** by `isValidId()`.
6. **Backdated Timestamp Spoofing**: `{ ..., "createdAt": "2020-01-01T00:00:00Z" }` -> **DENIED** by `createdAt == request.time`.
7. **Non-Admin Modifying Station Telemetry**: Citizen calling `update` on `monitoringStations/st-gwarighat` -> **DENIED** by `isAdmin()`.
8. **Orphan Water Quality Sample**: `{ "stationId": "non-existent-station", ... }` -> **DENIED** by `exists(...monitoringStations/$(incoming().stationId))`.
9. **Non-Atomic Vote Without Increment**: Creating `votes/{uid}` without updating `pollutionReports/{reportId}.upvotes` -> **DENIED** by `getAfter` atomicity check.
10. **Cross-User PII Read**: Citizen A reading `users/citizen-b/private/contact` -> **DENIED** by `isOwner(userId) || isAdmin()`.
11. **Terminal State Tampering**: Reporter modifying `description` after report `status == 'Resolved'` -> **DENIED** by terminal lock.
12. **Type / Size Overflow Poisoning**: `description` of 5,000 chars or numeric `ph` as string `"7.4"` -> **DENIED** by `isValidPollutionReport()`.
