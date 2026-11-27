# Chapter 4: Testing and Evaluation (test plan + tables to fill)

Fill the **Actual** and **Pass/Fail** columns while you test your deployed system. The detailed steps for many cases are in the part documents (`google-login-dissertation.md`, `part3-...`, `part4-...`, `part5-...`).

## 4.1 Objectives and scope
Show that the system meets the 17 functional requirements (FR1-FR17) and 7 non-functional requirements (NFR1-NFR7), and measure the accuracy of the AI image identification. Scope: the deployed system on Railway, tested on phone, tablet and desktop.

## 4.2 Test environment

| Item | Value (fill in) |
|---|---|
| Deployed URL | https://... |
| Date of tests | |
| Mobile mode | mock / sandbox |
| Devices | e.g. Tecno Spark (Android, Chrome), iPhone (Safari), laptop (Chrome, Firefox) |
| Network | Wi-Fi, and Chrome DevTools "Slow 3G" |
| Tools | `npm test`, `python -m unittest`, `scripts/smoke-test.sh`, `scripts/api-timing.sh`, Chrome DevTools, Lighthouse |

## 4.3 Test types

| Type | What | How |
|---|---|---|
| Unit tests | Business rules without a database | Automated (4.4) |
| API tests | Endpoints, validation, roles | curl / Postman, or the browser |
| Functional (system) tests | Each FR end to end | Manual, table 4.5 |
| Non-functional tests | Responsive, security, performance, usability, reliability, scalability, compatibility | Tables 4.6 to 4.11 |
| AI evaluation | Accuracy of photo identification | `evaluate.py`, table 4.7 |

## 4.4 Automated tests

| Suite | Command | Covers |
|---|---|---|
| Backend rules | `cd backend && npm test` | Rwanda phone numbers, order status rules, payment amount check, mock payment, seller form validation, stats, upload file-type detection |
| Chatbot dialogue | `AI_SERVICE_URL=http://127.0.0.1:5001 npm test` (AI service running) | 10 dialogues: symptoms, fit check, cart, order tracking, EN + RW |
| AI service | `cd ai-service && EMBEDDER=histogram python -m unittest discover -s tests -v` | 24 chatbot phrases (EN + RW), image identification, bad files, internal key |

| Suite | Tests run | Passed | Failed | Date |
|---|---|---|---|---|
| Backend rules | | | | |
| Chatbot dialogue | | | | |
| AI service | | | | |

## 4.5 Functional test cases

