/**
 * Phase 0 Payload-First Security Test Suite for SWIS Firestore Rules.
 * Verifies the "Dirty Dozen" attack payloads against the Eight Pillars.
 * Run with @firebase/rules-unit-testing when a local Firestore emulator is available.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: 'users' | 'plazaProfiles';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  docId?: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated User Read',
    collection: 'users',
    operation: 'get',
    auth: null,
    docId: 'user_123',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User Save Read',
    collection: 'users',
    operation: 'get',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_B',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Blanket User List Scraping',
    collection: 'users',
    operation: 'list',
    auth: { uid: 'user_A', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Create',
    collection: 'users',
    operation: 'create',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_A',
    payload: { uid: 'user_B', nickname: 'Spoofer', coins: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow / Ghost Field Injection',
    collection: 'users',
    operation: 'create',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_A',
    payload: { uid: 'user_A', nickname: 'Player', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'PII Leak Attempt in Public Plaza',
    collection: 'plazaProfiles',
    operation: 'create',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_A',
    payload: { uid: 'user_A', nickname: 'Player', email: 'leak@example.com', isPublic: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning',
    collection: 'users',
    operation: 'create',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'invalid$$id!',
    payload: { uid: 'user_A', nickname: 'Player' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Unverified Email Write',
    collection: 'users',
    operation: 'create',
    auth: { uid: 'user_A', email_verified: false },
    docId: 'user_A',
    payload: { uid: 'user_A', nickname: 'Unverified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    collection: 'users',
    operation: 'create',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_A',
    payload: { uid: 'user_A', nickname: 'Player', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable Field Mutation',
    collection: 'users',
    operation: 'update',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_A',
    payload: { uid: 'user_B' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Array Exhaustion (Denial of Wallet)',
    collection: 'users',
    operation: 'update',
    auth: { uid: 'user_A', email_verified: true },
    docId: 'user_A',
    payload: { houseItems: Array.from({ length: 45 }, (_, i) => ({ id: `item_${i}` })) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unfiltered Plaza Query',
    collection: 'plazaProfiles',
    operation: 'list',
    auth: { uid: 'user_A', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
