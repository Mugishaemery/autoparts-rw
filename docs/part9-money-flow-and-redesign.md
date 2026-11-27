# Money flow (delivery fee, 5% commission, payouts) and the new design

## 1. The rules (one place: `backend/src/services/pricing.js`)

| Rule | How it works |
|---|---|
| Delivery fee | Chosen from the buyer's **district** (all 30 districts of Rwanda). Kigali (Gasabo, Kicukiro, Nyarugenge) = `DELIVERY_FEE_KIGALI`, everywhere else = `DELIVERY_FEE_OTHER`. The fee is charged **per shop**, because each shop ships its parts separately. **100% goes to the platform / driver.** |
| Commission | `COMMISSION_RATE` (default 5%) of the **parts price only** (the subtotal). **Never** on the delivery fee. |
| Buyer pays | Subtotal + Delivery fee = Total (calculated on the server; the browser only shows a preview from `GET /api/orders/quote`) |
| Seller earns | Subtotal minus commission (`sellerNet`) |
| Defaults | 2,000 RWF (Kigali) and 5,000 RWF (outside Kigali) are **placeholders**. Set your real prices in the environment variables. |

Example: parts 100,000 RWF to Gasabo, one shop. The buyer pays 102,000. The seller earns 95,000. The platform keeps 5,000 commission + 2,000 delivery fee.

## 2. When does the seller get the money?

```mermaid
sequenceDiagram
    actor B as Buyer
    participant S as Seller
    actor A as Admin
    B->>B: Pays subtotal + delivery fee (Mobile Money)
    Note over S: Order is "Processing" (confirmed). Money NOT available yet
    S->>A: Hands the parts over for delivery ("Out for delivery")
    alt Admin marks Delivered
        A->>A: Order = Delivered
    else Buyer taps "I received my order"
        B->>B: Order = Delivered
    end
    Note over S: Seller balance goes up by the seller's net (released)
    S->>A: Withdraw request (own MoMo number)
    A->>S: Sends the net payout by Mobile Money, then "Approve & Pay"
```

Important rules in the code (`orderRules.js`):
- A **seller can only** move an order from Processing to Out for delivery. A seller can **never** mark "Delivered", because that releases their own money.
- **Admin** can move Processing > Out for delivery > Delivered.
- **Buyer** can confirm receipt only when the order is Out for delivery.

Balance for a seller (calculated, not stored, so it cannot drift):
- **Available to withdraw** = net of delivered orders not yet requested.
- **In open withdrawals** = requested, waiting for the admin.
- **Earned after commission** = net of all delivered orders.
- **Withdrawable** = Available if it is at least `MIN_WITHDRAWAL`, otherwise 0 (the button is grey with the tip "Available after buyer confirms delivery.").
- A withdrawal request claims the delivered orders with one conditional database update, so a double click cannot pay the same orders twice.

## 3. Admin screens
- **Overview:** Platform revenue (commission on delivered orders), Delivery revenue (fees on paid orders), Pending payouts (and how many requests).
- **Withdrawals:** request date, seller + MoMo number, gross sale (parts only), commission, net payout, status, and **Approve & Pay** / **Reject**.
- **Orders (fulfilment):** delivery fee per order and a status dropdown. "Delivered" asks for confirmation because it releases money.

**Honest note on "Approve & Pay":** it records that the admin has already SENT the net amount by Mobile Money to the seller's number shown in the table (and optionally the transaction number). It does not move money by itself. Automatic payouts would use the MTN Disbursement / Airtel Disbursement APIs (future work). Rejecting a request puts the money back in the seller's balance. Refunds to buyers are not part of this version.

## 4. API added

| Method and path | Who | What |
|---|---|---|
| GET /api/orders/quote?district= | Buyer | Subtotal, delivery fee, total preview |
| POST /api/orders/checkout | Buyer | now needs `district` |
| POST /api/orders/:id/received | Buyer | "I received my order" (releases the money) |
| GET /api/seller/earnings | Seller | Balances |
| POST /api/seller/withdrawals | Seller | Ask for a payout `{phone}` |
| GET /api/seller/withdrawals | Seller | My requests |
| GET /api/admin/withdrawals | Admin | All requests |
| PATCH /api/admin/withdrawals/:id | Admin | `{action:'pay'\|'reject'}` |
| GET /api/parts/summary | Public | Real numbers for the home page and "Shop by car make" |
| GET /api/parts?make=Toyota | Public | Parts that fit any vehicle of that make |

## 5. Test cases (add to Chapter 4)

| ID | Test | Expected |
|---|---|---|
| TC-M1 | Checkout with district Gasabo | Delivery fee 2,000 RWF (default); Total = Subtotal + fee |
| TC-M2 | Checkout with district Musanze | Delivery fee 5,000 RWF (default) |
| TC-M3 | Cart with parts from 2 shops | Delivery fee shown as 2 shops × fee |
| TC-M4 | Order of parts 100,000 RWF | Commission 5,000; seller net 95,000; the fee is not in the commission |
| TC-M5 | Pay, then check the seller dashboard | Available to withdraw is still 0 (not delivered yet); the warning says money is waiting for delivery |
| TC-M6 | Seller tries to mark an order Delivered | Not possible (409) |
| TC-M7 | Admin marks Delivered | Seller balance goes up by the net; seller gets a notification |
| TC-M8 | Buyer taps "I received my order" on an Out-for-delivery order | Same as TC-M7 |
| TC-M9 | Seller withdraws (valid 078... number) | Request appears; Available goes to 0; In open withdrawals goes up |
| TC-M10 | Seller double-clicks Withdraw | Only one request is created |
| TC-M11 | Admin presses Approve & Pay | Status Paid; seller notified; Pending payouts goes down |
| TC-M12 | Admin rejects a request | Money returns to the seller's available balance |
| TC-M13 | Overview of admin | Platform revenue = sum of commissions of delivered orders; Delivery revenue = sum of fees of paid orders |
| TC-M14 | Withdraw below the minimum | Blocked with a clear message |

Automated: `cd backend && npm test` covers district fees, the 5% rule (parts only), rounding, wrong settings, and who may change which order status.

## 6. New design (what changed)
- **Tokens** are in `tailwind.config.js` and `src/index.css`: Electric Blue `#2563EB` (hover `#1D4ED8`), navy `#0F172A`, off-white `#F8FAFC`, borders `#E2E8F0`, 8 px radius, soft shadows. Metadata uses the `.meta` class (monospace, uppercase, wide tracking).
- **Storefront:** dark top bar, header with big search, sub-nav, hero with photo search card, stats bar (real numbers), Shop by car make (real part counts), featured parts, How it works, seller banner, 4-column footer, floating "Ask AI" pill (on phones PartBot is in the bottom bar).
- **Dashboards:** new header (label, name, Add part), earnings card, KPI cards, tables with monospace headers, right-aligned prices and icon-only edit/delete.
- Everything stays bilingual (English + Kinyarwanda, 379 keys each) and responsive (hamburger, bottom nav, cards on phones).
