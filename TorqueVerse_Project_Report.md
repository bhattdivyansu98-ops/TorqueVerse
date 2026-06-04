# TorqueVerse Project Report (Web App)

**Project Type:** Vehicle booking & receipt portal (Frontend + Backend)  
**Target Platforms:** Web (React), Local API (Flask)  
**Primary Features:** Vehicle catalog, wishlist, test-drive token booking flow, UPI QR generation, receipt generation & viewing.

---

## Table of Contents
1. Abstract
2. Introduction
3. Problem Statement & Motivation
4. System Overview
5. Tech Stack and Why It Was Chosen
6. High-Level Architecture
7. Backend (Flask + SQLite + SQLAlchemy)
8. Backend Data Model (Models and Relationships)
9. Backend Routes (API Endpoints)
10. Payment & Receipt Generation (UPI QR Logic)
11. Database Seeding and Schema Evolution
12. Frontend (React + Vite)
13. Frontend Routing and Session Handling
14. UI Modules / Pages
15. Frontend Payment + Booking Flow
16. Receipts and Booking Display
17. State Management Strategy (localStorage)
18. Security Considerations
19. Performance Considerations
20. Error Handling Strategy
21. Testing Approach (Manual)
22. Limitations and Future Improvements
23. Conclusion
24. Appendix A: File Map (Where Everything Lives)
25. Appendix B: Suggested Manual Test Cases

---

## 1. Abstract
TorqueVerse is a full-stack web application that simulates a vehicle booking experience. The system provides an interactive catalog of vehicles, a wishlist feature for shortlisting models, and a booking flow that uses UPI-style QR payments. After a successful “payment confirmation” (simulated by user action in the UI), the backend stores booking data and generates a receipt payload that the frontend can later display.

The backend is built using **Flask**, with data persistence handled by **SQLite** and object mapping via **SQLAlchemy**. Passwords are hashed using **Werkzeug security utilities**, and the application enables cross-origin requests through **Flask-CORS**. The payment experience is handled by building a UPI payment URI and then generating a QR image using an external QR service.

The frontend is built using **React** and **Vite**, and it uses **React Router** for navigation between pages such as login, registration, wishlist, bookings, and receipts. The frontend maintains a local session snapshot using **localStorage** and fetches product and booking information from the backend.

---

## 2. Introduction
A vehicle booking portal typically includes multiple concerns: vehicle discovery, user identity and authentication, payment initiation, booking persistence, and post-payment receipts. TorqueVerse implements these concerns in a simplified but complete way suitable for learning, demonstrations, and project submission.

This report documents “each and everything” about the project at the level of:
- What the project components are
- Why they are used
- How the components interact
- What data is stored and how it flows
- How users experience the application
- What limitations exist in the current implementation

---

## 3. Problem Statement & Motivation
### 3.1 The booking complexity problem
Users generally need an easy workflow to:
- Browse vehicles
- Save interest (wishlist)
- Book a test drive (often through token-based payment)
- Generate a receipt after payment
- View receipts later

From a developer perspective, implementing this requires coordinating UI state, backend endpoints, database persistence, and payment-like flows.

### 3.2 Why TorqueVerse exists
TorqueVerse is designed to:
- Provide a realistic “catalog → booking → receipt” user journey
- Demonstrate how a backend API can support a modern frontend
- Show how QR-based payment links can be integrated (even in simulated form)
- Illustrate data modeling and persistence using SQLAlchemy

---

## 4. System Overview
At runtime, TorqueVerse consists of two parts:

### 4.1 Frontend (React)
- Displays vehicle catalog
- Allows searching and category filtering
- Provides wishlist toggling
- On booking initiation, opens a modal for payment
- Generates UPI QR via backend response
- After user confirms payment, calls backend booking endpoint
- Displays bookings in a cart-like list
- Displays receipts (including QR) in a dedicated page

### 4.2 Backend (Flask)
- Handles authentication (register/login)
- Serves product catalog
- Initiates a payment by generating a UPI URI and QR link
- Creates booking records in SQLite
- Returns bookings for a specific user

---

## 5. Tech Stack and Why It Was Chosen
### 5.1 React (Frontend)
React is chosen for:
- Component-based UI design
- Easy state handling and UI re-rendering
- Rich ecosystem for routing, HTTP requests, and UI patterns

### 5.2 Vite (Frontend Build Tool)
Vite is chosen for:
- Fast dev server start
- Modern module-based development
- Efficient builds for React projects

