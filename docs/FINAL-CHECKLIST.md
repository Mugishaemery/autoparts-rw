# Final Checklist: requirement, file, status

**How to read the Status column**
- ✅ = the feature is written in the code. Everything in this table is ✅; nothing is left half-done in the code.
- "Checked" says what I actually verified: **unit** = automated test passed, **compiles** = the frontend builds without errors, **syntax** = backend files load without errors.
- Be honest in your defense: I could not run the app in a real browser, against a real MongoDB, or on Railway. The section after the tables lists what **you** must still do or measure.

## Functional requirements

| ID | Requirement | Main files | Status | Checked |
|---|---|---|---|---|
| FR1 | Register and login (email + password) | `backend/src/controllers/authController.js`, `routes/authRoutes.js`, `middleware/validators.js`, `middleware/rateLimit.js`; `frontend/src/pages/Login.jsx`, `Register.jsx` | ✅ | syntax, compiles |
| FR2 | Login with Google (OAuth 2.0) | `backend/src/config/passport.js`, `routes/authRoutes.js` (`/google`, `/google/callback`); `frontend/src/pages/Login.jsx`, `Onboarding.jsx`; `docs/google-login-dissertation.md` | ✅ | syntax, compiles; needs your Google keys |
| FR3 | Roles Buyer / Seller / Admin with different dashboards | `backend/src/models/User.js`, `middleware/auth.js`; `frontend/src/components/ProtectedRoute.jsx`, `DashboardShell.jsx`, `pages/seller/*`, `pages/admin/*`, `App.jsx` | ✅ | syntax, compiles |
| FR4 | AI image identification: name, OEM, Top 3, confidence % | `ai-service/image_service.py`, `embedders.py`, `build_index.py`, `evaluate.py`; `backend/src/controllers/aiController.js`, `middleware/upload.js`; `frontend/src/pages/Identify.jsx` | ✅ | unit (with the small test embedder); MobileNetV2 and real photos not run here |
| FR5 | Vehicle <-> part many-to-many, FITS / DOES NOT FIT everywhere | `backend/src/models/Compatibility.js`, `services/compatibilityService.js`, `seed/data.js`; `frontend/src/components/FitBadge.jsx`, `context/VehicleContext.jsx` | ✅ | unit (chat fit check), syntax |
| FR6 | Compatibility checker Make > Model > Year | `backend/src/controllers/vehicleController.js`, `routes/vehicleRoutes.js`; `frontend/src/components/VehicleSelector.jsx`, `pages/Parts.jsx` | ✅ | syntax, compiles |
| FR7 | Search and filter (name, category, price, shop, compatibility) | `backend/src/controllers/partController.js`, `middleware/partValidators.js`; `frontend/src/pages/Parts.jsx` | ✅ | syntax, compiles |
| FR8 | Product details: photos, RWF price, OEM, stock, compatible vehicles, seller | `partController.getPart`; `frontend/src/pages/PartDetails.jsx`, `components/PartImage.jsx` | ✅ | syntax, compiles |
| FR9 | Cart, wishlist, checkout | `backend/src/controllers/cartController.js`, `services/cartService.js`, `services/orderService.js`; `frontend/src/pages/Cart.jsx`, `Wishlist.jsx`, `Checkout.jsx`, `components/PurchaseBar.jsx` | ✅ | syntax, compiles |
| FR10 | Order management: place, track (Pending, Confirmed, Shipped, Delivered), history | `backend/src/models/Order.js`, `controllers/orderController.js`, `services/orderRules.js`; `frontend/src/pages/Orders.jsx`, `OrderDetails.jsx`, `components/OrderTimeline.jsx` | ✅ | unit (status rules), compiles |
| FR11 | Seller dashboard: add / edit / delete parts, stock, orders, sales | `backend/src/controllers/sellerController.js`, `routes/sellerRoutes.js`, `services/partPayload.js`, `controllers/imageController.js`; `frontend/src/pages/seller/*`, `components/ImageUploader.jsx`, `VehiclePicker.jsx` | ✅ | unit (form checks, stats), compiles |
| FR12 | Admin dashboard: users, products, orders, categories, analytics | `backend/src/controllers/adminController.js`, `routes/adminRoutes.js`, `models/Category.js`; `frontend/src/pages/admin/*` | ✅ | syntax, compiles |
| FR13 | Bilingual PartBot: symptom, compatibility, track order, add to cart | `ai-service/chatbot/nlu.py`, `knowledge.py`; `backend/src/controllers/chatController.js`, `services/chatMessages.js`; `frontend/src/components/ChatBot.jsx` | ✅ | unit (24 phrases + 10 dialogues) |
| FR14 | In-platform MTN MoMo + Airtel payment, receipt, no redirect | `backend/src/services/paymentService.js`, `services/payments/*`, `controllers/paymentController.js`, `models/Payment.js`; `frontend/src/components/PayPanel.jsx`, `pages/Receipt.jsx` | ✅ | unit (amount check, mock provider); real MTN / Airtel sandboxes NOT tested |
| FR15 | Bilingual UI (EN + RW), switcher in header | `frontend/src/i18n/en.json`, `rw.json` (283 keys each), `components/LanguageSwitcher.jsx`, `Header.jsx`; backend `utils/respond.js` | ✅ | checked: every key used in the code exists in both files |
| FR16 | Reviews and ratings after purchase | `backend/src/controllers/reviewController.js`, `models/Review.js`; `frontend/src/components/ReviewsSection.jsx`, `StarRating.jsx` | ✅ | syntax, compiles |
| FR17 | Notifications: order confirmed, payment success, order shipped | `backend/src/services/notifyService.js`, `controllers/notificationController.js`, `models/Notification.js`; `frontend/src/components/NotificationBell.jsx`, `pages/Notifications.jsx` | ✅ | syntax, compiles |

