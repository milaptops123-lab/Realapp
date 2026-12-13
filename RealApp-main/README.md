# PrimeCommercial — Commercial Real Estate Marketplace

A full-stack commercial real estate marketplace built with **React + Vite** on the frontend and **Django + Django REST Framework** with **JWT authentication** on the backend.

## Features

### Public & Customers
- Browse verified, published commercial properties (shops, office spaces, warehouses, industrial properties, showrooms, commercial buildings, and commercial land) for **Sale** or **Rent**.
- Search and filter listings by keyword, category, transaction type, city, price range (₹), and built-up area (sq ft).
- View detailed property pages with image galleries, specifications, and amenities.
- Register and log in as a Customer.
- Submit property enquiries and request site visits through the platform.
- Track enquiry and scheduled visit statuses from `/customer/enquiries`.

### Property Owners
- Register as a Property Owner and submit account verification documents (business license, government ID, additional documents).
- Submit commercial property listings with multi-step details, amenities, and multiple photographs.
- Track submission approval status (`draft`, `pending`, `approved`, `published`, `rejected`, `unpublished`) and edit `draft`, `pending`, or `rejected` listings.

### Administrators
- Dedicated Admin Dashboard with property, enquiry, and user statistics.
- Review owner verification requests and approve or reject owner accounts.
- Review pending property submissions, approve/reject listings with reasons, publish/unpublish, feature listings, and update property availability.
- Manage users (customers, owners, active/inactive status).
- Manage customer enquiries, add internal notes, update enquiry statuses, and schedule/manage site visits.

### Core Business Rules
- **Mandatory Admin Approval:** Owners cannot publish properties directly; all submissions enter `pending` status until reviewed and published by an admin.
- **Owner Privacy:** Owner contact details (`email`, `phone`, `address`) are hidden from public and customer API responses.
- **Platform-Mediated Enquiries:** All customer enquiries and visit requests are routed to the platform/admin workflow.

---

## Tech Stack

- **Frontend:** React 18, Vite 5, React Router DOM 6, Axios, Bootstrap 5, Tailwind CSS 3, Lucide React, React Hot Toast
- **Backend:** Python, Django 5, Django REST Framework, SimpleJWT (with refresh token rotation & blacklisting), `django-filter`, `django-cors-headers`, `drf-spectacular`, Pillow
- **Database:** SQLite (development), PostgreSQL-ready via `DATABASE_URL`

---

## Project Structure

```text
commercial-real-estate/
├── backend/
│   ├── accounts/       # Custom User model, JWT auth, OwnerVerification
│   ├── config/         # Django settings, URLs, pagination, exception handler
│   ├── enquiries/      # PropertyEnquiry, PropertyVisit, EnquiryNote
│   ├── properties/     # Property, PropertyImage, Amenity, status history
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── public/         # Static SVG assets
    ├── src/
    │   ├── components/ # Reusable UI & layout components
    │   ├── context/    # AuthContext (JWT state & profile actions)
    │   ├── layouts/    # PublicLayout & DashboardLayout
    │   ├── pages/      # Public, Auth, Customer, Owner, and Admin pages
    │   ├── services/   # Axios client & API helpers
    │   └── styles/     # Tailwind & Bootstrap layered stylesheet
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## Getting Started

### Prerequisites
- **Python** 3.11+
- **Node.js** 18+ and **npm**

### 1. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:
- **Windows (CMD):** `venv\Scripts\activate.bat`
- **Windows (PowerShell):** `venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source venv/bin/activate`

Install dependencies and configure environment variables:

```bash
pip install -r requirements.txt
copy .env.example .env   # On macOS/Linux use: cp .env.example .env
```

Edit `backend/.env` and set a strong `SECRET_KEY` (and `DATABASE_URL` if using PostgreSQL).

Run migrations:

```bash
python manage.py migrate
```

Create an Admin user (note: `role='admin'` is required for the React Admin Dashboard):

```bash
python manage.py shell -c "from django.contrib.auth import get_user_model; U = get_user_model(); U.objects.create_superuser(username='admin', email='admin@example.com', password='ChangeMe123!', role='admin')"
```

Start the Django development server:

```bash
python manage.py runserver 8000
```

### 2. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

### 3. Open the Application
- **Marketplace UI:** `http://localhost:5173` *(Vite proxies `/api` and `/media` to `http://127.0.0.1:8000`)*
- **Swagger API Docs:** `http://127.0.0.1:8000/api/docs/`
- **ReDoc API Docs:** `http://127.0.0.1:8000/api/redoc/`
- **Django Admin:** `http://127.0.0.1:8000/admin/`

---

## Key API Endpoints

| Area | Endpoints |
| :--- | :--- |
| **Authentication** | `POST /api/auth/register/`, `POST /api/auth/login/`, `POST /api/auth/logout/`, `POST /api/auth/refresh/`, `GET /api/auth/me/` |
| **Users & Verifications** | `GET /api/users/`, `PATCH /api/users/profile/`, `POST /api/users/change_password/`, `POST /api/users/{id}/toggle_active/`, `/api/verifications/` |
| **Properties** | `GET/POST /api/properties/`, `GET/PATCH/DELETE /api/properties/{id}/`, `POST /api/properties/{id}/admin_action/`, `GET /api/properties/pending_approvals/`, `GET /api/properties/statistics/`, `/api/properties/images/`, `/api/properties/amenities/` |
| **Enquiries & Visits** | `GET/POST /api/enquiries/`, `GET/PATCH /api/enquiries/{id}/`, `GET /api/enquiries/statistics/`, `/api/enquiries/visits/`, `/api/enquiries/{id}/notes/` |

---

## Production Build

```bash
cd frontend
npm run build
```

For production backend deployment, set `DEBUG=False`, configure `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, and `DATABASE_URL` in `.env`, and run Django via `gunicorn config.wsgi:application`.
