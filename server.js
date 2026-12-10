"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const HOST = process.env.HOST || "127.0.0.1";
const PORT = Number(process.env.PORT || 3000);
const SECURE_COOKIE = process.env.NODE_ENV === "production" ? "; Secure" : "";
const SESSION_COOKIE = "canteen_admin_session";
const STAFF_SESSION_COOKIE = "canteen_staff_session";
const STUDENT_SESSION_COOKIE = "canteen_student_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const STUDENT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_BODY_BYTES = 4096;
const MIN_ADMIN_PASSWORD_LENGTH = 8;
const MIN_STAFF_PASSWORD_LENGTH = 8;
const MIN_STUDENT_PASSWORD_LENGTH = 8;
const ADMIN_USERNAME = "admin";
const studentAccountsPath = path.join(__dirname, "data", "student-accounts.json");
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/admin.css", ["admin.css", "text/css; charset=utf-8"]]
]);

const adminPassword = process.env.CANTEEN_ADMIN_PASSWORD;
if (!adminPassword || adminPassword.length < MIN_ADMIN_PASSWORD_LENGTH) {
  throw new Error(`Set CANTEEN_ADMIN_PASSWORD to a password of at least ${MIN_ADMIN_PASSWORD_LENGTH} characters before starting the server.`);
}
const staffUsername = process.env.CANTEEN_STAFF_USERNAME;
const staffPassword = process.env.CANTEEN_STAFF_PASSWORD;
if (!staffUsername || !staffPassword || staffPassword.length < MIN_STAFF_PASSWORD_LENGTH) {
  throw new Error(`Set CANTEEN_STAFF_USERNAME and CANTEEN_STAFF_PASSWORD (at least ${MIN_STAFF_PASSWORD_LENGTH} characters) before starting the server.`);
}

const passwordSalt = crypto.randomBytes(16);
const expectedPasswordHash = crypto.scryptSync(adminPassword, passwordSalt, 64);
const staffPasswordSalt = crypto.randomBytes(16);
const expectedStaffPasswordHash = crypto.scryptSync(staffPassword, staffPasswordSalt, 64);
const sessions = new Map();
const staffSessions = new Map();
const studentSessions = new Map();
const orders = [];
let nextOrderId = 207;
const loginAttempts = new Map();
const studentAccounts = new Map();
const menuPrices = new Map([
  [1, { name: "Masala Dosa", price: 65, emoji: "🥞" }],
  [2, { name: "Paneer Kathi Roll", price: 85, emoji: "🌯" }],
  [3, { name: "Veg Buddha Bowl", price: 110, emoji: "🥗" }],
  [4, { name: "Cold Coffee", price: 55, emoji: "🧋" }],
  [5, { name: "Classic Veg Burger", price: 75, emoji: "🍔" }],
  [6, { name: "Rajma Rice Bowl", price: 90, emoji: "🍛" }],
  [7, { name: "Chicken Club Sandwich", price: 120, emoji: "🥪" }],
  [8, { name: "Mango Lassi", price: 45, emoji: "🥭" }]
]);
const orderStatuses = new Set(["Received", "Preparing", "Ready", "Collected"]);
const paymentMethods = new Set(["UPI", "Card", "Cash at pickup"]);
const pickupTimes = new Set(["12:25 PM", "12:35 PM", "12:45 PM"]);

fs.mkdirSync(path.dirname(studentAccountsPath), { recursive: true });
if (fs.existsSync(studentAccountsPath)) {
  const savedAccounts = JSON.parse(fs.readFileSync(studentAccountsPath, "utf8"));
  if (!Array.isArray(savedAccounts)) throw new Error("Student account data file must contain an array.");
  for (const account of savedAccounts) {
    if (account && typeof account.email === "string" && typeof account.passwordSalt === "string" && typeof account.passwordHash === "string") {
      studentAccounts.set(account.email, account);
    }
  }
}

function saveStudentAccounts() {
  fs.writeFileSync(studentAccountsPath, JSON.stringify([...studentAccounts.values()], null, 2), { encoding: "utf8", mode: 0o600 });
}

function createStudentSession(email) {
  const token = crypto.randomBytes(32).toString("hex");
  studentSessions.set(token, { email, expiresAt: Date.now() + STUDENT_SESSION_TTL_MS });
  return token;
}