### 5.3 Flask (Backend)
Flask is chosen for:
- Lightweight API development
- Clear route-based structure
- Easy integration with SQLAlchemy
- Simple local execution for demos and learning

### 5.4 SQLite (Database)
SQLite is chosen for:
- Minimal setup
- File-based storage suitable for a student project
- Great developer experience without installing a DB server

### 5.5 SQLAlchemy (ORM)
SQLAlchemy is chosen for:
- Mapping Python models to database tables
- Simplifying CRUD operations
- Providing a clear domain model (User/Product/Booking)

### 5.6 Flask-CORS
CORS is required because:
- Frontend runs in the browser at a different origin (port) than backend
- Requests must be allowed cross-origin for smooth API calls

### 5.7 Werkzeug password hashing
Instead of storing raw passwords, the project hashes passwords using Werkzeug security utilities:
- Prevents plain-text credential storage
- Allows safe password verification during login

### 5.8 Axios
Axios is used because it provides:
- Promise-based HTTP calls
- Easy parameter passing and JSON request/response handling

---

## 6. High-Level Architecture
### 6.1 Architectural flow
1. User registers or logs in
2. Frontend fetches vehicle catalog from `/api/products`
3. User opens a vehicle details modal
4. User chooses booking type (token vs purchase) and payment method (UPI)
5. Frontend calls `/api/pay` to generate UPI QR payload
6. User scans QR and checks “I have paid” checkbox
7. Frontend calls `/api/book` to persist booking + receipt
8. Frontend stores bookings locally and renders them on Cart/Receipt pages

### 6.2 Data flow summary
- **User** data is validated and stored in SQLite
- **Product** catalog is served from SQLite
- **Booking** data stores user_id, product_id, transaction_id, amount, and a receipt JSON
- Frontend maps booking fields into UI components

---

## 7. Backend (Flask + SQLite + SQLAlchemy)
### 7.1 Application initialization
The backend uses:
- `app = Flask(__name__)`
- `CORS(app)` to allow requests from the frontend
- `SQLAlchemy(app)` configured with a file-based SQLite database URI

### 7.2 Database path resolution
The project sets `BASE_DIR` from the backend directory and builds the SQLite URI:
- This ensures the DB file is consistently located relative to the backend folder.

### 7.3 Why ensure_schema exists
The application includes `ensure_schema()` which checks and applies missing columns using:
- SQLite’s `PRAGMA table_info(table_name)`
- `ALTER TABLE` when a column is missing

This is useful when:
- The project evolves over time
- Earlier DB versions exist locally but the Python models changed

So the backend can adapt rather than requiring manual migrations.

---

## 8. Backend Data Model (Models and Relationships)
The backend defines three primary SQLAlchemy models:

### 8.1 User model
Fields:
- `id`: primary key
- `name`: required
- `email`: unique identifier
- `password`: hashed password string
- `phone_number`: required

**Why these fields:**
- Email is used to locate user records during login and payment flows.
- Phone number is treated as a second factor validation during login and is required during booking operations.

### 8.2 Product model
Fields:
- `id`: primary key
- `name`: required
- `price`: integer price
- `category`: such as Sedan, EVs, etc.
- `image`: external image URL
- `description`: text description
- `rating`: default value

**Why store image/description:**
- Frontend directly renders product cards and modal details from API response.

### 8.3 Booking model
Fields:
- `id`: primary key
- `user_id`: foreign key referencing `user.id`
- `product_id`: foreign key referencing `product.id`
- `phone_number`: stored for receipt display consistency
- `payment_method`: currently default `UPI`
- `transaction_id`: unique booking payment reference
- `amount`: amount paid (₹20 token or full purchase price)
- `token_amount`: stored fixed token amount (default 20)
- `booking_type`: `Test Drive` or `Purchase`
- `status`: default `Confirmed`
- `booking_date`: stored datetime
- `receipt`: JSON stored as text

**Why store receipt as JSON string:**
- It preserves all receipt display fields in one column.
- It allows the receipt payload to expand without immediate table schema changes.

---

## 9. Backend Routes (API Endpoints)
### 9.1 POST `/api/register`
**Purpose:** Create a new user record.

**Key steps:**
1. Extract `name`, `email`, `password`, `phone` from JSON body
2. Validate required fields and phone length
3. Check whether email already exists
4. Hash password using `generate_password_hash`
5. Save new user in DB
6. Return success and user object

