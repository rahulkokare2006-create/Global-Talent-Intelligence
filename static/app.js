/* ==========================================================================
   Team Aura — Landing & Login Interactions (static/app.js)
   Tries backend /api/login & /api/register first; gracefully falls back to
   local demo session storage so offline hackathon demos never fail.
   ========================================================================== */
(function () {
  "use strict";

  const SESSION_KEY = "team_aura_session";

  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.hidden = true;
    }, 3200);
  }

  function saveSession(session) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (_err) {
      // Ignore storage quota errors on restricted browsers
    }
  }

  function routeForRole(role) {
    if (role === "industry") {
      window.location.href = "industry/index.html";
      return;
    }
    showToast(
      "Signed in as " + role + " (demo). Opening Industry workspace for preview."
    );
  }

  // Auth tab switching
  const tabBtns = document.querySelectorAll("[data-auth-tab]");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const target = btn.getAttribute("data-auth-tab");
      tabBtns.forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (loginForm && registerForm) {
        loginForm.hidden = target !== "login";
        registerForm.hidden = target !== "register";
      }
    });
  });

  // Login submit
  if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const status = document.getElementById("auth-status");
      const email = document.getElementById("login-email").value.trim();
      const password = document.getElementById("login-password").value;
      const role = document.getElementById("login-role").value;

      if (!email || !password) {
        status.textContent = "Please enter both email and password.";
        return;
      }

      status.textContent = "Signing in...";
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email, password: password, role: role }),
        });
        if (!res.ok) throw new Error("Backend auth unavailable");
        const data = await res.json();
        saveSession({
          mode: "live",
          token: data.token || null,
          user_id: data.user_id || null,
          alias: data.alias || email.split("@")[0],
          role: data.role || role,
          email: email,
        });
        status.textContent = "Signed in. Redirecting...";
        routeForRole(data.role || role);
      } catch (_err) {
        // Offline demo fallback
        saveSession({
          mode: "demo",
          token: "demo-local-token",
          user_id:
            role === "industry"
              ? "33333333-3333-4333-8333-333333333333"
              : "11111111-1111-4111-8111-111111111111",
          alias: role === "industry" ? "Meridian Cloud Systems" : email.split("@")[0],
          role: role,
          email: email,
        });
        status.textContent = "Demo mode active (API offline). Redirecting...";
        routeForRole(role);
      }
    });
  }

  // Register submit
  if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
      event.preventDefault();
      const status = document.getElementById("reg-status");
      const role = document.getElementById("reg-role").value;
      const alias = document.getElementById("reg-alias").value.trim();
      const email = document.getElementById("reg-email").value.trim();
      const password = document.getElementById("reg-password").value;

      if (!alias || !email || password.length < 6) {
        status.textContent = "Provide an alias, email, and a password (6+ chars).";
        return;
      }

      status.textContent = "Creating account...";
      try {
        const res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            role: role,
            alias: alias,
            email: email,
            password: password,
          }),
        });
        if (!res.ok) throw new Error("Backend register unavailable");
        const data = await res.json();
        saveSession({
          mode: "live",
          token: data.token || null,
          user_id: data.user_id || null,
          alias: alias,
          role: role,
          email: email,
        });
        status.textContent = "Account created for alias " + alias + ".";
        routeForRole(role);
      } catch (_err) {
        saveSession({
          mode: "demo",
          token: "demo-local-token",
          user_id: "demo-" + Date.now(),
          alias: alias,
          role: role,
          email: email,
        });
        status.textContent = "Demo account saved locally as " + alias + ".";
        routeForRole(role);
      }
    });
  }

  // One-click demo button for judges
  const demoBtn = document.getElementById("demo-industry-btn");
  if (demoBtn) {
    demoBtn.addEventListener("click", function () {
      saveSession({
        mode: "demo",
        token: "demo-local-token",
        user_id: "33333333-3333-4333-8333-333333333333",
        alias: "Meridian Cloud Systems",
        role: "industry",
        email: "recruiter@meridian.example",
      });
      window.location.href = "industry/index.html";
    });
  }
})();
