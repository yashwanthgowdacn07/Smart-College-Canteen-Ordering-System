function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}
/* Object-oriented model for the Smart College Canteen ordering system. */
class MenuItem {
  constructor({ id, name, description, price, category, emoji, background, vegetarian = true, available = true }) {
    Object.assign(this, { id, name, description, price, category, emoji, background, vegetarian, available });
  }
}

class Cart {
  constructor() { this.items = []; this.discountRate = 0; }
  add(menuItem) { const entry = this.items.find(({ item }) => item.id === menuItem.id); entry ? entry.quantity++ : this.items.push({ item: menuItem, quantity: 1 }); }
  update(itemId, change) { const entry = this.items.find(({ item }) => item.id === itemId); if (!entry) return; entry.quantity += change; if (entry.quantity <= 0) this.items = this.items.filter(({ item }) => item.id !== itemId); }
  get count() { return this.items.reduce((total, entry) => total + entry.quantity, 0); }
  get subtotal() { return this.items.reduce((total, { item, quantity }) => total + item.price * quantity, 0); }
  get discount() { return Math.round(this.subtotal * this.discountRate); }
  get total() { return this.subtotal - this.discount; }
  clear() { this.items = []; this.discountRate = 0; }
}

class Order {
  static nextId = 207;
  constructor(details) { Object.assign(this, details); this.createdAt = new Date(details.createdAt); }
}

class CanteenSystem {
  constructor() { this.cart = new Cart(); this.menu = this.createMenu(); }
  createMenu() { return [
    new MenuItem({ id: 1, name: "Masala Dosa", description: "Crisp dosa, potato masala & chutneys", price: 65, category: "breakfast", emoji: "🥞", background: "#f6dfb8" }),
    new MenuItem({ id: 2, name: "Paneer Kathi Roll", description: "Spiced paneer, mint mayo & onions", price: 85, category: "snacks", emoji: "🌯", background: "#f9d9c5" }),
    new MenuItem({ id: 3, name: "Veg Buddha Bowl", description: "Grains, greens & sesame dressing", price: 110, category: "meals", emoji: "🥗", background: "#dcedd2" }),
    new MenuItem({ id: 4, name: "Cold Coffee", description: "Creamy, chilled & just sweet enough", price: 55, category: "drinks", emoji: "🧋", background: "#ede1ca" }),
    new MenuItem({ id: 5, name: "Classic Veg Burger", description: "Grilled patty, cheese & crisp lettuce", price: 75, category: "snacks", emoji: "🍔", background: "#fde1bc" }),
    new MenuItem({ id: 6, name: "Rajma Rice Bowl", description: "Slow-cooked rajma & steamed rice", price: 90, category: "meals", emoji: "🍛", background: "#f5dbbd" }),
    new MenuItem({ id: 7, name: "Chicken Club Sandwich", description: "Toasted bread, chicken & fresh salad", price: 120, category: "snacks", emoji: "🥪", background: "#f1dcc8", vegetarian: false }),
    new MenuItem({ id: 8, name: "Mango Lassi", description: "Yoghurt, mango pulp & cardamom", price: 45, category: "drinks", emoji: "🥭", background: "#ffe6a6" })
  ]; }
}

class CollegeSession {
  constructor(email, password) { this.email = email; this.password = password; this.name = email.split("@")[0]; }
  get initials() { return this.name.split(/[._-]+/).map(part => part[0]).join("").slice(0, 2).toUpperCase(); }
  isValid() { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email); }
}

class StudentProfile {
  constructor() { this.name = "Alex Student"; this.email = "student@college.edu"; this.department = "Computer Science"; this.studentId = "STU-2026-1042"; this.phone = "Not added"; this.photo = ""; }
  update(details) { Object.assign(this, details); }
  get initials() { return this.name.split(/\s+/).filter(Boolean).map(part => part[0]).join("").slice(0, 2).toUpperCase() || "ST"; }
}