function studentSessionCookie(token) {
  return sessionCookie(STUDENT_SESSION_COOKIE, token, STUDENT_SESSION_TTL_MS / 1000);
}

function sessionCookie(name, token, maxAge) {
  return `${name}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${SECURE_COOKIE}`;
}

function sendJson(response, statusCode, payload, extraHeaders = {}) {
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...extraHeaders
  });
  response.end(payload === null ? "" : JSON.stringify(payload));
}

function parseCookies(header = "") {
  return Object.fromEntries(header.split(";").map(part => {
    const separator = part.indexOf("=");
    if (separator < 0) return ["", ""];
    return [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
  }).filter(([name]) => name));
}

function getSession(request) {
  const token = parseCookies(request.headers.cookie)[SESSION_COOKIE];
  if (!token) return null;
  const expiresAt = sessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    sessions.delete(token);
    return null;
  }
  return token;
}

function getStaffSession(request) {
  const token = parseCookies(request.headers.cookie)[STAFF_SESSION_COOKIE];
  if (!token) return null;
  const expiresAt = staffSessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    staffSessions.delete(token);
    return null;
  }
  return token;
}

function getStudentSession(request) {
  const token = parseCookies(request.headers.cookie)[STUDENT_SESSION_COOKIE];
  if (!token) return null;
  const session = studentSessions.get(token);
  if (!session || session.expiresAt <= Date.now()) {
    studentSessions.delete(token);
    return null;
  }
  return token;
}

function requestHasSameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin || !request.headers.host) return false;
  try {
    const parsedOrigin = new URL(origin);
    const forwardedProtocol = request.headers["x-forwarded-proto"];
    const protocol = typeof forwardedProtocol === "string"
      ? forwardedProtocol.split(",")[0].trim()
      : "http";
    return parsedOrigin.host.toLowerCase() === request.headers.host.toLowerCase() &&
      parsedOrigin.protocol === `${protocol}:`;
  } catch {
    return false;
  }
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Request body is too large."), { statusCode: 413 }));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error("Invalid request body."), { statusCode: 400 }));
      }
    });
    request.on("error", reject);
  });
}

function checkRateLimit(address) {
  const now = Date.now();
  const attempt = loginAttempts.get(address);
  if (!attempt || now - attempt.startedAt >= LOGIN_WINDOW_MS) {
    loginAttempts.set(address, { startedAt: now, count: 0 });
    return true;
  }
  return attempt.count < MAX_LOGIN_ATTEMPTS;
}

function recordFailedAttempt(address) {
  const attempt = loginAttempts.get(address);
  if (attempt) attempt.count += 1;
}

function verifyPassword(password) {
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 1024) return false;
  const candidateHash = crypto.scryptSync(password, passwordSalt, expectedPasswordHash.length);
  return crypto.timingSafeEqual(candidateHash, expectedPasswordHash);
}

function verifyStaffPassword(password) {
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 1024) return false;
  const candidateHash = crypto.scryptSync(password, staffPasswordSalt, expectedStaffPasswordHash.length);
  return crypto.timingSafeEqual(candidateHash, expectedStaffPasswordHash);
}

function verifyStudentPassword(password, account) {
  if (typeof password !== "string" || Buffer.byteLength(password, "utf8") > 1024) return false;
  const salt = Buffer.from(account.passwordSalt, "base64");
  const expectedHash = Buffer.from(account.passwordHash, "base64");
  if (salt.length !== 16 || expectedHash.length !== 64) return false;
  const candidateHash = crypto.scryptSync(password, salt, expectedHash.length);
  return crypto.timingSafeEqual(candidateHash, expectedHash);
}

