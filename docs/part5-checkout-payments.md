# Part 5: Cart, Checkout, Orders, Mobile Money Payment, Notifications, Reviews

## API summary

| Method and path | Who | What | FR |
|---|---|---|---|
| GET /api/cart | Buyer | Cart with live prices, stock and total (calculated on the server) | FR9 |
| POST /api/cart/items | Buyer | Add a part (never above stock) | FR9 |
| PATCH /api/cart/items/:partId | Buyer | Set quantity | FR9 |
| DELETE /api/cart/items/:partId | Buyer | Remove a part | FR9 |
| GET/PUT/DELETE /api/wishlist/:partId | Buyer | Wishlist | FR9 |
| POST /api/orders/checkout | Buyer | Cart -> one order per shop; stock is reserved | FR9 |
| GET /api/orders/mine | Buyer | Order history (paged) | FR10 |
| GET /api/orders/:id | Buyer, its Seller, Admin | One order (others get 404) | FR10 |
| POST /api/orders/:id/cancel | Buyer | Cancel an UNPAID order; stock goes back | FR10 |
| GET /api/orders/seller | Seller | Paid orders for my shop | FR11 |
| PATCH /api/orders/:id/status | Seller, Admin | confirmed -> shipped -> delivered | FR10 |
| POST /api/payments/momo | Buyer | Start mobile money payment (`provider`: mtn or airtel) | FR14 |
| GET /api/payments/:id | Buyer | Payment status (the screen asks every 3 s) | FR14 |
| GET /api/payments/:id/receipt | Buyer, Admin | Receipt data | FR14 |
| GET /api/notifications, PATCH .../read-all, PATCH .../:id/read | Any user | Notifications | FR17 |
| POST /api/reviews, GET /api/reviews/part/:id | Buyer / public | Rate a part after paying for it | FR16 |

## Design decisions (good defense answers)

1. **One order per shop.** A cart with parts from Nyabugogo and Remera becomes 2 orders with the same `checkoutId`.
   Each shop ships its own parts and moves only its own order. The buyer pays ONCE for the whole checkout.
2. **The server decides the money.** The browser sends only the address and phone. Prices, totals and the payment amount are calculated from the database.
3. **Stock is reserved at checkout** with a conditional update (`stock >= quantity`), so two buyers cannot take the last item. If anything fails, reserved stock is given back. Cancelling an unpaid order also gives it back.
4. **The PIN never touches our system.** The buyer types the MoMo/Airtel PIN on the prompt that appears on their own phone. We store only a masked number (`078****123`).
5. **Amount verification (NFR2).** When the provider says "successful", the backend checks the amount equals the order total. If not, the payment is marked failed (`AMOUNT_MISMATCH`) and no order is confirmed.
6. **No double charge.** A second "Pay" for the same checkout reuses the waiting request for 10 minutes. The "mark as paid" step is an atomic update, so two polls cannot confirm an order twice.
7. **Status rules are in one small function** (`orderRules.js`): unpaid orders cannot ship, no skipping, no going back.

## Payment sequence diagram (paste into https://mermaid.live)

```mermaid
sequenceDiagram
    actor U as Buyer
    participant F as Frontend (PayPanel)
    participant B as Backend
    participant P as MTN MoMo / Airtel API
    participant D as MongoDB
    U->>F: Enter 078XXXXXXX, tap Pay
    F->>B: POST /api/payments/momo (checkoutId, provider, phone)
    B->>D: Sum the unpaid orders = amount
    B->>P: Request to pay (reference, number, amount)
    P-->>U: Prompt on the phone
    B-->>F: 202 pending
    U->>P: Enter PIN on the phone (not on our site)
    loop every 3 seconds
        F->>B: GET /api/payments/:id
        B->>P: Get status
    end
    P-->>B: SUCCESSFUL (amount)
    B->>B: Verify amount = order total
    B->>D: Payment success, orders paid + confirmed, receipt no.
    B->>D: Notifications (payment, order confirmed)
    B-->>F: success
    F-->>U: Receipt page
```

## Order status

```mermaid
stateDiagram-v2
    [*] --> pending: checkout (stock reserved)
    pending --> confirmed: payment success (system)
    pending --> cancelled: buyer cancels (stock returned)
    confirmed --> shipped: seller
    shipped --> delivered: seller
    delivered --> [*]
```

## Mobile money modes