class ProfileController {
  constructor(ui) {
    this.ui = ui; this.profile = new StudentProfile(); this.pendingPhoto = ""; this.backdrop = document.querySelector("#profileBackdrop"); this.view = document.querySelector("#profileView"); this.form = document.querySelector("#profileForm"); this.photoInput = document.querySelector("#profilePhoto");
    document.querySelector("#profileButton").addEventListener("click", () => this.open()); document.querySelector("#closeProfile").addEventListener("click", () => this.close()); this.backdrop.addEventListener("click", event => { if (event.target === this.backdrop) this.close(); });
    document.querySelector("#editProfile").addEventListener("click", () => this.showEdit()); document.querySelector("#cancelProfile").addEventListener("click", () => this.showView()); document.querySelector("#logoutButton").addEventListener("click", () => this.logout()); this.photoInput.addEventListener("change", event => this.previewPhoto(event)); this.form.addEventListener("submit", event => this.save(event)); this.render();
  }
  setSession(session) { const readableName = session.name.replace(/[._-]+/g, " ").replace(/\b\w/g, character => character.toUpperCase()); this.profile.update({ name: readableName || "Student", email: session.email }); this.render(); }
  open() { this.showView(); this.backdrop.hidden = false; }
  close() { this.backdrop.hidden = true; }
  render() { document.querySelectorAll("[data-profile]").forEach(element => element.textContent = this.profile[element.dataset.profile]); document.querySelector("#headerInitials").textContent = this.profile.initials; document.querySelector("#largeAvatar").textContent = this.profile.initials; this.renderPhoto(this.profile.photo); }
  renderPhoto(photo) { ["#profileImage", "#headerProfileImage"].forEach(selector => { const image = document.querySelector(selector); image.hidden = !photo; if (photo) image.src = photo; }); }
  showEdit() { this.pendingPhoto = ""; this.photoInput.value = ""; ["name", "email", "department", "studentId", "phone"].forEach(key => document.querySelector(`#profile${key[0].toUpperCase()}${key.slice(1)}`).value = this.profile[key] === "Not added" ? "" : this.profile[key]); this.view.hidden = true; this.form.hidden = false; document.querySelector("#editProfile").hidden = true; document.querySelector("#saveProfile").hidden = false; document.querySelector("#cancelProfile").hidden = false; document.querySelector("#logoutButton").hidden = true; document.querySelector("#profileName").focus(); }
  showView() { this.pendingPhoto = ""; this.render(); document.querySelector("#profileError").textContent = ""; this.view.hidden = false; this.form.hidden = true; document.querySelector("#editProfile").hidden = false; document.querySelector("#saveProfile").hidden = true; document.querySelector("#cancelProfile").hidden = true; document.querySelector("#logoutButton").hidden = false; }
  previewPhoto(event) { const [file] = event.target.files; const error = document.querySelector("#profileError"); if (!file) return; if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) { error.textContent = "Choose a JPG, PNG, or WebP image smaller than 2 MB."; this.photoInput.value = ""; return; } const reader = new FileReader(); reader.onload = () => { this.pendingPhoto = reader.result; this.renderPhoto(this.pendingPhoto); error.textContent = ""; }; reader.readAsDataURL(file); }
  save(event) { event.preventDefault(); const name = document.querySelector("#profileName").value.trim(); const email = document.querySelector("#profileEmail").value.trim(); const error = document.querySelector("#profileError"); if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { error.textContent = "Enter your name and a valid college email address."; return; } this.profile.update({ name, email, department: document.querySelector("#profileDepartment").value.trim() || "Not added", studentId: document.querySelector("#profileStudentId").value.trim() || "Not added", phone: document.querySelector("#profilePhone").value.trim() || "Not added", photo: this.pendingPhoto || this.profile.photo }); this.render(); this.showView(); this.ui.notify("Profile changes saved"); }
  logout() { this.close(); document.body.classList.remove("logged-in"); if (this.ui.studentOrders) this.ui.studentOrders.logout(); if (this.loginController) this.loginController.reset(); document.querySelector("#collegeEmail").focus(); this.ui.notify("You have been logged out"); }
}

