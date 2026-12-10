# CampusCrave — Smart College Canteen Ordering System

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit%20App-brightgreen?style=for-the-badge)](https://smart-college-canteen-ordering-syst.vercel.app)

**Live Demo:** [https://smart-college-canteen-ordering-syst.vercel.app](https://smart-college-canteen-ordering-syst.vercel.app)

---

## Overview

**CampusCrave** is a full-stack college canteen ordering system demo designed to streamline campus food pickup. Students can browse the menu, customize orders, apply promo codes, and track order progress in real time. Kitchen staff can manage the live order queue, while administrators oversee menu availability, order monitoring, and student account support.

The repository includes both a **browser-based web application** backed by a Node.js server and a standalone **Java command-line (CLI) canteen program**.

---

## Live Demo

- **Web App (Vercel):** [https://smart-college-canteen-ordering-syst.vercel.app](https://smart-college-canteen-ordering-syst.vercel.app)

> **Note:** Checkout is simulated for demonstration purposes only—no payment details are collected and no real transactions are processed.

---

## Tech Stack

- **Frontend:** HTML5, CSS3 (`styles.css`, `admin.css`), Vanilla JavaScript (`app.js`)
- **Backend:** Node.js (18+), custom HTTP server (`server.js`)
- **Security & Auth:** `HttpOnly` & `SameSite` cookie sessions (8-hour expiry), rate-limited sign-in attempts, salted `scrypt` password hashing
- **CLI Application:** Java (`SmartCanteen.java` / JDK)
- **Deployment:** Vercel (Live Demo) & Render (`render.yaml` Blueprint)

---

## Key Features

- **Student Portal:** Account registration and sign-in, menu search and category filtering, shopping cart, coupon support, pickup time scheduling, and live order status tracking.
- **Staff Kitchen Queue:** Dedicated staff sign-in to view incoming orders and update preparation/pickup statuses.
- **Admin Dashboard:** Centralized order monitoring, menu item availability toggles, and student password resets.
- **Simulated Checkout:** Safe demo checkout flow with no payment collection or processing.
- **Java Console Version:** Standalone CLI app featuring a sample menu, shopping cart, `CAMPUS10` discount code, and formatted receipt output.

---

## Local Setup

### 1. Web Application (Node.js 18+)

In **Windows PowerShell**, open the project folder, configure separate admin and staff credentials, and start the server:

```powershell
$securePassword = Read-Host "Admin password (8+ characters)" -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$staffUsername = Read-Host "Staff username"
$secureStaffPassword = Read-Host "Staff password (8+ characters)" -AsSecureString
$staffPasswordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureStaffPassword)
try {
  $env:CANTEEN_ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  $env:CANTEEN_STAFF_USERNAME = $staffUsername
  $env:CANTEEN_STAFF_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($staffPasswordPointer)
  npm start
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($staffPasswordPointer)
  Remove-Item Env:CANTEEN_ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:CANTEEN_STAFF_USERNAME -ErrorAction SilentlyContinue
  Remove-Item Env:CANTEEN_STAFF_PASSWORD -ErrorAction SilentlyContinue
  Remove-Variable securePassword, passwordPointer, staffUsername, secureStaffPassword, staffPasswordPointer -ErrorAction SilentlyContinue
}
```

Once running, open <http://127.0.0.1:3000> in your browser. Keep the server running while using the app.

> **Important:** Do not open `index.html` directly via `file://`; admin sign-in and order management require the Node.js server.

#### VS Code Alternative

1. Open **Run and Debug** in VS Code and select **Start Canteen Server**.
2. Enter separate admin and staff credentials when prompted.
3. Select **Open Local Canteen** to launch the app.

The server listens on the local machine by default. Staff and admin sessions use `HttpOnly`, `SameSite` cookies that expire after eight hours, and failed sign-in attempts are rate-limited.

### 2. Java Console Version (JDK)

Requires a Java Development Kit (JDK). From PowerShell in the project folder:

```powershell
$javaOutput = Join-Path $env:TEMP "smart-canteen-java"
New-Item -ItemType Directory -Force $javaOutput | Out-Null
javac -encoding UTF-8 -d $javaOutput ".\java class\SmartCanteen.java"
java -cp $javaOutput SmartCanteen
```

---

## Deployment

### Vercel (Live Demo)

The frontend demo is deployed on Vercel at [https://smart-college-canteen-ordering-syst.vercel.app](https://smart-college-canteen-ordering-syst.vercel.app).

### Render (`render.yaml` Blueprint)

The included `render.yaml` Blueprint configures a free Node.js web service and automatically generates separate admin and staff passwords:

1. Push the repository to GitHub.
2. In Render, choose **New -> Blueprint**, select the repository, and apply the Blueprint.
3. Use the default usernames `admin` and `staff`.
4. After deployment, open the service's **Environment** page in Render and securely save the generated `CANTEEN_ADMIN_PASSWORD` and `CANTEEN_STAFF_PASSWORD`. (Passwords are never stored in the README or source code—do not publish their values.)
5. Share your service's `onrender.com` URL.

> **Note:** Render's free tier may take a short time to wake up after periods of inactivity.

---

## Demo Limitations

- **Not for Production Use:** This project is a demonstration app and does not provide local HTTPS, a shared database, durable order/menu persistence, email verification, or production-grade account management.
- **Ephemeral State:** Orders, sessions, and kitchen queue statuses are held in memory and are cleared when the server restarts or redeploys. Student accounts are stored on local disk (`data/student-accounts.json`, which is gitignored) and are not durable across service restarts or redeployments.
- **Password Recovery:** Student passwords are stored as salted `scrypt` hashes, and college email addresses are not verified. Without an email provider, students who forget their password must contact an admin to receive a temporary password.
