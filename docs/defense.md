# Defense: 5-minute demo script and 10 questions with answers

## Before you start (do this the day before)
- [ ] Open your Railway URL on the laptop AND your phone. Run `bash scripts/smoke-test.sh <url>`: all PASS.
- [ ] Three browser windows/profiles ready and logged in: **Buyer**, **Seller** (`seller.remera@autoparts.rw`), **Admin**.
- [ ] Mobile money in a mode that works for you (`mock`: use `0781234567`; a number ending in `00` fails on purpose).
- [ ] Photos for identification ready on the phone (parts that have reference photos).
- [ ] Your Google account is in the Google *Test users* list.
- [ ] Backup: a 3-minute screen recording of the full flow, and screenshots, in case the internet fails.

## 5-minute demo

| Time | What you do | What you say |
|---|---|---|
| 0:00 | Open the URL. Show the home page (Kinyarwanda by default) | "Finding the right spare part in Rwanda is hard: customers do not know part names or what fits. This platform solves it with AI and a compatibility database." |
| 0:25 | Tap EN / RW | "Fully bilingual: every page, button and error message. Kinyarwanda is the default." |
| 0:45 | Choose Toyota > Corolla > 2010. Open Brakes. Untick "show only parts that fit" | "Compatibility is the core: a many-to-many link between parts and vehicles. See FITS and DOES NOT FIT on every part." |
| 1:45 | Open Identify. Upload a part photo | "A Python Flask service extracts image features and finds the closest catalogue parts: best match, Top 3, confidence percent." |
| 2:25 | Open PartBot. Type **"feri zirasakuza"**, then tap Add to cart | "The chatbot understands Kinyarwanda and English: it finds parts by symptom, checks compatibility, tracks orders and adds to cart." |
| 3:10 | Cart > Checkout > enter address > pay with 078... Wait for the confirmation. Show the receipt | "Payment is inside the platform, no redirect. The customer approves on their phone, so we never see the PIN. The server checks the amount." |
| 4:20 | Switch to the Seller window: open the order, tap Mark as shipped. Show the buyer's notification | "Each shop gets its own order. The buyer is notified at each step." |
| 4:45 | Switch to Admin: analytics page. Mention the deployment | "Admin sees users, orders, revenue and manages categories. Everything runs on one platform, Railway, behind one URL." |

**If something fails:** stay calm, say what it should do, and switch to the screen recording. If the AI is slow, say: "The first call loads the model; the next ones are fast."

## 10 likely questions and answers

**1. Why is the AI a separate Flask service and not inside the Node backend?**
Image recognition needs Python and TensorFlow, which Node cannot use well. A separate service uses its own memory and can be scaled or redeployed alone. It is private (reached only over Railway's internal network with a secret key) and never touches the database, so it holds no sensitive data.

**2. How does compatibility matching work?**
A `Compatibility` collection links each part to each vehicle it fits (many-to-many) with a unique index. The user picks Make, Model and Year; the year selects the exact vehicle generation. `GET /api/parts?vehicleId=...` returns only parts linked to that vehicle, or all parts with a `fits` true/false flag. The product page, the photo results and the chatbot all use the same compatibility service.

**3. How does the image identification work, and how accurate is it?**
MobileNetV2 (pre-trained on ImageNet) turns a photo into 1280 numbers. We compare it with reference photos of every catalogue part using cosine similarity and return the Top 3. The percentage is a relative confidence between catalogue parts, not a true probability, and a low similarity is flagged as "not sure". It only recognises parts that have reference photos. My measured accuracy is Top-1 __% and Top-3 __% on __ test photos (from `evaluate.py`). More and better photos improve it.

**4. How do you keep payments secure?**
The customer types the MoMo PIN on their own phone, never on our site, so we cannot store it. We keep only a masked number. The amount is calculated on the server from the orders, and when the provider confirms we check that the amount matches. A payment is confirmed with an atomic database update so it cannot be applied twice, and repeated clicks reuse the pending request. Payment requests are rate limited.

**5. What other security measures did you implement?**
Passwords are hashed with bcrypt (salt 10). The login token is a JWT in an httpOnly cookie that expires after 1 day, plus a CSRF token header on every changing request. Login is limited to 5 failed attempts per 15 minutes. Inputs are validated by type; `express-mongo-sanitize` and strict checks stop NoSQL injection; HTML characters are removed from text and React escapes output (XSS), plus a Content-Security-Policy. Roles are checked in the frontend and again in the backend. Helmet, CORS limited to our site, uploads limited to jpg/png/webp, 5 MB, with the real file bytes checked and the file renamed. Google login uses passport-google-oauth20 and only trusts verified emails; the keys exist only in backend variables. A known improvement is the OAuth `state` parameter.

**6. Why MongoDB?**
Documents fit our data: bilingual names, embedded order items that copy the price at purchase time, and flexible fields. Railway offers MongoDB in one click. The part-to-vehicle many-to-many relation uses a link collection. MongoDB has no joins, so we use population and indexes; where we need safety (stock), we use conditional atomic updates.

**7. How do you stop two buyers buying the last item? Why one order per seller?**
At checkout, stock is reserved with `updateOne({stock: {$gte: quantity}}, {$inc: {stock: -quantity}})`: only one request can succeed. If anything fails, the reserved stock is returned. Each shop ships its own parts, so we create one order per seller (same `checkoutId`) and the customer pays once. Each seller sees and updates only their own orders.

**8. How is the bilingual feature done? Why is the chatbot rule-based and not an LLM?**
The interface uses `en.json` and `rw.json` with i18next, Kinyarwanda by default; the backend sends every error in both languages, and the chatbot detects the language of each message. A rule-based chatbot needs no paid API or internet access to a third party, gives predictable answers I can fully explain, and handles the project's actions (symptoms, compatibility, cart, tracking). Its limit is that it only knows the phrases in its knowledge file, so I measured its accuracy and listed how to add phrases.

**9. How would the system scale, and how easy is it to add categories?**
The backend is stateless (JWT), so more copies can run behind Railway. The services are separate, the database has indexes and the lists are paged. The admin adds a category in the dashboard with no code change. For a very large catalogue I would move photos from MongoDB to object storage and scale the AI service on its own.

**10. What are the limitations and future work?**
Payment status is checked by polling; a provider webhook would be better. No refunds or delivery fees yet. Unpaid orders keep their stock reserved until cancelled (an automatic expiry job is future work). The photo model depends on the reference photos. The chatbot is rule-based. Future work: SMS notifications, a PWA / mobile app, delivery tracking, a larger catalogue with verified OEM data, and a learned chatbot.

## Extra short answers
- **Why one Railway platform?** One dashboard, private networking between services, one public URL, simple to demonstrate.
- **Why does nginx forward /api?** Browser and API share one address, so cookies are first-party, there is no CORS problem and Safari on iPhone works.
- **Is the OEM data real?** It is sample data; the structure is real and a real catalogue can be imported.