**Why hashing:**
- Prevents storing sensitive data in plain form.

### 9.2 POST `/api/login`
**Purpose:** Authenticate a user.

**Key steps:**
1. Extract email, password, phone
2. Validate required fields
3. Find user by email
4. Check password hash and verify phone number matches
5. Return user identity for frontend session storage

**Why phone verification:**
- This prevents a scenario where email alone is enough to login.

### 9.3 GET `/api/products`
**Purpose:** Fetch all vehicles for the showroom.

**Key steps:**
1. `Product.query.all()`
2. Return an array of product fields

### 9.4 POST `/api/pay`
**Purpose:** Generate UPI QR payload.

**Inputs:**
- `email`, `phone`, `productId`
- optional `paymentMethod` (default UPI)
- optional `paymentType` (default token)

**Key steps:**
1. Validate UPI-only mode
2. Validate user by email and phone match
3. Validate product existence
4. Determine amount and purpose:
   - token → ₹20 and purpose `Test+Drive+Token`
   - purchase → product price and purpose `Car+Purchase+Payment`
5. Generate `transaction_id` as `TVxxxxx`
6. Build `upi_uri` as a UPI deep link.
7. Build `qr_url` using `api.qrserver.com`.
8. Return everything the frontend needs to display payment QR.

**Why QR server API:**
- It avoids implementing QR encoding logic from scratch.

### 9.5 POST `/api/book`
**Purpose:** Persist booking and create the receipt record.

**Inputs:**
- email, phone, productId, paymentMethod, paymentType, transactionId

**Key steps:**
1. Validate required inputs
2. Validate user and product match
3. Validate UPI booking
4. Determine booking details and amount:
   - token → booking type `Test Drive`, amount token_amount
   - purchase → booking type `Purchase`, amount product price
5. Rebuild the UPI URI for reference inside receipt
6. Generate a `receipt` dictionary containing:
   - receiptNumber (transaction id)
   - date/time strings
   - carName
   - bookingType
   - amounts and tokenAmount
   - delivery estimate text
   - phone
   - upiUri and qrUrl
   - note
7. Create `Booking` record with receipt JSON stored as string
8. Return booking payload and receipt details

**Important note (current design):**
- The backend does not verify real payment. Instead, frontend confirmation triggers booking creation.
- The system assumes payment was performed when the user confirms in the UI.

### 9.6 GET `/api/bookings`
**Purpose:** Retrieve bookings for logged-in user.

**Inputs:**
- email and phone as query parameters

**Key steps:**
1. Validate inputs
2. Validate user email and phone
3. Fetch `Booking` rows for the user
4. For each booking:
   - Load receipt JSON if stored
   - Build `receipt_payload` fields with fallbacks
5. Return an array of booking objects with receipt payload

---

## 10. Payment & Receipt Generation (UPI QR Logic)
### 10.1 Why UPI deep links
UPI deep links allow mobile UPI apps to:
- pre-fill payee information
- pre-fill amount
- generate transaction reference
- open in payment flow directly

The backend uses a URI format:
- `upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...&tr=...`

### 10.2 Why quote_plus
Deep links contain special characters; encoding ensures:
- safer inclusion into URL query params
- correct QR generation

### 10.3 Receipt JSON design
The receipt JSON includes:
- `receiptNumber`
- `date` and `time`
- `carName`
- `bookingType`
- `amountPaid` and `tokenAmount`
- `deliveryEstimate`
- `phone`
- `upiUri` and `qrUrl`
- `note`

This structure matches how the frontend reads receipt fields.

---

## 11. Database Seeding and Schema Evolution
### 11.1 Seeding (`init_database`)
The backend seeds default product catalog on first run (via `db.create_all()` and then adding default products).

**Why a seed function exists:**
- To avoid manual inserts during demo.
- To guarantee the app has a vehicle catalog immediately.

### 11.2 Idempotent seed behavior
The seed logic checks existing products by name:
- if a product exists, update fields
- else insert new

This prevents duplicate entries across runs.

### 11.3 Schema evolution (`ensure_schema`, `init_database`)
The backend checks table columns and adds missing columns.

**Why this matters:**
- Local DB files can persist even after code changes.
- Without migration logic, app would break when new fields are required.

---

## 12. Frontend (React + Vite)
### 12.1 Project purpose
The frontend is responsible for the interactive user experience:
- browsing
- selecting a model
- wishlist management
- initiating payment
- confirming payment
- booking creation
- viewing bookings and receipts

