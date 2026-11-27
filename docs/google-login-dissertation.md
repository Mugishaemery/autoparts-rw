# Google Login (FR2): Sequence Diagram and Test Cases

## Sequence diagram (paste into https://mermaid.live to export PNG for Chapter 3)

```mermaid
sequenceDiagram
    actor U as User (Browser)
    participant F as Frontend (React, Railway)
    participant B as Backend (Express, Railway)
    participant G as Google OAuth 2.0
    participant D as MongoDB (Railway)

    U->>F: Tap "Continue with Google"
    F->>B: GET /api/auth/google
    B-->>U: Redirect to Google consent screen
    U->>G: Choose account and allow access
    G-->>B: GET /api/auth/google/callback?code=...
    B->>G: Exchange code for profile (Name, Email, Photo, Google ID)
    G-->>B: Verified profile
    B->>D: Find user by googleId or email
    alt User exists
        D-->>B: Existing user (link googleId if missing)
    else New user
        B->>D: Create user (role = Buyer, isOnboarded = false)
    end
    B->>B: Create JWT (1 day) + CSRF token
    B-->>U: Set httpOnly cookie + redirect to Frontend
    U->>F: Open / (existing) or /onboarding (new)
    F->>B: GET /api/auth/me (cookie)
    B-->>F: User + CSRF token
    opt First login only
        U->>F: Choose Role + Language
        F->>B: PATCH /api/auth/onboarding
        B->>D: Save role + language, isOnboarded = true
    end
```

## Test cases

| ID | TC-G1: First-time Google login |
|---|---|
| Objective | A new person can log in with Google and gets a Buyer account |
| Precondition | Google email `newuser@gmail.com` is NOT in the database |
| Steps | 1. Open /login. 2. Tap "Continue with Google". 3. Pick the Google account and allow. 4. Choose Role and Language on /onboarding. |
| Expected | User is created with role Buyer (then updated to the chosen role); JWT is in an httpOnly cookie; user lands on the home page; name and photo come from Google |
| Actual | (fill in during testing) |
| Status | Pass / Fail |

| ID | TC-G2: Existing user logs in with Google |
|---|---|
| Objective | Same email = same account (no duplicate) |
| Precondition | `user@gmail.com` already registered with email + password |
| Steps | 1. Open /login. 2. Tap "Continue with Google". 3. Choose `user@gmail.com`. |
| Expected | No new user is created; googleId is linked to the existing account; user goes straight to home (no onboarding); role stays unchanged |
| Actual | (fill in during testing) |
| Status | Pass / Fail |

## Google Cloud Console setup
1. console.cloud.google.com > APIs & Services > Credentials > Create OAuth client ID > Web application.
2. Authorized redirect URI: `https://<your-backend>.up.railway.app/api/auth/google/callback` (same as GOOGLE_CALLBACK_URL).
3. Authorized JavaScript origin: your frontend Railway URL.
4. Copy Client ID and Secret into the BACKEND service variables on Railway only.