class LoginController {
  constructor() {
    this.form = document.querySelector("#loginForm");
    this.emailInput = document.querySelector("#collegeEmail");
    this.passwordInput = document.querySelector("#collegePassword");
    this.error = document.querySelector("#loginError");
    this.role = "student";
    this.studentMode = "login";
    this.form.addEventListener("submit", event => this.signIn(event));
    document.querySelectorAll(".login-role").forEach(button => button.addEventListener("click", () => this.selectRole(button.dataset.role)));
    document.querySelector("#createStudentAccount").addEventListener("click", () => {
      this.studentMode = this.studentMode === "register" ? "login" : "register";
      this.updateRoleForm();
    });
    document.querySelector("#forgotStudentPassword").addEventListener("click", () => this.showForgotPasswordHelp());
    document.querySelector("#backToStudentSignIn").addEventListener("click", () => {
      this.studentMode = "login";
      document.querySelector("#forgotPasswordHelp").hidden = true;
      this.updateRoleForm();
      this.error.textContent = "";
    });
    document.querySelector("#togglePassword").addEventListener("click", () => this.togglePassword());
    this.updateRoleForm();
  }
  selectRole(role) {
    this.role = role;
    this.studentMode = "login";
    document.querySelectorAll(".login-role").forEach(button => {
      const selected = button.dataset.role === role;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    const isStudent = role === "student";
    this.emailInput.type = isStudent ? "email" : "text";
    this.emailInput.placeholder = isStudent ? "you@college.edu" : role === "staff" ? "Staff username" : "admin";
    this.emailInput.autocomplete = "username";
    this.emailInput.value = "";
    this.passwordInput.value = "";
    document.querySelector("#confirmStudentPassword").value = "";
    document.querySelector("#studentName").value = "";
    document.querySelector("#forgotPasswordHelp").hidden = true;
    document.querySelector("#studentAuthLinks").hidden = false;
    document.querySelector("#loginIdentityLabel").textContent = isStudent ? "College email address" : `${role === "staff" ? "Staff" : "Admin"} username`;
    document.querySelector("#loginIdentityIcon").textContent = isStudent ? "✉" : "♙";
    this.error.textContent = "";
    this.updateRoleForm();
    this.emailInput.focus();
  }
  updateRoleForm() {
    const isStudent = this.role === "student";
    const registering = isStudent && this.studentMode === "register";
    document.querySelector("#studentNameField").hidden = !registering;
    document.querySelector("#confirmStudentPasswordLabel").hidden = !registering;
    document.querySelector("#confirmStudentPasswordWrap").hidden = !registering;
    document.querySelector("#confirmStudentPassword").required = registering;
    document.querySelector("#passwordInputWrap").hidden = isStudent && this.studentMode === "forgot";
    document.querySelector("#passwordLabel").hidden = isStudent && this.studentMode === "forgot";
    document.querySelector("#loginSubmit").hidden = isStudent && this.studentMode === "forgot";
    document.querySelector("#studentAuthLinks").hidden = !isStudent || this.studentMode === "forgot";
    document.querySelector("#createStudentAccount").textContent = registering ? "Already have an account? Sign in" : "Create an account";
    document.querySelector("#forgotStudentPassword").hidden = registering;
    if (isStudent) {
      this.passwordInput.required = this.studentMode !== "forgot";
      this.passwordInput.autocomplete = registering ? "new-password" : "current-password";
      document.querySelector("#passwordLabel").textContent = registering ? "Password (8+ characters)" : "Password";
      document.querySelector("#loginSubmit").innerHTML = registering ? "Create student account <span>→</span>" : "Sign in as student <span>→</span>";
      document.querySelector("#loginPrivacy").textContent = registering
        ? "Create a student account to place orders and track pickups."
        : "🔒 Sign in with your college account to see your orders.";
    } else {
      this.passwordInput.required = true;
      document.querySelector("#loginSubmit").hidden = false;
      document.querySelector("#passwordLabel").hidden = false;
      document.querySelector("#passwordInputWrap").hidden = false;
      document.querySelector("#loginSubmit").innerHTML = `Sign in as ${this.role} <span>→</span>`;
      document.querySelector("#loginPrivacy").textContent = `${this.role === "staff" ? "Staff" : "Admin"} credentials are checked by the canteen server.`;
    }
  }
  showForgotPasswordHelp() {
    this.studentMode = "forgot";
    this.error.textContent = "";
    document.querySelector("#forgotPasswordHelp").hidden = false;
    document.querySelector("#studentAuthLinks").hidden = true;
    this.updateRoleForm();
  }
  reset() {
    this.selectRole("student");
    this.emailInput.value = "";
    this.passwordInput.value = "";
  }
  togglePassword() { const isHidden = this.passwordInput.type === "password"; this.passwordInput.type = isHidden ? "text" : "password"; document.querySelector("#togglePassword").textContent = isHidden ? "Hide" : "Show"; }
  async signIn(event) {
    event.preventDefault();
    this.error.textContent = "";
    const username = this.emailInput.value.trim();
    const password = this.passwordInput.value;
    if (this.role === "student") {
      const email = username.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.error.textContent = "Enter a valid college email address.";
        this.emailInput.focus();
        return;
      }
      if (this.studentMode === "register") {
        const name = document.querySelector("#studentName").value.trim();
        const confirmPassword = document.querySelector("#confirmStudentPassword").value;
        if (!name) {
          this.error.textContent = "Enter your full name.";
          document.querySelector("#studentName").focus();
          return;
        }
        if (password.length < 8) {
          this.error.textContent = "Choose a password with at least 8 characters.";
          this.passwordInput.focus();
          return;
        }
        if (password !== confirmPassword) {
          this.error.textContent = "The passwords do not match.";
          document.querySelector("#confirmStudentPassword").focus();
          return;
        }
      } else if (password.length < 8) {
        this.error.textContent = "Enter your account password.";
        this.passwordInput.focus();
        return;
      }
      const submitButton = document.querySelector("#loginSubmit");
      submitButton.disabled = true;
      try {
        const registering = this.studentMode === "register";
        const response = await fetch(`/api/student/${registering ? "register" : "login"}`, {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(registering ? { name: document.querySelector("#studentName").value.trim(), email, password } : { email, password })
        });
        const result = await response.json();
        if (!response.ok) {
          this.error.textContent = result.error || "Student sign-in failed.";
          this.passwordInput.select();
          return;
        }
        const session = new CollegeSession(result.email, "");
        session.name = result.name;
        this.profileController.setSession(session);
        document.body.classList.add("logged-in");
        this.studentOrders.start();
        document.querySelector("#top").focus?.();
      } catch {
        this.error.textContent = "Cannot reach the canteen server. Start it and try again.";
      } finally {
        submitButton.disabled = false;
      }
      return;
    }

    if (!username || !password) {
      this.error.textContent = "Enter your username and password.";
      return;
    }
    const role = this.role;
    const submitButton = document.querySelector("#loginSubmit");
    submitButton.disabled = true;
    try {
      const response = await fetch(`/api/${role}/login`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ username, password })
      });
      const result = await response.json();
      if (!response.ok) {
        this.error.textContent = result.error || `${role} sign-in failed.`;
        this.passwordInput.select();
        return;
      }
      this.adminDashboard.enterDashboard(role);
    } catch {
      this.error.textContent = "Cannot reach the canteen server. Start it and try again.";
    } finally {
      submitButton.disabled = false;
    }
  }
}