async function handleApi(request, response, pathname) {
  if (pathname === "/api/admin/session" && request.method === "GET") {
    const authenticated = Boolean(getSession(request));
    sendJson(response, authenticated ? 200 : 401, { authenticated });
    return;
  }

  if (pathname === "/api/staff/session" && request.method === "GET") {
    const authenticated = Boolean(getStaffSession(request));
    sendJson(response, authenticated ? 200 : 401, { authenticated });
    return;
  }

  if (pathname === "/api/staff/login" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const address = request.socket.remoteAddress || "unknown";
    if (!checkRateLimit(address)) {
      sendJson(response, 429, { error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const body = await readJson(request);
    const username = body && typeof body === "object" ? body.username : "";
    const password = body && typeof body === "object" ? body.password : "";
    const usernameMatches = typeof username === "string" && username === staffUsername;
    if (usernameMatches && verifyStaffPassword(password)) {
      loginAttempts.delete(address);
      const token = crypto.randomBytes(32).toString("hex");
      staffSessions.set(token, Date.now() + SESSION_TTL_MS);
      sendJson(response, 200, { authenticated: true }, {
        "Set-Cookie": sessionCookie(STAFF_SESSION_COOKIE, token, SESSION_TTL_MS / 1000)
      });
      return;
    }
    recordFailedAttempt(address);
    sendJson(response, 401, { error: "The staff username or password is incorrect." });
    return;
  }

  if (pathname === "/api/staff/logout" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const token = getStaffSession(request);
    if (token) staffSessions.delete(token);
    sendJson(response, 200, { authenticated: false }, {
      "Set-Cookie": sessionCookie(STAFF_SESSION_COOKIE, "", 0)
    });
    return;
  }

  if (pathname === "/api/student/session" && request.method === "GET") {
    const token = getStudentSession(request);
    const session = token && studentSessions.get(token);
    sendJson(response, session ? 200 : 401, session ? { authenticated: true, email: session.email } : { authenticated: false });
    return;
  }

  if (pathname === "/api/student/register" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const address = request.socket.remoteAddress || "unknown";
    if (!checkRateLimit(address)) {
      sendJson(response, 429, { error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const body = await readJson(request);
    const name = body && typeof body.name === "string" ? body.name.trim() : "";
    const email = body && typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = body && typeof body.password === "string" ? body.password : "";
    if (!name || name.length > 60 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      password.length < MIN_STUDENT_PASSWORD_LENGTH || Buffer.byteLength(password, "utf8") > 1024) {
      sendJson(response, 400, { error: `Enter your name, a valid college email, and a password of at least ${MIN_STUDENT_PASSWORD_LENGTH} characters.` });
      return;
    }
    if (studentAccounts.has(email)) {
      sendJson(response, 409, { error: "An account with that email already exists. Sign in or contact the canteen administrator." });
      return;
    }
    const salt = crypto.randomBytes(16);
    const account = {
      name,
      email,
      passwordSalt: salt.toString("base64"),
      passwordHash: crypto.scryptSync(password, salt, 64).toString("base64"),
      createdAt: new Date().toISOString()
    };
    studentAccounts.set(email, account);
    try {
      saveStudentAccounts();
    } catch (error) {
      studentAccounts.delete(email);
      throw error;
    }
    loginAttempts.delete(address);
    const token = createStudentSession(email);
    sendJson(response, 201, { authenticated: true, name, email }, {
      "Set-Cookie": studentSessionCookie(token)
    });
    return;
  }

  if (pathname === "/api/student/login" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const address = request.socket.remoteAddress || "unknown";
    if (!checkRateLimit(address)) {
      sendJson(response, 429, { error: "Too many attempts. Try again in 15 minutes." });
      return;
    }
    const body = await readJson(request);
    const email = body && typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const account = studentAccounts.get(email);
    if (!account || !verifyStudentPassword(body && body.password, account)) {
      recordFailedAttempt(address);
      sendJson(response, 401, { error: "The student email or password is incorrect." });
      return;
    }
    loginAttempts.delete(address);
    const token = createStudentSession(email);
    sendJson(response, 200, { authenticated: true, name: account.name, email }, {
      "Set-Cookie": studentSessionCookie(token)
    });
    return;
  }

  if (pathname === "/api/student/logout" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const token = getStudentSession(request);
    if (token) studentSessions.delete(token);
    sendJson(response, 200, { ready: false }, {
      "Set-Cookie": sessionCookie(STUDENT_SESSION_COOKIE, "", 0)
    });
    return;
  }

  if (pathname === "/api/student/orders" && request.method === "GET") {
    const studentToken = getStudentSession(request);
    if (!studentToken) {
      sendJson(response, 401, { error: "Student session has expired. Sign in again." });
      return;
    }
    const studentEmail = studentSessions.get(studentToken).email;
    const studentOrders = orders.filter(order => order.studentEmail === studentEmail)
      .map(({ studentEmail: _studentEmail, ...order }) => order);
    sendJson(response, 200, { orders: studentOrders });
    return;
  }

  if (pathname === "/api/student/orders" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const studentToken = getStudentSession(request);
    if (!studentToken) {
      sendJson(response, 401, { error: "Student session has expired. Sign in again." });
      return;
    }
    const body = await readJson(request);
    if (!body || typeof body !== "object" || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > 20 ||
      !pickupTimes.has(body.pickupTime) || !paymentMethods.has(body.paymentMethod) ||
      (body.coupon !== "" && body.coupon !== "CAMPUS10")) {
      sendJson(response, 400, { error: "Check your items, pickup time, coupon, and payment method." });
      return;
    }
    const itemCounts = new Map();
    for (const entry of body.items) {
      if (!entry || !Number.isInteger(entry.id) || !Number.isInteger(entry.quantity) ||
        entry.quantity < 1 || entry.quantity > 20 || !menuPrices.has(entry.id)) {
        sendJson(response, 400, { error: "One or more order items are invalid." });
        return;
      }
      itemCounts.set(entry.id, (itemCounts.get(entry.id) || 0) + entry.quantity);
      if (itemCounts.get(entry.id) > 20) {
        sendJson(response, 400, { error: "A maximum of 20 of each dish may be ordered." });
        return;
      }
    }
    const items = [...itemCounts].map(([id, quantity]) => ({
      item: { id, ...menuPrices.get(id) },
      quantity
    }));
    const subtotal = items.reduce((sum, entry) => sum + entry.item.price * entry.quantity, 0);
    const discount = body.coupon === "CAMPUS10" ? Math.round(subtotal * 0.1) : 0;
    const order = {
      id: nextOrderId++,
      items,
      subtotal,
      discount,
      total: subtotal - discount,
      pickupTime: body.pickupTime,
      paymentMethod: body.paymentMethod,
      paymentStatus: body.paymentMethod === "Cash at pickup" ? "Pay at pickup" : "Demo · not charged",
      status: "Received",
      createdAt: new Date().toISOString(),
      studentEmail: studentSessions.get(studentToken).email
    };
    orders.push(order);
    const { studentEmail: _studentEmail, ...publicOrder } = order;
    sendJson(response, 201, { order: publicOrder });
    return;
  }

  if (pathname === "/api/admin/students" && request.method === "GET") {
    if (!getSession(request)) {
      sendJson(response, 401, { error: "Admin sign-in is required." });
      return;
    }
    const accounts = [...studentAccounts.values()].map(({ name, email, createdAt }) => ({ name, email, createdAt }));
    sendJson(response, 200, { accounts });
    return;
  }

  if (pathname === "/api/admin/students/reset-password" && request.method === "POST") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    if (!getSession(request)) {
      sendJson(response, 401, { error: "Admin sign-in is required." });
      return;
    }
    const body = await readJson(request);
    const email = body && typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = body && typeof body.password === "string" ? body.password : "";
    if (password.length < MIN_STUDENT_PASSWORD_LENGTH || Buffer.byteLength(password, "utf8") > 1024) {
      sendJson(response, 400, { error: `Use a temporary password of at least ${MIN_STUDENT_PASSWORD_LENGTH} characters.` });
      return;
    }
    const account = studentAccounts.get(email);
    if (!account) {
      sendJson(response, 404, { error: "Student account not found." });
      return;
    }
    const salt = crypto.randomBytes(16);
    const updatedAccount = {
      ...account,
      passwordSalt: salt.toString("base64"),
      passwordHash: crypto.scryptSync(password, salt, 64).toString("base64")
    };
    studentAccounts.set(email, updatedAccount);
    try {
      saveStudentAccounts();
    } catch (error) {
      studentAccounts.set(email, account);
      throw error;
    }
    for (const [token, session] of studentSessions) {
      if (session.email === email) studentSessions.delete(token);
    }
    sendJson(response, 200, { reset: true });
    return;
  }

  if ((pathname === "/api/admin/orders" || pathname === "/api/staff/orders") && request.method === "GET") {
    const authenticated = pathname.startsWith("/api/admin/") ? getSession(request) : getStaffSession(request);
    if (!authenticated) {
      sendJson(response, 401, { error: "Staff or admin sign-in is required." });
      return;
    }
    const publicOrders = [...orders].reverse().map(({ studentToken: _studentToken, ...order }) => order);
    sendJson(response, 200, { orders: publicOrders });
    return;
  }

  const statusMatch = pathname.match(/^\/api\/(admin|staff)\/orders\/(\d+)$/);
  if (statusMatch && request.method === "PATCH") {
    if (!requestHasSameOrigin(request)) {
      sendJson(response, 403, { error: "Request origin was not accepted." });
      return;
    }
    const authenticated = statusMatch[1] === "admin" ? getSession(request) : getStaffSession(request);
    if (!authenticated) {
      sendJson(response, 401, { error: "Staff or admin sign-in is required." });
      return;
    }
    const body = await readJson(request);
    if (!body || typeof body !== "object" || !orderStatuses.has(body.status)) {
      sendJson(response, 400, { error: "Choose a valid order status." });
      return;
    }
    const order = orders.find(item => item.id === Number(statusMatch[2]));
    if (!order) {
      sendJson(response, 404, { error: "Order not found." });
      return;
    }
    order.status = body.status;
    const { studentToken: _studentToken, ...publicOrder } = order;
    sendJson(response, 200, { order: publicOrder });
    return;
  }

  if (!requestHasSameOrigin(request)) {
    sendJson(response, 403, { error: "Request origin was not accepted." });
    return;
  }

  if (pathname === "/api/admin/login" && request.method === "POST") {
    const address = request.socket.remoteAddress || "unknown";
    if (!checkRateLimit(address)) {
      sendJson(response, 429, { error: "Too many attempts. Try again in 15 minutes." });
      return;
    }

    const body = await readJson(request);
    const username = body && typeof body === "object" ? body.username : "";
    const password = body && typeof body === "object" ? body.password : "";
    if (username !== ADMIN_USERNAME || !verifyPassword(password)) {
      recordFailedAttempt(address);
      sendJson(response, 401, { error: "The admin username or password is incorrect." });
      return;
    }

    loginAttempts.delete(address);
    const token = crypto.randomBytes(32).toString("hex");
    sessions.set(token, Date.now() + SESSION_TTL_MS);
    sendJson(response, 200, { authenticated: true }, {
      "Set-Cookie": sessionCookie(SESSION_COOKIE, token, SESSION_TTL_MS / 1000)
    });
    return;
  }

  if (pathname === "/api/admin/logout" && request.method === "POST") {
    const token = getSession(request);
    if (token) sessions.delete(token);
    sendJson(response, 200, { authenticated: false }, {
      "Set-Cookie": sessionCookie(SESSION_COOKIE, "", 0)
    });
    return;
  }

  sendJson(response, 404, { error: "API endpoint not found." });
}

function serveStatic(pathname, response) {
  const file = STATIC_FILES.get(pathname);
  if (!file) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" });
    response.end("Not found");
    return;
  }

  const [fileName, contentType] = file;
  const filePath = path.join(__dirname, fileName);
  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Unable to load the canteen page.");
      return;
    }
    response.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY"
    });
    response.end(content);
  });
}

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = new URL(request.url, `http://${request.headers.host || `${HOST}:${PORT}`}`).pathname;
  } catch {
    response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff" });
    response.end("Invalid request URL");
    return;
  }
  if (pathname.startsWith("/api/")) {
    handleApi(request, response, pathname).catch(error => {
      if (!response.headersSent) sendJson(response, error.statusCode || 500, { error: error.statusCode ? error.message : "The request could not be completed." });
    });
    return;
  }
  if (request.method !== "GET") {
    response.writeHead(405, { Allow: "GET", "Content-Type": "text/plain; charset=utf-8" });
    response.end("Method not allowed");
    return;
  }
  serveStatic(pathname, response);
});

server.requestTimeout = 10000;
server.headersTimeout = 12000;
server.listen(PORT, HOST, () => {
  console.log(`CampusCrave is available at http://${HOST}:${PORT}`);
  console.log("Admin password is configured from the CANTEEN_ADMIN_PASSWORD environment variable.");
});
