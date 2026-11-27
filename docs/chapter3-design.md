# System Design: Architecture, ERD, Use Cases, Folder Structure

**Title:** Design and Development of an AI-Powered Automotive Spare Parts Identification and Compatibility Matching E-commerce Platform for the Rwandan Market

## 1. Architecture (everything on ONE platform: Railway)

```mermaid
flowchart LR
    U["User<br/>phone or laptop"] -->|"HTTPS: ONE public URL"| FE
    subgraph RW["Railway project (single deployment platform)"]
        FE["frontend service<br/>React + Vite + Tailwind<br/>served by nginx"]
        BE["backend service<br/>Node.js + Express"]
        AI["ai-service<br/>Python + Flask<br/>image recognition + chatbot NLU<br/>(private, no public URL)"]
        DB[("MongoDB service")]
        FE -->|"/api via BACKEND_URL (private network)"| BE
        FE -.->|"/ai/health only"| AI
        BE -->|"AI_SERVICE_URL (private network)"| AI
        BE -->|"MONGO_URI (private network)"| DB
    end
    BE -->|"OAuth 2.0"| G["Google"]
    BE -->|"Request to Pay"| M["MTN MoMo API"]
    BE -->|"Collection API"| A["Airtel Money API"]
```

How to explain it:
- The browser talks to **one address** (the frontend). nginx inside the frontend container forwards `/api` to the backend over Railway's private network. That means first-party cookies, no CORS problems and ONE URL for the examiners.
- Only the **backend** talks to the database, the AI service, Google, MTN and Airtel. Secrets live only there (never in the frontend).
- The **AI service** is separate because it uses Python and TensorFlow, needs more memory, and can be scaled alone. It never touches the database.

## 2. Entity Relationship Diagram (MongoDB collections)

```mermaid
erDiagram
    USER ||--o{ PART : "sells"
    CATEGORY ||--o{ PART : "groups"
    PART ||--o{ COMPATIBILITY : "fits"
    VEHICLE ||--o{ COMPATIBILITY : "accepts"
    USER ||--o| CART : "owns"
    USER ||--o| WISHLIST : "owns"
    USER ||--o{ ORDER : "buys"
    USER ||--o{ ORDER : "fulfils as seller"
    ORDER ||--|{ ORDER_ITEM : "contains (embedded)"
    PART ||--o{ ORDER_ITEM : "snapshot of"
    PAYMENT }o--|{ ORDER : "pays (one checkout)"
    USER ||--o{ PAYMENT : "makes"
    USER ||--o{ REVIEW : "writes"
    PART ||--o{ REVIEW : "receives"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ IMAGE : "uploads"

    USER { string name string email string password_hash string googleId string role string language bool isActive }
    PART { object name_en_rw string category string oemNumber int price_RWF int stock string shop id seller id_array images float ratingAvg }
    VEHICLE { string make string model int yearFrom int yearTo string type }
    COMPATIBILITY { id part id vehicle }
    CATEGORY { string key object name_en_rw bool isActive }
    ORDER { string checkoutId id buyer id seller int totalAmount string status string paymentStatus array statusHistory string deliveryAddress }
    ORDER_ITEM { id part object name int price int quantity }
    PAYMENT { string checkoutId id_array orders string provider string phoneMasked int amount string status string providerRef string receiptNo }
    REVIEW { id part id buyer int rating string comment }
    NOTIFICATION { id user string type object message_en_rw bool read }
    CART { id user array items }
    WISHLIST { id user id_array parts }
    IMAGE { binary data string contentType id owner }
```

Key design points:
- **COMPATIBILITY** is the many-to-many link between PART and VEHICLE (the core of the project). It has a unique index on (part, vehicle) and an index on vehicle.
- **ORDER** is created per seller. A checkout with parts from 3 shops makes 3 orders with the same `checkoutId`, paid by ONE payment.
- **ORDER_ITEM** copies the name and price at purchase time, so old orders never change when a seller edits a part.
- All money is stored in **RWF** as whole numbers.

## 3. Use Case Diagram

```mermaid
flowchart LR
    Guest(["Guest"])
    Buyer(["Buyer"])
    Seller(["Seller"])
    Admin(["Admin"])
    subgraph SYS["AutoParts RW"]
        UC1(["Browse and search parts"])
        UC2(["Check compatibility: Make, Model, Year"])
        UC3(["Identify a part from a photo"])
        UC4(["Chat with PartBot (EN / RW)"])
        UC5(["Register / Log in (email or Google)"])
        UC6(["Manage cart and wishlist"])
        UC7(["Checkout and pay with MoMo / Airtel"])
        UC8(["Track orders and get notifications"])
        UC9(["Rate a purchased part"])
        UC10(["Manage my parts, photos and stock"])
        UC11(["Process orders: ship, deliver"])
        UC12(["View my sales"])
        UC13(["Manage users, products, orders"])
        UC14(["Manage categories"])
        UC15(["View analytics"])
    end
    Guest --- UC1 & UC2 & UC3 & UC4 & UC5
    Buyer --- UC1 & UC2 & UC3 & UC4 & UC6 & UC7 & UC8 & UC9
    Seller --- UC10 & UC11 & UC12
    Admin --- UC13 & UC14 & UC15
```

| Actor | What they can do |
|---|---|
| Guest | Browse, search, check compatibility, identify by photo, chat (no cart or tracking), register or log in |
| Buyer | Everything a guest can, plus cart, wishlist, checkout, mobile money payment, order tracking, notifications, reviews |
| Seller | Add, edit and delete own parts with photos and compatible vehicles; manage stock; see and process orders for own shop; see sales |
| Admin | Manage users (block, role), products, orders and categories; see analytics |

## 4. Folder structure

```
autoparts-rw/
├── frontend/                      React + Vite + Tailwind (JavaScript)
│   ├── Dockerfile, nginx.conf.template, security-headers.conf, railway.json
│   ├── docker-entrypoint.d/15-resolver.sh
│   └── src/ api/ components/ context/ i18n/(en.json, rw.json) pages/(seller, admin) utils/
├── backend/                       Node.js + Express (JavaScript)
│   ├── Dockerfile, railway.json
│   ├── tests/
│   └── src/ config/ models/ middleware/ controllers/ services/(payments) routes/ seed/ utils/
├── ai-service/                    Python + Flask
│   ├── Dockerfile, railway.json, requirements.txt
│   ├── app.py, image_service.py, embedders.py, build_index.py, evaluate.py
│   ├── chatbot/(nlu.py, knowledge.py)  data/(catalog.json, vehicles.json, index.npz)
│   └── reference_images/, test_images/, tests/
├── scripts/ smoke-test.sh, api-timing.sh
├── docs/                          design, deployment, tests, defense, checklist
└── railway.env.example            all variables for all services
```
