/**
 * Security Rule Verification Matrix for HisabSathi Firestore Rules.
 * Validates the 12 adversarial "Dirty Dozen" payloads against the Eight Pillars.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated customer read',
    operation: 'get',
    path: '/users/user_1/customers/cust_ram',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) requires request.auth != null',
  },
  {
    id: 2,
    name: 'Unverified email write',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email_verified: false },
    payload: { ownerId: 'user_1', shopName: 'Sita Kirana', ownerName: 'Sita', language: 'en', b2bConsent: true, seeded: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() enforces request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Cross-tenant customer list scraping',
    operation: 'list',
    path: '/users/user_1/customers',
    auth: { uid: 'user_2', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list enforces isOwner(userId) && resource.data.ownerId == request.auth.uid',
  },
  {
    id: 4,
    name: 'OwnerId spoofing on customer create',
    operation: 'create',
    path: '/users/user_1/customers/cust_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_2', name: 'Ram', phone: '9841000000', creditDue: 1500, status: 'due', lastActivityLabel: 'Today' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidCustomer checks data.ownerId == request.auth.uid',
  },
  {
    id: 5,
    name: 'Shadow field injection on StoreProfile',
    operation: 'create',
    path: '/users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_1', shopName: 'Sita Kirana', ownerName: 'Sita', language: 'en', b2bConsent: true, seeded: true, isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidStoreProfile enforces keys().hasOnly([...])',
  },
  {
    id: 6,
    name: 'Invalid document ID poisoning',
    operation: 'create',
    path: '/users/user_1/customers/bad$id',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_1', name: 'Ram', phone: '9841000000', creditDue: 0, status: 'paid', lastActivityLabel: 'Today' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(customerId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars',
  },
  {
    id: 7,
    name: 'Client timestamp forgery on Transaction',
    operation: 'create',
    path: '/users/user_1/transactions/tx_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_1', customerId: 'cust_1', customerName: 'Ram', type: 'credit_sale', amount: 1500, receivedAmount: 0, itemsSummary: 'Goods', source: 'voice', timeLabel: 'Today', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidTransactionCreate requires incoming().createdAt == request.time',
  },
  {
    id: 8,
    name: 'Immutable ownerId mutation on Customer update',
    operation: 'update',
    path: '/users/user_1/customers/cust_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_2', creditDue: 0, status: 'paid' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'affectedKeys().hasOnly(...) and incoming().ownerId == existing().ownerId',
  },
  {
    id: 9,
    name: 'Immutable Transaction ledger modification',
    operation: 'update',
    path: '/users/user_1/transactions/tx_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { amount: 10 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update: if false on transactions',
  },
  {
    id: 10,
    name: 'Negative creditDue financial amount',
    operation: 'create',
    path: '/users/user_1/customers/cust_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_1', name: 'Ram', phone: '9841000000', creditDue: -500, status: 'due', lastActivityLabel: 'Today' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidCustomer requires data.creditDue >= 0',
  },
  {
    id: 11,
    name: 'Oversized string payload exhaustion',
    operation: 'create',
    path: '/users/user_1/customers/cust_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_1', name: 'A'.repeat(500), phone: '9841000000', creditDue: 0, status: 'paid', lastActivityLabel: 'Today' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidCustomer requires data.name.size() <= 80',
  },
  {
    id: 12,
    name: 'Orphaned subcollection customer write without StoreProfile',
    operation: 'create',
    path: '/users/user_1/customers/cust_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { ownerId: 'user_1', name: 'Ram', phone: '9841000000', creditDue: 100, status: 'due', lastActivityLabel: 'Today' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'hasStoreParent(userId) checks exists() or existsAfter() on /users/$(userId)',
  },
];
