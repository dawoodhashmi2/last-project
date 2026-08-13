# Hotel Booking System (MERN Stack)

A full-stack hotel booking platform for **Tourists**, **Hotel Owners** and **Administrators**.

## Tech Stack
- **Frontend:** React.js (JavaScript, no TypeScript) · React Router · Axios · Bootstrap 5 · Vite
- **Backend:** Node.js · Express.js · JWT · Bcrypt
- **Database:** MongoDB · Mongoose

## Project Structure
```
hotel-booking-system/
├── backend/            # Express REST API
│   ├── config/db.js
│   ├── models/         # User, Hotel, Room, Booking, Review, Wishlist, Notification
│   ├── middleware/     # JWT auth + role authorization, error handling
│   ├── routes/         # auth, hotels, rooms, bookings, reviews, wishlist, notifications, admin
│   ├── seed.js         # sample data
│   └── server.js
└── frontend/           # React app (Vite)
    └── src/
        ├── api/axios.js
        ├── context/AuthContext.jsx
        ├── components/  # Navbar, Footer, HotelCard, ProtectedRoute, Loader
        └── pages/       # Home, Hotels, HotelDetails, Login, Register,
                         # TouristDashboard, BookingForm, BookingHistory,
                         # Wishlist, Notifications, OwnerDashboard, AdminDashboard
```

## Setup

### 1. Requirements
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env      # edit MONGO_URI / JWT_SECRET if needed
npm run seed              # optional: sample hotels, rooms and users
npm run dev               # http://localhost:5000
```

### 3. Frontend
```bash
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev               # http://localhost:5173
```

### Demo accounts (after `npm run seed`)
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@hotel.com | 123456 |
| Owner | owner@hotel.com | 123456 |
| Tourist | tourist@hotel.com | 123456 |

## Features
**Tourist:** register/login, hotel listing, search & filters, hotel details, room booking, booking history, cancel booking, wishlist, reviews, notifications.

**Hotel Owner:** add/edit/delete hotels, room management, accept/reject bookings, revenue overview.

**Admin:** user management (block/delete), hotel verification, all bookings, reports & analytics dashboard.

## API Modules
| Module | Base route |
|--------|-----------|
| Auth | `/api/auth` — register, login, me |
| Hotels | `/api/hotels` — CRUD, search, verify |
| Rooms | `/api/rooms` — add, update, delete |
| Bookings | `/api/bookings` — book, status, cancel, history |
| Reviews | `/api/reviews` — add, fetch, delete |
| Wishlist | `/api/wishlist` — save, list, remove |
| Notifications | `/api/notifications` — list, read, clear |
| Admin | `/api/admin` — users, hotels, reports |

## Deployment
- **Frontend:** Vercel (build `npm run build`, output `dist`)
- **Backend:** Render (start command `npm start`, add env vars)
- **Database:** MongoDB Atlas

---

## Setup (updated)

```bash
# backend
cd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, ADMIN_* values
npm install
npm run seed              # optional demo data
npm run create-admin      # creates the admin account from ADMIN_* in .env
npm run dev

# frontend
cd ../frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

### Security notes
- Public registration accepts **tourist** and **owner** only. Admin accounts are
  created with `npm run create-admin` or by an existing admin via
  `POST /api/admin/users`.
- No credentials live in the repository: `.env` is git-ignored and only
  `.env.example` (variable names) is committed.
- Every admin/owner endpoint is protected by JWT auth **and** role +
  ownership checks on the server; frontend route guards are only cosmetic.
- Helmet, CORS allow-list, rate limiting (stricter on `/api/auth`),
  request sanitisation, ObjectId validation and a global error handler are
  applied in `backend/server.js`.

### Availability engine
Bookings are validated entirely on the server (`backend/services/availability.js`):
date sanity, past dates, room capacity, hotel/room relationship, hotel approval
status, and an overlap query against every `pending`/`confirmed`/`completed`
booking. Cancelled and rejected bookings free their dates immediately.

### Paginated APIs
List endpoints return `{ items, page, limit, total, totalPages }`. The frontend
axios interceptor exposes this to components as an array with `page`,
`total` and `totalPages` attached.