| ID | Req | Steps | Expected | Actual | Pass/Fail |
|---|---|---|---|---|---|
| TC-F1.1 | FR1 | Register with name, email, password (8+ chars), role Buyer | Account created, logged in, language kept | | |
| TC-F1.2 | FR1 | Register again with the same email | Error "already registered" (EN and RW) | | |
| TC-F1.3 | FR1 | Log in with a wrong password | "Wrong email or password" (same message as unknown email) | | |
| TC-F1.4 | FR1 | 6 wrong logins in a row | 6th is blocked: "Too many failed attempts" (429) | | |
| TC-G1, TC-G2 | FR2 | See `google-login-dissertation.md` | New user = Buyer + onboarding; existing email = same account | | |
| TC-F3.1 | FR3 | Buyer opens `/seller` and `/admin` | Redirected; the API answers 403 | | |
| TC-F3.2 | FR3 | Log in as seller, then admin | Different dashboards open | | |
| TC-F3.3 | FR3 | POST /api/auth/register with `"role":"admin"` | 400 (admin cannot self-register) | | |
| TC-AI1 to TC-AI6 | FR4 | See `part4-ai-and-chatbot.md` | Best match, Top 3, confidence %, errors handled | | |
| TC-C1 to TC-C4 | FR5 | See `part3-...md` | Only fitting parts; FITS / DOES NOT FIT shown | | |
| TC-F6.1 | FR6 | Choose Toyota, then Corolla, then 2010 | Each list fills after the previous; only compatible parts show | | |
| TC-S1 to TC-S5 | FR7 | See `part3-...md` | Search by name, OEM, Kinyarwanda; category, shop, price filters | | |
| TC-F8.1 | FR8 | Open a part page | Photo, price in RWF, OEM, stock, compatible vehicles, seller, rating | | |
| TC-CA1 to TC-CK3 | FR9 | See `part5-...md` | Cart limits, wishlist, checkout splits by shop | | |
| TC-OR1 to TC-OR5 | FR10 | See `part5-...md` | Order list, timeline, cancel, ship, deliver | | |
| TC-SE1 | FR11 | Seller adds a part with 2 photos and 3 vehicles | Part visible on the site, fits only those vehicles | | |
| TC-SE2 | FR11 | Seller changes stock to 0 | Shows "Out of stock", cannot be added to cart | | |
| TC-SE3 | FR11 | Seller deletes a part | Gone from site, carts and wishlists; old orders still show its name | | |
| TC-SE4 | FR11 | Seller opens another seller's part id via API | 404 | | |
| TC-SE5 | FR11 | Upload a .gif, then a .jpg renamed from .exe | 400 "Please choose a JPG, PNG or WEBP photo" | | |
| TC-AD1 | FR12 | Open admin overview | Users, parts, orders, revenue, 30-day chart, top parts | | |
| TC-AD2 | FR12 | Block a user | That user can no longer log in | | |
| TC-AD3 | FR12 | Add category "Tyres" (EN + RW) | Appears in the seller form, the filters and the home page with no code change | | |
| TC-AD4 | FR12 | Delete a category that has parts | 409 "Hide it instead" | | |
| TC-AD5 | FR12 | Admin tries to block their own account | "You cannot change your own account" | | |
| TC-CH1 to TC-CH9 | FR13 | See `part4-...md` | Symptoms, fit check, cart, tracking in EN + RW | | |
| TC-PY1 to TC-PY8 | FR14 | See `part5-...md` | In-page payment, receipt, no redirect, amount checked | | |
| TC-F15.1 | FR15 | Open every page in RW, then EN | No English text left in RW (except brand names) | | |
| TC-F15.2 | FR15 | New visitor, then refresh after switching | Default is Kinyarwanda; the choice is remembered | | |
| TC-F15.3 | FR15 | Trigger an error (wrong password) in each language | The message is in the chosen language | | |
| TC-RV1 to TC-RV4 | FR16 | See `part5-...md` | Only paying buyers can review; one review each | | |
| TC-NT1 | FR17 | Pay, then seller ships, then delivers | Buyer gets payment, confirmed, shipped, delivered notifications | | |

## 4.6 Non-functional tests

**NFR1 Responsive.** Chrome DevTools > device toolbar. For each width check the boxes.

| Width | Layout correct | No sideways scroll | Buttons at least 48 px | Menu type | Chatbot | Tables as cards |
|---|---|---|---|---|---|---|
| 360 px | | | | Hamburger + bottom nav | Full screen | Yes |
| 480 px | | | | Hamburger + bottom nav | Full screen | Yes |
| 768 px | | | | Header menu | Floating | Tables |
| 1024 px | | | | Header menu | Floating | Tables |
| 1440 px | | | | Header menu | Floating | Tables |

**NFR2 Security.**

| ID | Attack / check | Expected | Actual |
|---|---|---|---|
| TC-SC1 | Look at the cookie in DevTools > Application | `token` is HttpOnly and Secure; expires in 1 day | |
| TC-SC2 | `GET /api/parts?category[$ne]=x` | 400 (NoSQL injection blocked) | |
| TC-SC3 | Login body `{"email":{"$gt":""},"password":{"$gt":""}}` | 400 | |
| TC-SC4 | Register with name `<script>alert(1)</script>` | Angle brackets removed; nothing runs | |
| TC-SC5 | POST /api/cart/items from the console without the `X-CSRF-Token` header | 403 CSRF_FAILED | |
| TC-SC6 | Buyer calls `/api/admin/users` | 403 | |
| TC-SC7 | Call `/api/orders/<other user's id>` | 404 | |
| TC-SC8 | Upload an .exe renamed to .jpg | 400 (file bytes checked) | |
| TC-SC9 | Upload a 6 MB photo | 400 "too big" | |
| TC-SC10 | CORS: request from another website origin | Blocked | |
| TC-SC11 | Pay a checkout with a lower amount (unit test `amountMatches`) | Rejected | |
| TC-SC12 | Search the database and the code for the MoMo PIN | Never requested, never stored | |
| TC-SC13 | View the page source / Network tab | No API keys in the frontend | |
| TC-SC14 | Response headers | helmet headers present (`X-Content-Type-Options`, ...) and a CSP on pages | |
| TC-SC15 | Passwords in MongoDB | Only bcrypt hashes (`$2b$10$...`) | |