class UIController {
  constructor(system) { this.system = system; this.filter = "all"; this.search = ""; this.selectedTime = "12:25 PM"; this.cacheElements(); this.bindEvents(); this.render(); }
  cacheElements() { this.menuGrid = document.querySelector("#menuGrid"); this.cartItems = document.querySelector("#cartItems"); this.cartCount = document.querySelector("#cartCount"); this.subtotal = document.querySelector("#subtotal"); this.discount = document.querySelector("#discount"); this.discountRow = document.querySelector("#discountRow"); this.total = document.querySelector("#total"); this.checkoutButton = document.querySelector("#checkoutButton"); this.modal = document.querySelector("#modalBackdrop"); this.modalTitle = document.querySelector("#modalTitle"); this.modalText = document.querySelector("#modalText"); this.modalEyebrow = document.querySelector("#modalEyebrow"); this.modalIcon = document.querySelector("#modalIcon"); this.modalAction = document.querySelector("#modalAction"); this.toast = document.querySelector("#toast"); }
  bindEvents() {
    document.querySelectorAll(".category-card").forEach(button => button.addEventListener("click", () => { this.filter = button.dataset.category; document.querySelectorAll(".category-card").forEach(card => card.classList.toggle("active", card === button)); this.renderMenu(); }));
    document.querySelector("#menuSearch").addEventListener("input", event => { this.search = event.target.value.toLowerCase().trim(); this.renderMenu(); });
    this.menuGrid.addEventListener("click", event => { const button = event.target.closest("[data-add]"); if (!button) return; const item = this.system.menu.find(food => food.id === Number(button.dataset.add)); this.system.cart.add(item); this.renderCart(); this.notify(`${item.name} added to your tray`); });
    this.cartItems.addEventListener("click", event => { const button = event.target.closest("[data-change]"); if (!button) return; this.system.cart.update(Number(button.dataset.id), Number(button.dataset.change)); this.renderCart(); });
    document.querySelector("#applyCoupon").addEventListener("click", () => this.applyCoupon());
    document.querySelector("#couponInput").addEventListener("keydown", event => { if (event.key === "Enter") this.applyCoupon(); });
    this.checkoutButton.addEventListener("click", () => this.openPickupModal());
    document.querySelector("#closeModal").addEventListener("click", () => this.closeModal()); this.modal.addEventListener("click", event => { if (event.target === this.modal) this.closeModal(); });
    document.querySelector("#pickupOptions").addEventListener("click", event => { const option = event.target.closest(".pickup-option"); if (!option) return; this.selectedTime = option.dataset.time; document.querySelectorAll(".pickup-option").forEach(el => el.classList.toggle("selected", el === option)); });
    document.querySelector("#paymentMethods").addEventListener("change", event => { if (event.target.name !== "paymentMethod") return; document.querySelectorAll(".payment-choice").forEach(choice => choice.classList.toggle("selected", choice.contains(event.target))); const isCash = event.target.value === "Cash at pickup"; document.querySelector("#paymentDisclaimer").textContent = isCash ? "Pay cash at the canteen counter when you collect your order." : `Demo only — no ${event.target.value} payment will be processed. No payment details are requested or stored.`; });
    this.modalAction.addEventListener("click", () => this.handleModalAction());
    document.querySelector("#refreshOrdersButton").addEventListener("click", () => {
      if (this.studentOrders) this.studentOrders.refresh();
    });
    document.querySelector("#myOrdersLink").addEventListener("click", () => {
      if (this.studentOrders) this.studentOrders.refresh();
    });
    document.querySelector("#howItWorks").addEventListener("click", () => { this.modalIcon.textContent = "1·2·3"; this.modalEyebrow.textContent = "EASY AS THAT"; this.modalTitle.textContent = "Order, pick up, enjoy"; this.modalText.textContent = "Choose your food, pick a collection time, and collect your meal from the North Block counter without joining the queue."; document.querySelector("#pickupOptions").hidden = true; document.querySelector("#paymentMethods").hidden = true; document.querySelector("#paymentDisclaimer").hidden = true; this.modalAction.textContent = "Let's order  →"; this.modal.dataset.mode = "info"; this.modal.hidden = false; });
    document.querySelector("#viewAllCategories").addEventListener("click", () => { this.filter = "all"; document.querySelectorAll(".category-card").forEach(card => card.classList.toggle("active", card.dataset.category === "all")); this.renderMenu(); document.querySelector("#menu").scrollIntoView({ behavior: "smooth" }); });
    document.querySelector("#locationButton").addEventListener("click", () => this.notify("North Block canteen selected"));
  }
  get filteredMenu() { return this.system.menu.filter(item => item.available && (this.filter === "all" || item.category === this.filter) && `${item.name} ${item.description}`.toLowerCase().includes(this.search)); }
  renderMenu() { const items = this.filteredMenu; this.menuGrid.innerHTML = items.length ? items.map(item => `<article class="food-item"><div class="food-visual" style="--card-bg:${item.background}"><span class="veg-dot ${item.vegetarian ? "" : "nonveg-dot"}"></span>${item.emoji}</div><div class="food-info"><h3>${item.name}</h3><p>${item.description}</p><div class="food-bottom"><span class="food-price">₹${item.price}</span><button class="add-button" type="button" data-add="${item.id}" aria-label="Add ${item.name}">+</button></div></div></article>`).join("") : '<div class="no-results">No dishes found. Try a different search.</div>'; }
  renderCart() { const cart = this.system.cart; this.cartCount.textContent = cart.count; this.subtotal.textContent = `₹${cart.subtotal}`; this.discount.textContent = `−₹${cart.discount}`; this.discountRow.hidden = cart.discount === 0; this.total.textContent = `₹${cart.total}`; this.checkoutButton.disabled = cart.count === 0; this.cartItems.innerHTML = cart.count ? cart.items.map(({ item, quantity }) => `<div class="cart-item"><span class="cart-item-emoji">${item.emoji}</span><div><p class="cart-item-name">${item.name}</p><p class="cart-item-price">₹${item.price} × ${quantity}</p></div><div class="quantity-control"><button type="button" data-change="-1" data-id="${item.id}" aria-label="Remove one">−</button><span>${quantity}</span><button type="button" data-change="1" data-id="${item.id}" aria-label="Add one">+</button></div></div>`).join("") : '<div class="empty-cart"><span>🛍️</span><b>Your tray is empty</b><p>Add something delicious from the menu.</p></div>'; }
  applyCoupon() { const input = document.querySelector("#couponInput"); const value = input.value.trim().toUpperCase(); if (!this.system.cart.count) return this.notify("Add an item before applying a coupon"); if (value === "CAMPUS10") { this.system.cart.discountRate = .1; this.renderCart(); this.notify("CAMPUS10 applied — 10% off!"); } else { this.notify("Try CAMPUS10 for 10% off"); } }
  openPickupModal() { this.modalIcon.textContent = "✓"; this.modalEyebrow.textContent = "ALMOST THERE"; this.modalTitle.textContent = "Pick your collection time"; this.modalText.textContent = "Your food will be freshly prepared for the slot you choose."; document.querySelector("#pickupOptions").hidden = false; document.querySelector("#paymentMethods").hidden = false; document.querySelector("#paymentDisclaimer").hidden = false; this.modalAction.innerHTML = "Place order <span>→</span>"; this.modal.dataset.mode = "pickup"; this.modal.hidden = false; }
  async handleModalAction() {
    if (this.modal.dataset.mode === "info") { this.closeModal(); document.querySelector("#menu").scrollIntoView({ behavior: "smooth" }); return; }
    if (this.modal.dataset.mode === "complete") { this.closeModal(); document.querySelector("#orders").scrollIntoView({ behavior: "smooth" }); return; }
    if (!this.studentOrders) { this.notify("Order tracking is not available. Please reload the page."); return; }
    this.modalAction.disabled = true;
    try {
      const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;
      const order = await this.studentOrders.placeOrder(this.system.cart, this.selectedTime, paymentMethod);
      this.system.cart.clear();
      this.renderCart();
      this.modalIcon.textContent = "✓";
      this.modalEyebrow.textContent = `ORDER #${order.id} CONFIRMED`;
      this.modalTitle.textContent = "Your order is in the kitchen!";
      this.modalText.textContent = `Status: ${order.status}. Pickup at ${order.pickupTime}. Check “My orders” for live updates. ${paymentMethod === "Cash at pickup" ? "Pay cash when you collect it." : `Payment method: ${paymentMethod}. This demo does not process payments.`}`;
      document.querySelector("#pickupOptions").hidden = true;
      document.querySelector("#paymentMethods").hidden = true;
      document.querySelector("#paymentDisclaimer").hidden = true;
      this.modalAction.disabled = false;
      this.modalAction.textContent = "View my orders";
      this.modal.dataset.mode = "complete";
      this.studentOrders.renderOrders([order, ...this.studentOrders.orders.filter(existing => existing.id !== order.id)]);
      if (this.adminDashboard) this.adminDashboard.refreshOrders();
      this.notify(`Order #${order.id} confirmed`);
    } catch (error) {
      this.modalText.textContent = error.message || "Could not place your order. Please try again.";
      this.notify(this.modalText.textContent);
    } finally {
      this.modalAction.disabled = false;
    }
  }
  closeModal() { this.modal.hidden = true; if (this.modal.dataset.mode === "complete") { this.modal.dataset.mode = "pickup"; this.modalAction.innerHTML = "Place order <span>→</span>"; document.querySelector("#pickupOptions").hidden = false; document.querySelector("#paymentMethods").hidden = false; document.querySelector("#paymentDisclaimer").hidden = false; } }
  notify(message) { this.toast.textContent = message; this.toast.classList.add("show"); clearTimeout(this.toastTimer); this.toastTimer = setTimeout(() => this.toast.classList.remove("show"), 2600); }
  render() { this.renderMenu(); this.renderCart(); }
}

