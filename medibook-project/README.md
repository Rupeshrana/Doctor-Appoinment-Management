# 🏥 MediBook — Doctor Appointment Management System

A full-stack doctor appointment booking system built with HTML, CSS, Vanilla JS, Node.js, Express, and MongoDB — with an AI-powered symptom checker using Google Gemini.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (JSON Web Tokens) |
| AI | Google Gemini API |
| Email | Nodemailer + node-cron |

---

## Project Structure

```
doctor-appointment-system/
├── backend/
│   ├── config/db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   ├── appointmentController.js
│   │   └── aiController.js
│   ├── middleware/authMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   ├── appointmentRoutes.js
│   │   └── aiRoutes.js
│   ├── utils/emailSender.js
│   ├── seed.js
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── index.html
    ├── login.html
    ├── register.html
    ├── patient/
    │   ├── dashboard.html
    │   ├── book-appointment.html
    │   └── my-appointments.html
    ├── doctor/
    │   ├── dashboard.html
    │   └── schedule.html
    ├── admin/
    │   ├── dashboard.html
    │   └── manage-doctors.html
    ├── css/style.css
    └── js/api.js
```

---

## Prerequisites

- Node.js v18+
- MongoDB (local or MongoDB Atlas)
- Google Gemini API key (free at https://aistudio.google.com)
- Gmail account for email reminders

---

## Setup Instructions

### 1. Clone and install backend dependencies

```bash
cd backend
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:
- `MONGO_URI` — your MongoDB connection string
- `JWT_SECRET` — any long random string
- `GEMINI_API_KEY` — from Google AI Studio
- `EMAIL_USER`, `EMAIL_PASS` — Gmail + App Password (not regular password)

### 3. Seed the database

```bash
npm run seed
```

This creates:
- 1 admin account: `admin@clinic.com / admin123`
- 1 patient: `patient@clinic.com / patient123`
- 3 doctors (password: `doctor123`)

### 4. Start the backend

```bash
npm run dev   # development (with nodemon)
# or
npm start     # production
```

Server runs on `http://localhost:5000`

### 5. Serve the frontend

```bash
# Any static file server works. Example with npx:
cd frontend
npx serve .
# or open index.html directly in browser
```

---

## API Reference

### Auth
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /api/auth/register | Public | Register as patient |
| POST | /api/auth/login | Public | Login |
| GET | /api/auth/me | Protected | Get current user |

### Doctors
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| GET | /api/doctors | Public | List all doctors (filterable) |
| GET | /api/doctors/:id | Public | Get single doctor |
| POST | /api/doctors | Admin | Create doctor |
| PUT | /api/doctors/:id | Admin | Update doctor |
| DELETE | /api/doctors/:id | Admin | Remove doctor |
| PUT | /api/doctors/slots/update | Doctor | Update own slots |

### Appointments
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /api/appointments | Patient | Book appointment |
| GET | /api/appointments/my | Patient | Get own appointments |
| DELETE | /api/appointments/:id | Patient | Cancel appointment |
| GET | /api/appointments/doctor | Doctor | Get own schedule |
| PUT | /api/appointments/:id/status | Doctor | Confirm/cancel/complete |
| GET | /api/appointments/all | Admin | All appointments |
| GET | /api/appointments/stats | Admin | Dashboard stats |

### AI
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /api/ai/symptom-check | Patient | Get AI specialist recommendation |

---

## Features by Role

### 👤 Patient
- Register and login
- Search doctors by name or specialization
- Book appointments with available time slots
- Cancel pending/confirmed appointments
- View appointment history with status
- AI symptom checker chatbot
- Email confirmation on booking

### 👨‍⚕️ Doctor
- Login (created by admin)
- View and manage appointment requests
- Accept, reject, or mark appointments complete
- Set weekly availability slots

### 🔐 Admin
- Full dashboard with stats
- Add, edit, remove doctor profiles
- View all appointments across the system

---

## Email Setup (Gmail)

1. Enable 2-Factor Authentication on your Gmail
2. Go to Google Account → Security → App Passwords
3. Generate an "App Password" for "Mail"
4. Use that 16-character password as `EMAIL_PASS` in `.env`

---

## Environment Variables Reference

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/doctor-appointment
JWT_SECRET=your-long-random-secret
JWT_EXPIRE=7d
GEMINI_API_KEY=AIza...
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=xxxx xxxx xxxx xxxx
EMAIL_FROM=MediBook <your@gmail.com>
FRONTEND_URL=http://localhost:3000
```
