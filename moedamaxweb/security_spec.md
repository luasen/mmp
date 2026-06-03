# Security Specification for Moeda Max Play

This document specifies the security requirements, data invariants, and access control validation rules for the Firestore database.

## 1. Data Invariants

1. **User Profiles (`users/{userId}`)**:
   - A user profile has single-owner write permission: only the authenticated user matching `{userId}` can mutate it.
   - Nobody can modify another user's balance, XP, or block status via the client SDK.
   - Non-authenticated read access is forbidden.
   - Profile documents must prevent self-promoted verification or status manipulation (e.g. users cannot toggle `status` to bypass administrative blocks, nor can they spoof `id`).

2. **Transactions (`transactions/{transactionId}`)**:
   - Every transaction must have an authenticated owner corresponding to `userId`.
   - A normal user can only create or list transactions associated with their own `userId`. Any write attempting to forge the `userId` or amount parameters must be rejected.
   - Normal users are prohibited from modifying existing transactions (`update` and `delete` are blocked for user tier).
   - Only administrative/auditor lookups can update transaction status fields (`status` transition to `completed` or `rejected`).

3. **Quests (`quests/{questId}`)**:
   - Configured centrally. Only admins can create, modify or delete quests.
   - Everyone can read/list quests.

4. **Ranking List (`ranking/{rankId}`)**:
   - Scores/Ranking documents are readable by anyone.
   - Writing to rank items is limited to the system or owner matching the ranking ID, with restrictions on the rate/amount of coin increments to prevent leaderboard tampering.

5. **App Configuration (`config/{configId}`)**:
   - App config parameters are read-only to all authenticated users.
   - Alterations are strictly reserved for verified global administrators.

---

## 2. The "Dirty Dozen" Playloads

These 12 malicious payload simulations test the boundaries of our security rules relative to Identity, Integrity, and State. Every payload here must trigger a `PERMISSION_DENIED` error.

### Malicious User Mutators
1. **User Spoofing Write**: User `att_099` attempts to create/overwrite a user document at `users/victim_155` with their own email.
2. **Self-Balance Boost**: User `u_att_12` attempts to update their own `coinsApproved` from `200` to `9999999` to bypass game-earning limits.
3. **Account Unblock Bypass**: Blocked user `u_blocked_01` attempts to modify their `status` field from `'blocked'` to `'active'` in `users/u_blocked_01`.
4. **Invalid Email/Verified Spoofing**: An unverified email user attempts to register in `/users/{userId}` without verifying their identity.

### Malicious Transaction Injectors
5. **Alien Transaction Post**: User `u_att_12` tries to create a transaction document inside `/transactions/tx_fake_00` claiming to reward `coins` to `u_victim_99`.
6. **Fake High Reward**: User `u_att_12` writes a transaction with type `earn_ad` but setting amount as `10000` coins instead of the standard `10` coins per ad.
7. **Instant Admin Withdrawal Approval**: User `u_att_12` attempts to write/edit a transaction at `/transactions/tx_with_987` to change the `status` from `'pending'` to `'completed'` on their own cash-out card.
8. **Erase Cash History**: User `u_att_12` attempts to delete a `'pending'` or `'completed'` cash-out log from `/transactions/tx_with_987` to remove audit trails.

### Malicious Quests & Configuration Modifiers
9. **Admin Quest Forgery**: Non-admin user tries to create a custom high-value quest at `/quests/quest_forged_01` rewarding `50000` coins with target of `1`.
10. **Min Cashout Hack**: User `u_att_12` updates `/config/app_reward_limits` lowering `minWithdrawCoins` from `5000` to `1` coin.

### Leaderboard Tampering & Data Leakage
11. **Spoofed Rank Item**: Malicious attacker tries to create a rank entry inside `/ranking/rank_compromised` with fake names and 100K coins to hijack top displays.
12. **Foreign User List Queries**: User `u_att_12` attempts to query or read all user accounts containing private details (emails/phone numbers) without direct relational filters.

---

## 3. The Rules Test Framework Outline

The rules are compiled and tested dynamically against ESLint configurations and standard security assertions to enforce these invariants strictly.