class StudentOrdersController {
  constructor(ui) {
    this.ui = ui;
    this.orders = [];
    this.sessionPromise = null;
    this.refreshTimer = null;
    this.list = document.querySelector("#studentOrdersList");
    this.countBadge = document.querySelector("#myOrdersCount");
  }
  async ensureSession() {
    if (this.sessionPromise) return this.sessionPromise;
    this.sessionPromise = fetch("/api/student/session", {
      method: "GET",
      credentials: "same-origin",
      headers: { Accept: "application/json" }
    }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Sign in again to view your orders.");
    }).catch(error => {
      this.sessionPromise = null;
      throw error;
    });
    return this.sessionPromise;
  }
  start() {
    window.clearInterval(this.refreshTimer);
    this.refresh();
    this.refreshTimer = window.setInterval(() => this.refresh(), 5000);
  }
  stop() {
    window.clearInterval(this.refreshTimer);
    this.refreshTimer = null;
  }
  async logout() {
    this.stop();
    try {
      await fetch("/api/student/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { Accept: "application/json" }
      });
    } catch {
      this.ui.notify("Could not clear the student order session. Check the server connection.");
    } finally {
      this.sessionPromise = null;
      this.orders = [];
      this.renderOrders();
    }
  }
  async placeOrder(cart, pickupTime, paymentMethod) {
    await this.ensureSession();
    const response = await fetch("/api/student/orders", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        items: cart.items.map(({ item, quantity }) => ({ id: item.id, quantity })),
        pickupTime,
        paymentMethod,
        coupon: cart.discountRate ? "CAMPUS10" : ""
      })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not place your order.");
    return new Order(result.order);
  }
  async refresh() {
    if (!document.body.classList.contains("logged-in")) return;
    try {
      await this.ensureSession();
      let response = await fetch("/api/student/orders", { credentials: "same-origin", headers: { Accept: "application/json" } });
      if (response.status === 401) {
        this.sessionPromise = null;
        await this.ensureSession();
        response = await fetch("/api/student/orders", { credentials: "same-origin", headers: { Accept: "application/json" } });
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load your order status.");
      this.orders = result.orders.map(order => new Order(order)).reverse();
      this.renderOrders();
    } catch (error) {
      this.list.innerHTML = `<div class="student-orders-empty"><b>Order status unavailable</b><p>${error.message}. Check that the canteen server is running.</p></div>`;
    }
  }
  renderOrders(orders = this.orders) {
    this.orders = orders;
    const activeCount = orders.filter(order => order.status !== "Collected").length;
    this.countBadge.textContent = activeCount;
    this.countBadge.hidden = activeCount === 0;
    if (orders.length === 0) {
      this.list.innerHTML = '<div class="student-orders-empty"><span>🛍️</span><b>No orders yet</b><p>Your placed orders and their status will show up here.</p><a href="#menu">Browse the menu →</a></div>';
      return;
    }
    this.list.innerHTML = orders.map(order => {
      const itemSummary = order.items.map(({ item, quantity }) => `${item.name} × ${quantity}`).join(", ");
      const placedAt = order.createdAt.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
      const paymentSummary = order.paymentMethod === "Cash at pickup" ? "Cash due at pickup" : `${order.paymentMethod} · demo, not charged`;
      return `<article class="student-order-card">
        <div class="student-order-main">
          <div class="student-order-title"><b>Order #${order.id}</b><span class="student-order-status" data-status="${order.status}">${order.status}</span></div>
          <p class="student-order-meta">Placed ${placedAt} · Pickup ${order.pickupTime} · Total ₹${order.total}</p>
          <p class="student-order-items">${itemSummary}</p>
          <p class="student-order-payment">${paymentSummary}</p>
        </div>
      </article>`;
    }).join("");
  }
}