`MOBILE_MONEY_MODE` in the backend variables:

| Mode | What happens | Use it for |
|---|---|---|
| `mock` (default) | Built-in simulator. Waits 4 seconds, then succeeds. A number ending in **00** fails (insufficient funds). Nothing leaves our server. | Local tests, a backup demo |
| `sandbox` | Calls the real MTN MoMo and Airtel sandbox APIs with your keys | The defense |

**MTN MoMo sandbox:** create an account at momodeveloper.mtn.com, subscribe to the *Collection* product, create a sandbox API user and API key (the portal documents the two calls), then set `MOMO_SUBSCRIPTION_KEY`, `MOMO_USER_ID`, `MOMO_API_KEY`. The sandbox accepts only **EUR**, so `MOMO_CURRENCY=EUR` while our database stays in RWF.
**Airtel Money:** register at developers.airtel.africa and set `AIRTEL_CLIENT_ID` and `AIRTEL_CLIENT_SECRET`.

Important and honest: the MTN and Airtel adapters were written from the providers' public documentation and have **not** been tested against the live sandboxes. Test each with your own keys before the defense and fix any small difference in the adapter file (`services/payments/mtnProvider.js`, `airtelProvider.js`). The rest of the flow is already tested through the mock.

## Test cases for Chapter 4

| ID | Test | Expected |
|---|---|---|
| TC-CA1 | Add a part twice | One line, quantity 2 |
| TC-CA2 | Add 50 of a part with stock 5 | Quantity stops at 5, message "That is all we have" |
| TC-CA3 | Open the cart as a guest | Sent to login |
| TC-CA4 | A seller opens /cart | Redirected (buyer only); API answers 403 |
| TC-CK1 | Checkout with parts from 2 shops | 2 orders, same checkoutId, stock reduced, cart empty |
| TC-CK2 | Two buyers checkout the last item together | One succeeds, the other gets "Not enough stock" |
| TC-CK3 | Checkout with an address of 2 characters | 400 validation error in both languages |
| TC-PY1 | Pay with 0781234567 (MTN, mock) | "Waiting" for ~4 s, then success, receipt shown, orders become **Confirmed** |
| TC-PY2 | Pay with 0780000100 (mock) | Failed: not enough money. Orders stay pending, can retry |
| TC-PY3 | Choose Airtel but type 078... | 400 "number does not match the chosen provider" |
| TC-PY4 | Type 12345 | 400 "Enter a valid number" |
| TC-PY5 | Press Pay twice quickly | Only one request is sent (the second reuses it) |
| TC-PY6 | Provider reports a lower amount | Payment fails with AMOUNT_MISMATCH, orders NOT confirmed (unit test `amountMatches`) |
| TC-PY7 | Open someone else's payment id | 404 |
| TC-PY8 | 6 payment requests in a minute | 429 "Too many payment attempts" |
| TC-OR1 | Order history on a 360px phone | Cards, no sideways scroll. On a laptop: a table |
| TC-OR2 | Cancel an unpaid order | Status Cancelled, stock returned |
| TC-OR3 | Cancel a paid order | 409 "can no longer be cancelled" |
| TC-OR4 | Seller moves confirmed -> shipped | Buyer gets "Your order has been shipped" notification |
| TC-OR5 | Seller tries pending -> shipped, or another shop's order | 409 / 404 |
| TC-NT1 | After payment | 3 notifications for the buyer (payment + each order), 1 per shop for sellers |
| TC-RV1 | Review a part you did not buy | 403 "Only buyers who paid..." |
| TC-RV2 | Review a part you paid for (5 stars) | Review saved, part average updates |
| TC-RV3 | Review again | Updates the same review (one per buyer) |
| TC-RV4 | Comment with `<script>` | Angle brackets removed |

Automated tests: `npm test` in `backend` (phone numbers, order rules, amount check, mock payment: 9 tests).

## Known limits (say them honestly)
- Payment status is checked by **polling**. If the buyer closes the page before approving, the result is picked up the next time they open the payment or order. A provider **webhook** would fix that (future work).
- A request that stays pending for 10 minutes is marked EXPIRED. If the buyer approves very late, a manual check with the provider is needed.
- No delivery fee, refunds or partial payments. Unpaid orders keep their reserved stock until the buyer cancels them (an automatic expiry job is future work).
- Kinyarwanda texts should be reviewed by a native speaker.
