# AutoParts RW

Design and Development of an AI-Powered Automotive Spare Parts Identification and Compatibility Matching E-commerce Platform for the Rwandan Market.

| Part | Technology |
|---|---|
| frontend | React + Vite + Tailwind CSS (JavaScript), English + Kinyarwanda (default), RWF |
| backend | Node.js + Express (JavaScript), JWT in httpOnly cookie, Google OAuth 2.0 |
| ai-service | Python + Flask: photo identification and chatbot understanding |
| database | MongoDB |
| payments | MTN MoMo + Airtel Money (sandbox), inside the platform |
| deployment | Railway only (4 services, one public URL) |

## Documents (read in this order)
0. `START-HERE.md`: GitHub + run on your computer
1. `docs/chapter3-design.md`: architecture, ERD, use cases, folder structure
2. `docs/google-login-dissertation.md`, `docs/part3-compatibility-api-and-tests.md`, `docs/part4-ai-and-chatbot.md`, `docs/part5-checkout-payments.md`: how each part works + test cases
3. `docs/part9-money-flow-and-redesign.md`: delivery fee, 5% commission, payouts, new design
3b. `docs/sample-products.md`: the 30 sample products
4. `docs/railway-deployment.md`: deployment guide
5. `docs/chapter4-testing.md`: test plan and result tables
6. `docs/defense.md`: 5-minute demo script and 10 questions with answers
7. `docs/FINAL-CHECKLIST.md`: every requirement mapped to files

## Run on your computer and push to GitHub
See **START-HERE.md** (step by step, Windows / Mac / Linux).

## Tests
```bash
cd backend && npm test                                   # business rules (+ chatbot flow if AI_SERVICE_URL is set)
cd ai-service && EMBEDDER=histogram python -m unittest discover -s tests -v
bash scripts/smoke-test.sh https://your-site             # after deployment
```
