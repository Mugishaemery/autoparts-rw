# Part 4: AI Image Identification and PartBot

## How it works (for Chapter 3 and the defense)

### FR4: Image identification (Flask, `ai-service/`)
Method: **image similarity search with transfer learning**.
1. MobileNetV2 (trained on ImageNet) turns a photo into 1280 numbers (a "feature vector"). We do NOT retrain it.
2. Your reference photos of each catalogue part are turned into vectors once: `python build_index.py` -> `data/index.npz`.
3. A new photo is turned into a vector. The most similar part (cosine similarity) wins. Top 3 are returned.
4. **Confidence %** = softmax over the similarity of all parts. It is a *relative* score between catalogue parts, not a true probability. If the best similarity is below a threshold, the answer is marked "low confidence".

Why not train a classifier? With only 5-10 photos per part a classifier would overfit. Similarity search needs no training, and adding a new part only means adding its photos.

### FR13: PartBot (rule-based, English + Kinyarwanda)
- **Flask** only *understands* the message: language, intent, vehicle (make/model/year), part, order number.
- **Node backend** (`chatController.js`) does the work with the database: find parts, check fit, add to cart, track order.
- The Flask service never touches the database, so it holds no secrets.

Intents: greeting, find_by_symptom, find_part, check_compat, add_to_cart, track_order, thanks, help, fallback.

## Sequence diagrams (paste into https://mermaid.live)

```mermaid
sequenceDiagram
    actor U as User
    participant F as Frontend
    participant B as Backend (Express)
    participant A as AI Service (Flask)
    participant D as MongoDB
    U->>F: Take / choose photo
    F->>F: Check type and size, shrink to 800px
    F->>B: POST /api/ai/identify (image)
    B->>B: Check type, 5 MB limit, file bytes
    B->>A: POST /ai/identify (AI_SERVICE_URL, internal key)
    A->>A: Features + cosine similarity -> Top 3 + confidence
    A-->>B: matches (OEM, name, confidence)
    B->>D: Find parts by OEM (price, stock, fits)
    B-->>F: Top 3 with part details
    F-->>U: Best match + confidence %
```

```mermaid
sequenceDiagram
    actor U as User
    participant F as Frontend (PartBot)
    participant B as Backend
    participant A as AI Service
    participant D as MongoDB
    U->>F: "does this brake pad fit my Honda Fit 2010?"
    F->>B: POST /api/chat (message, language, vehicleId)
    B->>A: POST /ai/chat/understand
    A-->>B: intent = check_compat, vehicle = Honda Fit 2010, part = brake pad
    B->>D: Find vehicle, parts, compatibility links
    B-->>F: reply (EN or RW) + parts with FITS / DOES NOT FIT
    U->>F: Tap "Add to cart"
    F->>B: POST /api/chat (action add_to_cart)
    B->>D: Update cart (never above stock)
    B-->>F: "Added to your cart"
```

## Setting up the image index (you must do this)
1. `cd ai-service && pip install -r requirements.txt`
2. `python build_index.py --init-folders` creates `reference_images/<OEM>/` for all 30 parts.
3. Put 5-10 photos in each folder. Put 2-3 different photos in `test_images/<OEM>/`.
4. `python build_index.py` then `python evaluate.py --test-dir test_images`.
5. Use the two mean-similarity numbers printed by `evaluate.py` to set `AI_MIN_SIMILARITY` (between "right" and "wrong").
6. Commit `data/index.npz`. Do not commit photos.

Until the index exists, `/api/ai/identify` answers with a friendly "photo search is not ready" message.

## Test cases for Chapter 4

| ID | Test | Expected |
|---|---|---|
| TC-AI1 | Upload a clear photo of a part that has reference photos | Best match is the right OEM; confidence % shown; Top 3 listed |
| TC-AI2 | Upload a photo of something unrelated (a shoe) | `lowConfidence` warning is shown |
| TC-AI3 | Upload a .gif or .pdf renamed to .jpg | 400 "Please choose a JPG, PNG or WEBP photo" |
| TC-AI4 | Upload a 7 MB photo | 400 "photo is too big (max 5 MB)" (the app also shrinks photos before upload) |
| TC-AI5 | Stop the AI service, upload a photo | Friendly 503 message; the rest of the website still works |
| TC-AI6 | Select a vehicle, then identify a part | Each match shows FITS / DOES NOT FIT |
| TC-CH1 | "my brakes squeak" | Explanation + brake pads/shoes with prices |
| TC-CH2 | "feri zirasakuza" | Same, answered in Kinyarwanda |
| TC-CH3 | "does this brake pad fit my Honda Fit 2010" | One pad shows FITS, the others DOES NOT FIT |
| TC-CH4 | "does the oil filter fit my Toyota Corolla" | Bot asks which year |
| TC-CH5 | "add oil filter to cart" as a guest | Bot asks to log in |
| TC-CH6 | Same, logged in | "Added to your cart" and a View cart button |
| TC-CH7 | "track my order" | Latest order status and total in RWF |
| TC-CH8 | Send 41 messages in one minute | 429 "Too many messages" |
| TC-CH9 | "asdf qwer" | Fallback message with examples |

Automated tests already included:
- `ai-service`: `EMBEDDER=histogram python -m unittest discover -s tests -v` (24 chatbot cases, image and API tests)
- `backend`: `AI_SERVICE_URL=... npm test` (10 dialogue tests with fake data)

## Limits you should state honestly (examiners like this)
- Accuracy depends on your reference photos. Report the numbers from `evaluate.py`, not a guess.
- PartBot is rule-based, not a large language model. It understands the symptoms and phrases listed in `chatbot/knowledge.py`. New phrases are added there.
- Kinyarwanda keywords and replies should be reviewed by a native speaker.