### 12.2 React Router
Navigation is implemented with `BrowserRouter` and `Routes`.

Routes include:
- `/` → Home showroom (requires user)
- `/login` → Login page
- `/register` → Register page
- `/wishlist` → Wishlist page (requires user)
- `/cart` → Cart/Bookings page (requires user)
- `/receipts` → Receipts page (requires user)

### 12.3 localStorage session strategy
`App.jsx` stores:
- `user` object
- `wishlist` array
- `bookings` array

**Why localStorage:**
- It provides persistence across page refresh.
- It avoids building a full auth-token system in this version.

**Tradeoff:**
- localStorage is not secure for production-grade auth.

---

## 13. Frontend Routing and Session Handling
### 13.1 App component behavior
`App.jsx`:
- initializes state from localStorage
- keeps state synced back to localStorage on changes
- enforces route protection by redirecting to login when user is null

---

## 14. UI Modules / Pages
### 14.1 Home page (`Home.jsx`)
Home is the main discovery page.

Key responsibilities:
1. Fetch products from backend via axios
2. Display category filter chips
3. Display searchable catalog grid
4. Provide wishlist toggle on each card
5. Provide “View Details & Book” to open car modal
6. Inside modal, allow paymentType and paymentMethod selection
7. Initiate payment by calling `/api/pay`
8. Display payment QR modal
9. After user confirms, call `/api/book`
10. Show a receipt banner on successful booking

#### Search and filtering logic
Home uses:
- `search` state string
- `category` state
- `filteredCars` computed via filtering.

**Why this approach:**
- Keeps UI responsive and simple without introducing external state libraries.

#### Wishlist toggling
`toggleWishlist(car)`:
- checks if car.id exists in wishlist
- add or remove accordingly.

**Why local wishlist:**
- It’s session-based and does not require backend persistence for this project stage.

#### Car details modal
- When selectedCar is non-null, show modal overlay.
- The description is split by `|` to create spec chips.

#### Payment modal
- When paymentSession exists, show modal overlay.
- backend returns `qrUrl`, `upiUri`, amount, transactionId.
- user confirms by checking a checkbox.
- booking confirmation triggers booking API.

### 14.2 Login page (`Login.jsx`)
Login provides both:
- login mode
- register mode (toggle)

**Why combine these:**
- simpler UX for demo
- less code duplication

It submits to:
- `/api/login` when not registering
- `/api/register` when registering

On success:
- stores returned user in localStorage
- sets user state in App.jsx
- navigates to `/`

### 14.3 Register page (`Register.jsx`)
This page is an alternative registration UI.
It posts to `/api/register`.

### 14.4 Wishlist page (`WishlistPage.jsx`)
- Renders wishlist items in a grid.
- Provides Remove button per item.

### 14.5 Cart page (`CartPage.jsx`)
- Displays active test drive appointments.
- Booking object includes:
  - status
  - carName
  - location
  - bookingType
  - tokenAmount
  - date and time
- “View Receipt” link routes to `/receipts`.

### 14.6 Receipt page (`ReceiptPage.jsx`)
- Shows receipt cards for each booking.
- Receipt fields are pulled from `booking.receipt` if present.
- If QR exists (`receipt.qrUrl`), it renders the QR image.

---

## 15. Frontend Payment + Booking Flow
### 15.1 Why payment flow is two-step
The flow is:
1. Generate payment QR via `/api/pay`
2. Confirm booking via `/api/book`

This design is effective because it decouples:
- QR generation logic
- booking persistence logic

### 15.2 Checkbox confirmation
The frontend uses `paidConfirmed` state.
- User must check the box to proceed

**Why:**
- Provides an explicit user confirmation step
- Mimics “payment completed” in the absence of payment webhook verification

---

## 16. Receipts and Booking Display
### 16.1 Booking objects
When booking is created successfully, frontend pushes booking into `bookings` state.

The UI then uses that stored booking object:
- Cart page displays scheduling and amounts
- Receipt page displays receipt details and QR if available

### 16.2 Fallback handling
Receipt rendering includes fallbacks such as:
- receipt field values vs booking-level fields
- default values if some fields are missing

---

## 17. State Management Strategy (localStorage)
### 17.1 Why localStorage is used
- The application maintains an app-like feel
- Refresh does not lose user context and previously fetched bookings