**NFR3 Performance.** Run `bash scripts/api-timing.sh https://<site> 30` and Lighthouse (Mobile, Slow 4G).

| Measure | Target | Result |
|---|---|---|
| Search API, 95th percentile | under 500 ms | |
| Filter API, 95th percentile | under 500 ms | |
| Home page load (Lighthouse, mobile) | under 3 s | |
| Lighthouse performance score | report it | |
| Photos load lazily | Network tab shows images loaded on scroll | |

Note: the API time from your laptop includes network time, so also record the time measured on the server if you can.

**NFR4 Usability.** Ask 5 people who have never used e-commerce to do these tasks in Kinyarwanda, without help. Record success and time.

| Task | Success (of 5) | Average time | Comments |
|---|---|---|---|
| Find parts for their vehicle | | | |
| Identify a part by photo | | | |
| Add a part to the cart | | | |
| Pay with Mobile Money | | | |
| Find where their order is | | | |

Then ask them to rate each statement from 1 to 5: "I found the website easy to use", "The buttons were big enough", "The Kinyarwanda was clear".

**NFR5 Availability and reliability.**

| Test | Expected | Result |
|---|---|---|
| DevTools > Network > Slow 3G, open home and parts | Skeleton cards, then content; no crash | |
| Switch the phone to airplane mode | Red banner "No internet connection" (EN / RW) | |
| Stop the AI service, upload a photo | Friendly message; the rest of the site works | |
| Refresh in the middle of a payment | The payment page still shows the correct status | |

**NFR6 Scalability and modularity.**

| Test | Expected | Result |
|---|---|---|
| Add a category from the admin | Usable at once, no deploy | |
| The three services are separate folders and Railway services | Yes | |
| Redeploy only the AI service | Website keeps working | |

**NFR7 Compatibility.**

| Browser / device | Home | Photo upload | Login | Pay | Notes |
|---|---|---|---|---|---|
| Chrome (Android) | | | | | |
| Safari (iPhone) | | | | | |
| Firefox (desktop) | | | | | |
| Chrome (desktop) | | | | | |
| Safari (Mac, if available) | | | | | |

## 4.7 AI evaluation (Objective 1)
Run `python evaluate.py --test-dir test_images` with photos that are NOT in the index.

| Metric | Result |
|---|---|
| Parts in the index | |
| Reference photos / test photos | |
| Top-1 accuracy | |
| Top-3 accuracy | |
| Mean similarity when right / when wrong | |
| `AI_MIN_SIMILARITY` chosen | |
| Photo of an unrelated object: marked low-confidence? | |

Discuss honestly: which parts were confused, effect of lighting and background, and that only catalogued parts can be recognised.

## 4.8 Chatbot evaluation (Objective 4)
Write 30 phrases (15 English, 15 Kinyarwanda). Record the intent the bot chose and whether the answer was useful.

| Phrase | Language | Expected intent | Bot intent | Useful? |
|---|---|---|---|---|
| | | | | |

Report: intent accuracy = correct / 30 per language, and list phrases the bot does not understand (these become new keywords in `chatbot/knowledge.py`).

## 4.9 Summary and defect log

| Requirement group | Tests | Passed | Failed | Notes |
|---|---|---|---|---|
| FR1 to FR17 | | | | |
| NFR1 to NFR7 | | | | |
| AI | | | | |

| Defect ID | Found in | Description | Severity | Fixed? |
|---|---|---|---|---|
| | | | | |