## Non-functional requirements

| ID | Requirement | Main files | Status | Checked |
|---|---|---|---|---|
| NFR1 | Responsive, mobile-first, hamburger + bottom nav, full-screen chat on mobile, tables become cards, 48 px buttons | `frontend/src/components/Layout.jsx`, `Header.jsx`, `BottomNav.jsx`, `DataList.jsx`, `ChatBot.jsx`, Tailwind classes everywhere | ✅ | compiles; test on real widths (chapter4 table 4.6) |
| NFR2 | Secure: bcrypt, httpOnly JWT 1 day, role checks both sides, rate limit, validation, NoSQL / XSS / CSRF, helmet, CORS, no PIN, no keys in frontend, amount check, safe uploads | `backend/src/server.js`, `models/User.js`, `utils/token.js`, `middleware/auth.js`, `rateLimit.js`, `validators.js`, `upload.js`, `services/paymentService.js`; `frontend/security-headers.conf` | ✅ | unit (phone rules, amount check, form checks, file type) |
| NFR3 | Performance: pages under 3 s, lazy images, search under 500 ms | `backend/src/models/Part.js` (indexes), `controllers/partController.js` (paging), `frontend/nginx.conf.template` (gzip, cache), `utils/image.js`, lazy images and routes, `scripts/api-timing.sh` | ✅ | measures built in; **numbers not measured yet** (you run the script and Lighthouse) |
| NFR4 | Usability for first-time users, Kinyarwanda default, clear errors in both languages | `frontend/src/pages/Home.jsx`, `i18n/*`, `backend/src/utils/respond.js` | ✅ | needs your user test (chapter4 table 4.6) |
| NFR5 | Works on slow 3G, loading states, friendly error if the internet fails | `frontend/src/api/client.js`, `components/OfflineBanner.jsx`, skeletons in `pages/Parts.jsx`, `utils/image.js` (photo shrinking), `PayPanel.jsx` (retry) | ✅ | compiles; test with DevTools Slow 3G |
| NFR6 | Modular, separate frontend / backend / ai-service, easy to add categories | three service folders, `backend/src/services/`, `models/Category.js`, `admin/AdminCategories.jsx` | ✅ | syntax |
| NFR7 | Chrome, Firefox, Safari, Android, iPhone | standard web features only; photo shrinking has a fallback; cookies are first-party (nginx `/api` proxy) | ✅ | **not tested on real devices** |

## Deliverables you asked for

| # | Deliverable | File | Status |
|---|---|---|---|
| 1 | Architecture diagram + ERD + use case diagram (Railway as the single platform) | `docs/chapter3-design.md` | ✅ |
| 2 | Folder structure with Railway config files | `docs/chapter3-design.md`, `*/Dockerfile`, `*/railway.json` | ✅ |
| 3 | Full code: models, auth, compatibility, image search, chatbot, cart / checkout / MoMo, dashboards, Railway deployment | `backend/`, `frontend/`, `ai-service/` | ✅ |
| 4 | 30 sample products with RWF prices, OEM numbers, compatible vehicles | `docs/sample-products.md`, `backend/src/seed/data.js` | ✅ |
| 5 | Complete `en.json` / `rw.json` | `frontend/src/i18n/en.json`, `rw.json` | ✅ |
| 6 | 5-minute demo script + 10 Q&A | `docs/defense.md` | ✅ |
| 7 | Final checklist | this file | ✅ |
| 8 | Railway: one setup per service, step-by-step guide, `.env.example`, health checks | `docs/railway-deployment.md`, `railway.env.example`, `scripts/smoke-test.sh` | ✅ |
| 9 | Test plan and tables for Chapter 4 | `docs/chapter4-testing.md` | ✅ |

## What YOU still must do (not something code can do for you)

1. **Collect reference photos** (5 to 10 per part), build `data/index.npz`, run `evaluate.py`, and put the numbers in Chapter 4. Until then, photo identification answers "not ready".
2. **Test the real MTN and Airtel sandboxes** with your keys. The adapters follow the providers' documentation but were not run against them. Start with `MOBILE_MONEY_MODE=mock`.
3. **Do a full trial deployment on Railway** early. The Dockerfiles and nginx file were not built or run by me.
4. **Run the app in real browsers and phones** (Chrome, Firefox, Safari, Android, iPhone) and fill the Chapter 4 tables, including Lighthouse and the API timing numbers.
5. **Create your Google OAuth credentials** and add test users.
6. **Have the Kinyarwanda texts reviewed** by a native speaker or a mechanic (menus, part names, chatbot).
7. **Replace sample data** (OEM numbers, prices) with real data if you present it as real.
8. **Known simplifications to mention honestly:** payment status by polling (no webhook), no refunds / delivery fee, OAuth `state` parameter not used, rule-based chatbot.
