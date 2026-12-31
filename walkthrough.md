# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 5

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unlimited Admin Self-Registration | `firestore.rules`, `src/services/menueService.ts`, `src/components/AuthModal.tsx` | 296–329 | Any visitor could register a new account with `role: 'admin'` even after the restaurant owner already set up the first administrator. | High | Fixed | Added a one-time, immutable `/settings/admin_claim` lock written atomically with the first administrator account; all subsequent public registrations are restricted to `cliente` at both the database rules and UI layers. |
| Unvalidated Image URL Scheme in Database Rules | `firestore.rules`, `src/data/seedData.ts` | 34–42, 185 | Menu item image URLs were only length-checked in `firestore.rules` and allowed plain `http:` in client sanitization, risking unsafe URL schemes on direct database writes. | Medium | Fixed | Added `isValidImageUrl()` regex validation directly in `firestore.rules` and tightened `sanitizeImageUrl()` to allow only local studio gallery paths (`/src/assets/images/...`) or `https://` URLs. |
| Order Total Consistency & Line-Item Bounds | `firestore.rules` | 234–248 | Direct database writes to `orders` checked `subtotal`, `serviceFee`, and `total` independently without confirming that `total` matched `subtotal + serviceFee` or validating item IDs and unit prices. | Medium | Fixed | Added arithmetic consistency checks (`total` within ±0.05 of `subtotal + serviceFee` and `>= subtotal`) plus validation of `items[0].itemId` and `items[0].unitPrice` inside `isValidOrder()`. |
| Missing Terminal-State Locks & Category Integrity on Updates | `firestore.rules` | 380, 428, 456 | Cancelled orders and archived waiter calls could still be mutated by updates, and menu item updates did not verify the target category still existed. | Medium | Fixed | Locked terminal states (`existing().status != 'cancelado'` on orders; `existing().status != 'arquivado'` on waiter calls) and required `exists(/menu_categories/$(categoryId))` on menu item updates. |
| Fast Single-Pass PIN Hashing | `src/data/seedData.ts` | 224–257 | 4-digit PINs were hashed with a single SHA-256 pass, making offline guessing faster than key-stretching algorithms. | Medium | Fixed | Upgraded new account hashing to PBKDF2-HMAC-SHA256 with 100,000 iterations and per-account random 128-bit salts, while keeping backward-compatible verification for existing accounts. |
| Client-Only Custom PIN Session Model | `firestore.rules`, `src/services/menueService.ts` | 28–32 | Because login intentionally uses only First Name + Last Name + 4-digit PIN without Firebase Auth tokens or a backend server, database rules check `updatedByAccountId` against the `accounts` collection rather than a server-signed auth token. | Medium | Needs Follow-Up | Documented the trade-off; before broad public rollout with untrusted clients, consider adding a backend proxy or Firebase Auth custom token exchange for admin mutations. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Account Enumeration | `firestore.rules` | `allow list: if false;` on `/accounts` prevents scraping or listing registered user accounts. |
| Unauthorized Deletions | `firestore.rules` | `allow delete: if false;` is enforced across every collection; removals use admin-verified archival updates. |
| Safe Rendering | `src/App.tsx`, `src/components/*` | All user-supplied text (names, order notes, dish descriptions) uses standard React text bindings with zero raw HTML injection. |
| Bounded Queries | `firestore.rules`, `src/App.tsx` | Every public `allow list` rule enforces `request.query.limit <= N`, preventing unbounded collection scrapes. |
| Dependency Security | `package.json`, `bun.lock` | Read-only `bun audit` verified 464 installed packages with 0 known vulnerabilities. |

## PoC Verification

### 1. Unauthorized Ongoing Admin Self-Registration

#### Summary
| Field | Value |
|---|---|
| Issue Type | Privilege Escalation via Open Self-Registration |
| Impact | High |
| Affected File | `firestore.rules:296-329`, `src/services/menueService.ts:62-97` |
| Test Scenario | After the restaurant owner claims `/settings/admin_claim`, a second visitor attempts to create `/accounts/atacante_teste` with `{ role: "admin", ... }`. |

#### How It Was Fixed
Introduced an immutable `/settings/admin_claim` document created atomically alongside the first administrator account. Firestore rules deny any subsequent `/accounts/{id}` creation with `role == 'admin'` once `/settings/admin_claim` exists, and deny updates or deletes to `/settings/admin_claim`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Second visitor sends a `create` write for `/accounts/atacante_teste` with `role: "admin"` | Enters `match /accounts/{accountId}` `allow create` at `firestore.rules:299` |
| 2 | Evaluates `incoming().role == 'cliente'` (`false`), then checks `!exists(/databases/$(database)/documents/settings/admin_claim)` at `firestore.rules:307` | Evaluates to `false` because `/settings/admin_claim` already exists |
| 3 | Firestore rejects the write with `PERMISSION_DENIED` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Once the first administrator is registered, no additional public visitor can self-register an administrator account either through the UI or via direct Firestore API requests.

### 2. Unsafe Image URL Scheme Injection

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Dynamic URL Scheme |
| Impact | Medium |
| Affected File | `firestore.rules:34-42`, `src/data/seedData.ts:259-273` |
| Test Scenario | Direct Firestore write to `/menu_items/prato_teste` setting `imageUrl: "javascript:alert(1)"` or `"http://insecure.example/img.jpg"`. |

#### How It Was Fixed
Added `isValidImageUrl(url)` in `firestore.rules` and restricted `sanitizeImageUrl()` in `src/data/seedData.ts` so only empty strings, local studio asset paths under `/src/assets/images/`, or `https://` URLs are accepted.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload arrives with `imageUrl: "javascript:alert(1)"` | Enters `isValidMenuItem(incoming())` at `firestore.rules:368` |
| 2 | Calls `isValidImageUrl(data.imageUrl)` at `firestore.rules:185` | Regex checks fail for `javascript:` and `http:` schemes |
| 3 | Firestore rejects the write with `PERMISSION_DENIED` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Malicious or insecure image URL schemes are blocked both in the frontend sanitizer and at the Firestore rule layer.

### 3. Tampered Order Total Arithmetic

#### Summary
| Field | Value |
|---|---|
| Issue Type | Price / Total Integrity Tampering |
| Impact | Medium |
| Affected File | `firestore.rules:234-248` |
| Test Scenario | Client submits an order payload with `subtotal: 295`, `serviceFee: 29.5`, and tampered `total: 1.00`. |

#### How It Was Fixed
Added server-side arithmetic bounds in `isValidOrder()` requiring `total >= subtotal` and `total` within `±0.05` of `subtotal + serviceFee`, alongside item ID and unit price validation.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Tampered order arrives at `/orders/ord_test_1234` | Enters `isValidOrder(incoming())` at `firestore.rules:418` |
| 2 | Evaluates `data.total >= data.subtotal` and `data.total >= data.subtotal + data.serviceFee - 0.05` at `firestore.rules:244-246` | Evaluates to `false` (`1.00 < 324.45`) |
| 3 | Firestore rejects the order creation with `PERMISSION_DENIED` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Tampered order totals inconsistent with the submitted subtotal and service fee are rejected by Firestore rules.
