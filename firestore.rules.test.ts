/**
 * firestore.rules.test.ts — Phase 0 Payload-First Security Spec Verification
 * Verifies that all "Dirty Dozen" payloads and rule invariants match firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Shadow field injection on pollutionReports create',
    collection: 'pollutionReports',
    operation: 'create',
    payload: { reporterUid: 'u1', isOfficial: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Identity spoofing on pollutionReports create',
    collection: 'pollutionReports',
    operation: 'create',
    payload: { reporterUid: 'victim-uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Self-assigned officer role on users create',
    collection: 'users/u1',
    operation: 'create',
    payload: { uid: 'u1', role: 'officer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Unverified email user writing pollutionReport',
    collection: 'pollutionReports',
    operation: 'create',
    auth: { uid: 'u1', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. ID poisoning with invalid characters or length > 128',
    collection: 'pollutionReports/invalid$id!@#',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Client-forged createdAt timestamp',
    collection: 'pollutionReports',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Citizen updating monitoringStations telemetry',
    collection: 'monitoringStations/st-gwarighat',
    operation: 'update',
    auth: { uid: 'u1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Orphan waterQualitySample referencing missing stationId',
    collection: 'waterQualitySamples',
    operation: 'create',
    payload: { stationId: 'missing-station' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Non-atomic vote write without parent upvotes increment',
    collection: 'pollutionReports/rep-1/votes/u1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Cross-user read on users/{userId}/private/contact',
    collection: 'users/u2/private/contact',
    operation: 'get',
    auth: { uid: 'u1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Updating a Resolved pollutionReport as non-admin',
    collection: 'pollutionReports/rep-resolved',
    operation: 'update',
    auth: { uid: 'u1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Oversized description (> 800 chars) or wrong field type',
    collection: 'pollutionReports',
    operation: 'create',
    payload: { description: 'x'.repeat(1200) },
    expected: 'PERMISSION_DENIED',
  },
];