class AdminDashboard {
  constructor(system, ui) {
    this.system = system;
    this.ui = ui;
    this.orders = [];
    this.refreshTimer = null;
    this.role = "admin";
    this.section = document.querySelector("#adminDashboard");
    this.toggleButton = document.querySelector("#adminToggle");
    this.authBackdrop = document.querySelector("#adminAuthBackdrop");
    this.loginForm = document.querySelector("#adminLoginForm");
    this.loginError = document.querySelector("#adminLoginError");
    this.passwordInput = document.querySelector("#adminPassword");
    this.returnToStudent = false;
    this.toggleButton.addEventListener("click", () => this.toggle());
    document.querySelector("#closeAdminAuth").addEventListener("click", () => this.closeAuth());
    this.authBackdrop.addEventListener("click", event => { if (event.target === this.authBackdrop) this.closeAuth(); });
    this.loginForm.addEventListener("submit", event => this.signIn(event));
    document.querySelector("#adminLogout").addEventListener("click", () => this.signOut());
    document.addEventListener("keydown", event => { if (event.key === "Escape") this.closeAuth(); });
    document.querySelector("#studentAccountList").addEventListener("click", event => {
      const button = event.target.closest("[data-reset-email]");
      if (!button) return;
      this.resetEmail = button.dataset.resetEmail;
      document.querySelector("#resetStudentEmail").textContent = this.resetEmail;
      document.querySelector("#temporaryStudentPassword").value = "";
      document.querySelector("#studentPasswordResetForm").hidden = false;
      document.querySelector("#temporaryStudentPassword").focus();
    });
    document.querySelector("#cancelStudentReset").addEventListener("click", () => {
      document.querySelector("#studentPasswordResetForm").hidden = true;
      this.resetEmail = "";
    });
    document.querySelector("#studentPasswordResetForm").addEventListener("submit", event => this.resetStudentPassword(event));
    document.querySelector("#adminMenuItems").addEventListener("click", event => {
      const button = event.target.closest("[data-availability]");
      if (!button) return;
      const item = this.system.menu.find(menuItem => menuItem.id === Number(button.dataset.availability));
      if (!item) return;
      item.available = !item.available;
      this.ui.renderMenu();
      this.render();
    });
    document.querySelector("#adminOrderRows").addEventListener("change", event => {
      const select = event.target.closest("[data-order-status]");
      if (!select) return;
      this.updateOrderStatus(select);
    });
  }
  async toggle() {
    if (document.body.classList.contains("admin-mode")) {
      this.leaveDashboard();
      return;
    }
    await this.requestAccess();
  }
  async requestAccess() {
    try {
      const response = await fetch("/api/admin/session", { credentials: "same-origin", headers: { Accept: "application/json" } });
      if (response.ok) {
        this.enterDashboard();
        return;
      }
      if (response.status !== 401) throw new Error("Admin sign-in service is unavailable.");
      this.openAuth();
    } catch {
      this.openAuth("Start the local server with npm start, then open http://127.0.0.1:3000.");
    }
  }
  openAuth(message = "") {
    this.loginError.textContent = message;
    this.authBackdrop.hidden = false;
    this.passwordInput.focus();
  }
  closeAuth() {
    this.authBackdrop.hidden = true;
    this.passwordInput.value = "";
    this.loginError.textContent = "";
  }
  async signIn(event) {
    event.preventDefault();
    this.loginError.textContent = "";
    const submitButton = this.loginForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ username: "admin", password: this.passwordInput.value })
      });
      const result = await response.json();
      if (!response.ok) {
        this.loginError.textContent = result.error || "Admin sign-in failed.";
        this.passwordInput.select();
        return;
      }
      this.closeAuth();
      this.enterDashboard();
    } catch {
      this.loginError.textContent = "Cannot reach the admin server. Start it with npm start and try again.";
    } finally {
      submitButton.disabled = false;
    }
  }
  enterDashboard(role = "admin") {
    this.returnToStudent = document.body.classList.contains("logged-in");
    this.role = role;
    document.body.classList.add("logged-in", "admin-mode");
    document.body.classList.toggle("staff-mode", role === "staff");
    this.section.hidden = false;
    this.toggleButton.setAttribute("aria-pressed", "true");
    this.toggleButton.textContent = role === "staff" ? "Staff dashboard" : "Student menu";
    document.querySelector("#adminTitle").textContent = role === "staff" ? "Staff order dashboard" : "Admin dashboard";
    document.querySelector("#adminLogout").textContent = role === "staff" ? "Sign out staff" : "Sign out admin";
    this.refreshOrders();
    window.clearInterval(this.refreshTimer);
    this.refreshTimer = window.setInterval(() => this.refreshOrders(), 5000);
  }
  leaveDashboard() {
    window.clearInterval(this.refreshTimer);
    this.refreshTimer = null;
    document.body.classList.remove("admin-mode");
    document.body.classList.remove("staff-mode");
    this.section.hidden = true;
    this.toggleButton.setAttribute("aria-pressed", "false");
    this.toggleButton.textContent = "Admin sign in";
    document.querySelector("#adminTitle").textContent = "Admin dashboard";
    document.querySelector("#adminLogout").textContent = "Sign out admin";
  }
  async signOut() {
    const button = document.querySelector("#adminLogout");
    button.disabled = true;
    try {
      const response = await fetch(`/api/${this.role}/logout`, {
        method: "POST",
        credentials: "same-origin",
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error("Admin sign-out failed.");
      this.leaveDashboard();
      if (!this.returnToStudent) document.body.classList.remove("logged-in");
      this.ui.notify("Admin signed out");
    } catch {
      this.ui.notify("Could not sign out. Check that the local server is running.");
    } finally {
      button.disabled = false;
    }
  }
  async refreshOrders() {
    try {
      const response = await fetch(`/api/${this.role}/orders`, { credentials: "same-origin", headers: { Accept: "application/json" } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load canteen orders.");
      this.orders = result.orders.map(order => new Order(order));
      this.render();
      if (this.role === "admin") await this.refreshStudentAccounts();
    } catch (error) {
      if (document.body.classList.contains("admin-mode")) this.ui.notify(error.message);
    }
  }
  async updateOrderStatus(select) {
    const orderId = Number(select.dataset.orderStatus);
    select.disabled = true;
    try {
      const response = await fetch(`/api/${this.role}/orders/${orderId}`, {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status: select.value })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update this order.");
      await this.refreshOrders();
      if (this.ui.studentOrders) this.ui.studentOrders.refresh();
    } catch (error) {
      this.ui.notify(error.message);
      this.refreshOrders();
    } finally {
      select.disabled = false;
    }
  }
  async resetStudentPassword(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const passwordInput = document.querySelector("#temporaryStudentPassword");
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      const response = await fetch("/api/admin/students/reset-password", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: this.resetEmail, password: passwordInput.value })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not reset the student password.");
      form.hidden = true;
      this.resetEmail = "";
      passwordInput.value = "";
      this.ui.notify("Temporary student password set. Share it with the student directly.");
    } catch (error) {
      this.ui.notify(error.message);
    } finally {
      submit.disabled = false;
    }
  }
  render() {
    document.querySelector("#adminOrderCount").textContent = this.orders.length;
    document.querySelector("#adminRevenue").textContent = `₹${this.orders.reduce((sum, order) => sum + order.total, 0)}`;
    document.querySelector("#adminAvailableCount").textContent = this.system.menu.filter(item => item.available).length;
    const rows = document.querySelector("#adminOrderRows");
    const orders = this.orders;
    document.querySelector("#adminOrdersEmpty").hidden = orders.length > 0;
    rows.innerHTML = orders.map(order => {
      const items = order.items.map(({ item, quantity }) => `${item.name} × ${quantity}`).join(", ");
      const time = order.createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return `<tr><td><b>#${order.id}</b><small>${time} · pickup ${order.pickupTime}</small></td><td>${items}</td><td>₹${order.total}</td><td>${order.paymentMethod}<small>${order.paymentStatus}</small></td><td><select data-order-status="${order.id}" aria-label="Status for order ${order.id}">${["Received", "Preparing", "Ready", "Collected"].map(status => `<option${order.status === status ? " selected" : ""}>${status}</option>`).join("")}</select></td></tr>`;
    }).join("");
    if (this.role === "admin") {
      document.querySelector("#adminMenuItems").innerHTML = this.system.menu.map(item => `<div class="admin-menu-row"><span class="admin-dish-emoji">${item.emoji}</span><span class="admin-dish-name"><b>${item.name}</b><small>₹${item.price} · ${item.category}</small></span><button type="button" class="availability-button${item.available ? " is-available" : ""}" data-availability="${item.id}" aria-pressed="${item.available}">${item.available ? "Available" : "Hidden"}</button></div>`).join("");
    }
  }
  async refreshStudentAccounts() {
    const response = await fetch("/api/admin/students", { credentials: "same-origin", headers: { Accept: "application/json" } });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load student accounts.");
    const list = document.querySelector("#studentAccountList");
    if (result.accounts.length === 0) {
      list.innerHTML = '<p class="admin-help">No student accounts have been created yet.</p>';
      return;
    }
    list.innerHTML = result.accounts.map(account => `
      <div class="student-account-row">
        <span><b>${escapeHtml(account.name)}</b><small>${escapeHtml(account.email)}</small></span>
        <button type="button" data-reset-email="${escapeHtml(account.email)}">Set temporary password</button>
      </div>
    `).join("");
  }
}

document.addEventListener("DOMContentLoaded", () => { const system = new CanteenSystem(); const ui = new UIController(system); const studentOrders = new StudentOrdersController(ui); ui.studentOrders = studentOrders; const adminDashboard = new AdminDashboard(system, ui); ui.adminDashboard = adminDashboard; const profile = new ProfileController(ui); const login = new LoginController(); login.profileController = profile; login.studentOrders = studentOrders; login.adminDashboard = adminDashboard; profile.loginController = login; });