### 17.2 What it means for production
localStorage should be replaced with:
- secure sessions (httpOnly cookies)
- JWT tokens with proper expiry and storage strategy

---

## 18. Security Considerations
### 18.1 Password hashing
Backend uses hashed passwords:
- `generate_password_hash` on register
- `check_password_hash` on login

This prevents plain-text password storage.

### 18.2 Validation
Backend validates:
- required fields
- phone number length
- existence of user and product

### 18.3 Payment verification limitation
Currently:
- the system does not verify actual UPI payment completion
- it trusts the frontend checkbox confirmation

In real systems, you would implement:
- payment gateway webhooks
- transaction verification with payment provider APIs

---

## 19. Performance Considerations
### 19.1 Filtering approach
Home filters cars in-memory after fetching.
This is fast for small to medium product catalogs.

### 19.2 Minimal API calls
- `/api/products` called once on Home mount
- `/api/bookings` called when user changes

### 19.3 QR generation overhead
QR generation uses a remote QR service.
This can introduce network latency, but it avoids CPU work in backend.

---

## 20. Error Handling Strategy
### 20.1 Frontend errors
- axios calls show alert messages and console errors
- payment modal handles errors during booking confirmation

### 20.2 Backend errors
- backend returns JSON messages with HTTP status codes
- database operations use rollback on exception

---

## 21. Testing Approach (Manual)
Because this project is small and uses local endpoints, manual testing is appropriate.

A recommended test plan is included in Appendix B.

---

## 22. Limitations and Future Improvements
### 22.1 Payment verification
Current: simulated payment confirmation.  
Future: integrate actual payment verification.

### 22.2 Authentication improvement
Current: user session stored in localStorage.  
Future: secure tokens/cookies.

### 22.3 Wishlist persistence
Current: wishlist stored only in the browser session state.  
Future: store wishlist in DB keyed by user.

### 22.4 Schema migrations
Current: schema evolves using dynamic ALTER TABLE logic.  
Future: use Flask-Migrate / Alembic.

---

## 23. Conclusion
TorqueVerse demonstrates a complete vehicle catalog, wishlist, and token-based booking flow using a Flask backend and a React frontend. The project includes authentication, database persistence, QR payment simulation using UPI deep links, receipt generation, and UI pages for viewing bookings and receipts.

This report has documented the design decisions, implementation details, and how the components work together.

---

## 24. Appendix A: File Map (Where Everything Lives)
### Backend
- `backend/app.py`
  - Flask app, routes, models, schema evolution, seed catalog, UPI QR logic
- `backend/models.py`
  - SQLAlchemy model definitions (note: current backend/app.py also defines models directly)
- `backend/seed_products.py`
  - Seed logic (if used; catalog is implemented in app.py in current view)
- `backend/torqueverse.db` and `backend/instance/torqueverse.db`
  - SQLite database files

### Frontend
- `frontend/src/App.jsx`
  - Routes and localStorage state synchronization
- `frontend/src/main.jsx`
  - React root render
- `frontend/src/pages/Home.jsx`
  - Catalog, filtering, wishlist, payment modal, booking modal
- `frontend/src/pages/Login.jsx`
  - Auth page with login/register toggle
- `frontend/src/pages/Register.jsx`
  - Separate registration page
- `frontend/src/pages/WishlistPage.jsx`
  - Wishlist UI
- `frontend/src/pages/CartPage.jsx`
  - Bookings UI
- `frontend/src/pages/ReceiptPage.jsx`
  - Receipts UI

---

## 25. Appendix B: Suggested Manual Test Cases
1. Register new user
   - Verify validation errors for missing fields
   - Verify duplicate email rejection
2. Login
   - Verify password mismatch rejection
   - Verify phone mismatch rejection
3. Load Home showroom
   - Verify products appear
4. Search and filter
   - Verify category filter changes results
   - Verify search matches car names
5. Wishlist
   - Toggle wishlist for a car
   - Verify count changes in navbar
6. Payment QR generation
   - Select a car → token booking
   - Verify QR and transactionId appear
7. Booking confirmation
   - Without checkbox: ensure booking is blocked
   - With checkbox: verify `/api/book` creates booking
8. Bookings list
   - Verify cart page shows bookings
9. Receipts page
   - Verify receipts render and show QR if available

---

> Note: This Markdown report is written to be converted to PDF.
> The environment tool-chain currently fails command chaining (&&), so I will export to PDF once a working conversion method is available.

