# CampusCrave — Smart College Canteen Ordering System

CampusCrave is a college canteen ordering demo. Students can browse the menu, place pickup orders, and check order status. Staff can update the kitchen queue, while administrators manage menu availability and student accounts.

The project includes a browser-based app backed by a local Node.js server and a separate Java command-line canteen program.

## Features

- Student account creation and sign-in, menu search and categories, cart, coupon, pickup time, and order tracking.
- Staff sign-in and order-status management.
- Admin dashboard for order monitoring, menu availability, and student password resets.
- Demo checkout only; no payment details are collected and no payments are processed.
- Java console version with a sample menu, shopping cart, `CAMPUS10` discount, and receipt.

## Run the web app

Requires Node.js 18 or newer. In Windows PowerShell, open this project folder, configure separate admin and staff credentials, and start the server:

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
  Remove-Item Env:CANTEEN_STAFF_USERNAME, Env:CANTEEN_STAFF_PASSWORD -ErrorAction SilentlyContinue
  Remove-Variable securePassword, passwordPointer, staffUsername, secureStaffPassword, staffPasswordPointer -ErrorAction SilentlyContinue
}
```

Open <http://127.0.0.1:3000>. Do not open `index.html` directly with `file://`; admin sign-in and order management require the server. In VS Code, you can instead select **Start Canteen Server** in Run and Debug, enter separate admin and staff credentials when prompted, then select **Open Local Canteen**. Keep the server running while using the app.

The server listens on the local computer by default. Staff and admin sessions use HttpOnly, SameSite cookies, expire after eight hours, and failed sign-in attempts are rate limited.

## Deploy the web app to Render

The `render.yaml` Blueprint configures a free Node web service and generates separate admin and staff passwords. Push the project to GitHub, then in Render choose **New → Blueprint**, select the repository, and apply the Blueprint. The admin username is `admin`, and the staff username is `staff`. After deployment, open the service's **Environment** page and securely save the generated `CANTEEN_ADMIN_PASSWORD` and `CANTEEN_STAFF_PASSWORD`. For local VS Code runs, the launch configuration prompts for the admin password, staff username, and staff password. Passwords are not stored in the README or source code; never publish their values. Share the service's `onrender.com` URL.

The free service may take a little time to wake after inactivity. This app is still a demo: orders and sessions are held in memory, and student accounts are stored on local disk, so they are not durable across service restarts or redeployments. Do not use it for real canteen operations without adding persistent database storage.

## Run the Java console version

Requires a JDK. From PowerShell in the project folder:

```powershell
$javaOutput = Join-Path $env:TEMP "smart-canteen-java"
New-Item -ItemType Directory -Force $javaOutput | Out-Null
javac -encoding UTF-8 -d $javaOutput ".\java class\SmartCanteen.java"
java -cp $javaOutput SmartCanteen
```

## Demo limitations

This is a local demo, not a production deployment. It does not provide HTTPS, a shared database, durable order/menu data, email verification, or production-grade account management. Student passwords are stored as salted scrypt hashes in the ignored local `data/student-accounts.json` file. College email addresses are not verified; without an email provider, students who forget their password must contact an admin, who can set a temporary password to share directly. Orders and kitchen status are shared only while the server is running and are cleared when it restarts.
