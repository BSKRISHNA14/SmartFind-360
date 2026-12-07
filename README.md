# 🔎 SmartFind 360

**An Intelligent Lost & Found Network** — helping users report, match, verify, and recover lost belongings safely.

---

## ✨ Key Features

- **Clean Authentication:** Secure **Sign In** and **Sign Up** powered by JWT (`jsonwebtoken`) and `bcryptjs` password hashing.
- **Lost & Found Reporting:** Multi-step reporting with photo uploads (`Multer`), interactive map pinning (`Leaflet`), and voice-assisted description parsing.
- **Intelligent Matching Engine:** Automatically scores lost vs. found items across multiple factors:
  - Category match (**15%**)
  - Description & identifying features similarity via Jaccard token matching (**20%**)
  - GPS distance proximity via Haversine formula (**15%**)
  - Time proximity (**10%**)
  - Brand & color match (**15%**)
  - Image similarity profile (**25%**)
- **Ownership Verification & Claims:** Structured claim submission with verification answers and item status history tracking.
- **Privacy-First In-App Chat:** Contact request approval workflow and consent-based phone number sharing before exchanging contact details.
- **Search & Interactive Map:** Filter reported items by keyword, category, color, brand, and location.

---

## 🛠️ Tech Stack

- **Frontend:** React, Vite, Leaflet, Lucide React, CSS
- **Backend:** Node.js, Express.js, JWT, bcryptjs, Multer
- **Database:** Local JSON persistence (`backend/db.js`)

---

## 📁 Project Structure

```text
SmartFind-360/
├── backend/          # Express API, matching engine, auth, routes & uploads
├── frontend/         # React + Vite web application
├── start.js          # Launches both backend and frontend dev servers
└── package.json      # Root scripts
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) installed on your machine

### Installation & Running Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/BSKRISHNA14/SmartFind-360.git
   cd SmartFind-360
   ```

2. **Install dependencies (root, backend, and frontend)**
   ```bash
   npm run install:all
   ```

3. **Start both servers**
   ```bash
   node start.js
   ```

4. **Open the app**
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
