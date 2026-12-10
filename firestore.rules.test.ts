/**
 * Security Rules Adversarial Test Specification ("Dirty Dozen")
 * Run with Firebase Emulator Suite (`@firebase/rules-unit-testing`) when testing locally.
 */
export const dirtyDozenPayloads = [
  {
    name: '1. Identity Spoofing on Listing Create',
    collection: 'listings/fake_listing_1',
    actorUid: 'attacker_uid',
    payload: { sellerId: 'victim_uid', title: 'Stolen iPhone', price: 15000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Shadow Field Injection on User Profile',
    collection: 'users/attacker_uid',
    actorUid: 'attacker_uid',
    payload: { uid: 'attacker_uid', displayName: 'Attacker', city: 'Delhi', isAdmin: true, isBlocked: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Email Spoofing Admin Bypass (email_verified: false)',
    collection: 'listings/target_listing',
    actorToken: { email: 'manishkumaryt585@gmail.com', email_verified: false },
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. PII Leak Attempt on Private Info',
    collection: 'users/victim_uid/private/info',
    actorUid: 'attacker_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Chat Eavesdropping by Non-Participant',
    collection: 'chats/listing1_buyer1',
    actorUid: 'third_party_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Message Injection into Foreign Chat',
    collection: 'chats/listing1_buyer1/messages/msg_hack',
    actorUid: 'third_party_uid',
    payload: { chatId: 'listing1_buyer1', senderId: 'third_party_uid', text: 'Phishing link' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. ID Poisoning with Path Traversal / Oversized ID',
    collection: 'listings/..$invalid_id_poisoning',
    actorUid: 'attacker_uid',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Blocked Account Listing Create',
    collection: 'listings/blocked_user_ad',
    actorUid: 'blocked_uid',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Negative Price / Oversized Image Array Poisoning',
    collection: 'listings/bad_schema',
    actorUid: 'valid_uid',
    payload: { price: -500, images: ['a', 'b', 'c', 'd', 'e', 'f'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Self-Unblock Attempt by Blocked User',
    collection: 'users/blocked_uid',
    actorUid: 'blocked_uid',
    payload: { isBlocked: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Non-Admin Report Dismissal Tampering',
    collection: 'reports/report_1',
    actorUid: 'reported_seller_uid',
    payload: { status: 'dismissed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Client Timestamp Forgery on Listing Create',
    collection: 'listings/backdated_ad',
    actorUid: 'valid_uid',
    payload: { createdAt: new Date('2020-01-01T00:00:00Z') },
    expected: 'PERMISSION_DENIED',
  },
];
