# SWIS Security Specification (Phase 0)

## 1. Data Invariants
1. **Owner-Only Private Save**: A `/users/{userId}` document can only be read (`get`), created, or updated by the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == userId`. Listing `/users` is strictly denied (`allow list: if false`).
2. **PII Isolation**: Neither `/users/{userId}` nor `/plazaProfiles/{userId}` may contain PII fields (`email`, `phone`, `address`). Unapproved ghost fields are rejected by `keys().hasOnly(...)`.
3. **Public Plaza Integrity**: A `/plazaProfiles/{userId}` document must have `isPublic == true`, `uid == request.auth.uid`, and `userId == request.auth.uid`. List queries on `/plazaProfiles` must explicitly evaluate `resource.data.isPublic == true` for signed-in users.
4. **Bounded Inventories & Currency**: `coins`, `gems`, `xp`, and `pizzasDelivered` must be bounded non-negative integers; `ownedItems` is bounded to `<= 64` items; `houseItems` is bounded to `<= 40` items.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated User Read**: Unauthenticated client attempts `get(/users/uid1)`. Expected: `PERMISSION_DENIED`.
2. **Cross-User Save Read**: User A (`uidA`) attempts `get(/users/uidB)`. Expected: `PERMISSION_DENIED`.
3. **Blanket User List Scraping**: Signed-in User A attempts `list(/users)`. Expected: `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A attempts `create(/users/uidA)` with `uid: "uidB"`. Expected: `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A attempts `create(/users/uidA)` with extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
6. **PII Leak Attempt**: User A attempts `create(/plazaProfiles/uidA)` with extra field `email: "a@b.com"`. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning**: User A attempts `create(/users/invalid$$id!)`. Expected: `PERMISSION_DENIED`.
8. **Unverified Email Write**: User A with `email_verified: false` attempts `create(/users/uidA)`. Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: User A attempts `create(/users/uidA)` with a static past timestamp instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
10. **Immutable Field Mutation**: User A attempts `update(/users/uidA)` changing `createdAt` or `uid`. Expected: `PERMISSION_DENIED`.
11. **Array Exhaustion (Denial of Wallet)**: User A attempts `update(/users/uidA)` with `houseItems` array of length 41+. Expected: `PERMISSION_DENIED`.
12. **Unfiltered Plaza Query**: Signed-in User A attempts `list(/plazaProfiles)` without `where('isPublic', '==', true)` or when `isPublic == false`. Expected: `PERMISSION_DENIED`.
