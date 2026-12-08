# HisabSathi Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner Isolation**: Every `StoreProfile`, `Customer`, `Transaction`, and `RecordedProduct` document under `/users/{userId}` can only be read, listed, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `ownerId == request.auth.uid`.
2. **Master Gate (Relational Sync)**: No `Customer`, `Transaction`, or `RecordedProduct` subcollection document can exist without a corresponding parent `/users/{userId}` `StoreProfile` document existing (or being created atomically in the same batch via `existsAfter`).
3. **Immutable Audit Trail**: `Transaction` ledger entries cannot be mutated after creation (`allow update: if false`), and `ownerId` and `createdAt` are immutable across all updatable entities.
4. **Temporal & Boundary Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`. All strings are strictly bounded with `.size()` limits and numeric amounts are non-negative (`>= 0`, or `> 0` for transaction amounts).
5. **PII Protection**: Customer phone numbers and credit ledgers live strictly inside `/users/{userId}/customers/{customerId}`, never in any publicly readable or cross-user listable collection.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: `uid = null` attempting `get` or `create` on `/users/u1/customers/c1` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: `uid = "u1", email_verified = false` attempting `create` on `/users/u1` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Read/List**: `uid = "u2", email_verified = true` attempting `get` or `list` on `/users/u1/customers` -> `PERMISSION_DENIED`.
4. **OwnerId Spoofing on Create**: `uid = "u1"` creating `/users/u1/customers/c1` with `ownerId: "u2"` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection**: `uid = "u1"` creating `/users/u1` with extra field `isAdmin: true` -> `PERMISSION_DENIED` (`hasOnly` rejects).
6. **ID Poisoning**: `uid = "u1"` creating `/users/u1/customers/bad$id` or >128 char ID -> `PERMISSION_DENIED` (`isValidId` rejects).
7. **Client Timestamp Forgery**: `uid = "u1"` creating `/users/u1/transactions/t1` with backdated `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: `uid = "u1"` updating `/users/u1/customers/c1` attempting to alter `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Transaction Ledger Tampering**: `uid = "u1"` attempting `update` on `/users/u1/transactions/t1` to change `amount` -> `PERMISSION_DENIED`.
10. **Negative Financial Amount**: `uid = "u1"` creating `/users/u1/customers/c1` with `creditDue: -500` -> `PERMISSION_DENIED`.
11. **1MB String Resource Exhaustion**: `uid = "u1"` creating `/users/u1/customers/c1` with `name` of 500 chars -> `PERMISSION_DENIED`.
12. **Orphaned Subcollection Write**: `uid = "u1"` creating `/users/u1/customers/c1` when `/users/u1` does not exist and is not in batch -> `PERMISSION_DENIED`.
