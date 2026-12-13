window.SigmaAuth = (function () {
  const C = window.SigmaConfig;

  let authMode = "login";

  function getSession() {
    const raw = sessionStorage.getItem(C.SESSION_KEY) || localStorage.getItem(C.SESSION_KEY);
    return C.safeParse(raw, null);
  }

  function setSession(userObj, remember) {
    const payload = JSON.stringify(userObj);
    sessionStorage.setItem(C.SESSION_KEY, payload);
    if (remember) {
      localStorage.setItem(C.SESSION_KEY, payload);
      if (userObj.email) {
        localStorage.setItem(C.REMEMBER_EMAIL_KEY, userObj.email);
      }
    } else {
      localStorage.removeItem(C.SESSION_KEY);
    }
  }

  function clearSession() {
    sessionStorage.removeItem(C.SESSION_KEY);
    localStorage.removeItem(C.SESSION_KEY);
  }

  function getUsers() {
    const list = C.safeParse(localStorage.getItem(C.DB_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function saveUsers(users) {
    localStorage.setItem(C.DB_KEY, JSON.stringify(users));
  }

  function hashPassword(password, salt) {
    const input = `${salt || "sigma"}::${String(password || "")}`;
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + (i % 7);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(8, "0")}`;
  }

  function verifyPasswordRecord(user, plainPassword) {
    const pwd = String(plainPassword || "");
    if (!user) return false;
    if (user.passwordHash && user.passwordSalt) {
      return hashPassword(pwd, user.passwordSalt) === user.passwordHash;
    }
    return String(user.password || "") === pwd;
  }

  function getBans() {
    return C.safeParse(localStorage.getItem(C.BANS_KEY), {});
  }

  function saveBans(bans) {
    localStorage.setItem(C.BANS_KEY, JSON.stringify(bans));
  }

  function isUserBanned(email) {
    const key = C.normalizeEmail(email);
    if (!key || C.isFounderEmail(key)) return null;
    const bans = getBans();
    const record = bans[key];
    if (!record) return null;
    if (record.permanent) return record;
    if (record.until && Date.now() < record.until) return record;
    delete bans[key];
    saveBans(bans);
    return null;
  }

  function getBiometricCredential() {
    return C.safeParse(localStorage.getItem(C.BIO_CRED_KEY), null);
  }

  function hasBiometricSupport() {
    return Boolean(
      window.PublicKeyCredential &&
      navigator.credentials &&
      typeof navigator.credentials.create === "function" &&
      typeof navigator.credentials.get === "function"
    );
  }

  function randomChallengeBytes(len = 32) {
    const arr = new Uint8Array(len);
    crypto.getRandomValues(arr);
    return arr;
  }

  function bytesToBase64(bytes) {
    let bin = "";
    const view = new Uint8Array(bytes);
    for (let i = 0; i < view.length; i++) {
      bin += String.fromCharCode(view[i]);
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return arr;
  }

  function renderBiometricStatus() {
    const badgeEl = document.getElementById("sigma-bio-status-badge");
    const authBtn = document.getElementById("sigma-bio-auth-btn");
    const registerBtn = document.getElementById("sigma-bio-register-btn");
    if (!badgeEl || !authBtn || !registerBtn) return;

    const cred = getBiometricCredential();
    if (!hasBiometricSupport()) {
      badgeEl.textContent = "No compatible aquí";
      authBtn.disabled = true;
      registerBtn.disabled = true;
      return;
    }

    authBtn.disabled = false;
    registerBtn.disabled = false;
    if (cred && cred.rawId) {
      badgeEl.textContent = cred.label || "Huella / Face ID lista";
    } else {
      badgeEl.textContent = "Sin registrar";
    }
  }

  function getAuthMode() {
    return authMode;
  }

  function setAuthMode(mode) {
    authMode = mode;
    const tabs = document.querySelectorAll(".sigma-auth-tab");
    const titleEl = document.getElementById("sigma-auth-title");
    const subtitleEl = document.getElementById("sigma-auth-subtitle");
    const nameField = document.getElementById("sigma-name-field");
    const nameInput = document.getElementById("sigma-name");
    const passwordField = document.getElementById("sigma-password-field");
    const passwordInput = document.getElementById("sigma-password");
    const optionsRow = document.getElementById("sigma-auth-options");
    const submitBtn = document.getElementById("sigma-auth-submit");
    const feedbackEl = document.getElementById("sigma-auth-feedback");

    tabs.forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
    C.setFeedback(feedbackEl, "", false);

    if (mode === "login") {
      titleEl.textContent = "Iniciar sesión";
      subtitleEl.textContent = "Accede a tu cuenta de Sigma Fitness.";
      nameField.classList.add("sigma-hidden");
      nameInput.required = false;
      passwordField.classList.remove("sigma-hidden");
      passwordInput.required = true;
      optionsRow.classList.remove("sigma-hidden");
      submitBtn.innerHTML = `<i data-lucide="log-in" class="lucide-ico-sm"></i><span>Entrar</span>`;
    } else if (mode === "register") {
      titleEl.textContent = "Crear cuenta";
      subtitleEl.textContent = "Regístrate en Sigma Fitness para entrenar y conectar.";
      nameField.classList.remove("sigma-hidden");
      nameInput.required = true;
      passwordField.classList.remove("sigma-hidden");
      passwordInput.required = true;
      optionsRow.classList.remove("sigma-hidden");
      submitBtn.innerHTML = `<i data-lucide="user-plus" class="lucide-ico-sm"></i><span>Crear cuenta</span>`;
    } else {
      titleEl.textContent = "Recuperar contraseña";
      subtitleEl.textContent = "Ingresa tu correo registrado para restablecer tu contraseña.";
      nameField.classList.add("sigma-hidden");
      nameInput.required = false;
      passwordField.classList.add("sigma-hidden");
      passwordInput.required = false;
      optionsRow.classList.add("sigma-hidden");
      submitBtn.innerHTML = `<i data-lucide="key-round" class="lucide-ico-sm"></i><span>Restablecer acceso</span>`;
    }

    C.refreshIcons();
  }

  function isCurrentUserFounder() {
    const s = getSession();
    return Boolean(s && C.isFounderEmail(s.email));
  }

  function isCurrentUserVerified(profile) {
    const s = getSession();
    if (s && C.isFounderEmail(s.email)) return true;
    return Boolean(profile && profile.verified);
  }

  function getVerifiedLabelText(profile) {
    const s = getSession();
    if (s && C.isFounderEmail(s.email)) {
      return C.VERIFIED_TRAINER_LABEL;
    }
    return C.VERIFIED_TRAINER_LABEL;
  }

function syncHeaderAndNavigation(session) {
    const userLabel = document.getElementById("sigma-header-user");
    const authSection = document.getElementById("sigma-auth-section");
    const appSection = document.getElementById("sigma-app-section");
    const bottomNav = document.getElementById("sigma-bottom-nav");
    const logoutBtn = document.getElementById("sigma-logout-btn");
    const modMenuItem = document.getElementById("sigma-mod-menu-item");

    if (session && session.email) {
      const founder = C.isFounderEmail(session.email);
      if (userLabel) {
        userLabel.textContent = session.name || session.email;
        userLabel.classList.remove("sigma-hidden");
      }
      if (logoutBtn) logoutBtn.classList.remove("sigma-hidden");
      if (authSection) authSection.classList.add("sigma-hidden");
      if (appSection) appSection.classList.remove("sigma-hidden");
      if (bottomNav) bottomNav.classList.remove("sigma-hidden");
      if (modMenuItem) {
        modMenuItem.classList.toggle("sigma-hidden", !founder);
      }
      renderBiometricStatus();
    } else {
      if (userLabel) {
        userLabel.textContent = "";
        userLabel.classList.add("sigma-hidden");
      }
      if (logoutBtn) logoutBtn.classList.add("sigma-hidden");
      if (authSection) authSection.classList.remove("sigma-hidden");
      if (appSection) appSection.classList.add("sigma-hidden");
      if (bottomNav) bottomNav.classList.add("sigma-hidden");
      if (modMenuItem) {
        modMenuItem.classList.add("sigma-hidden");
      }
      const savedEmail = localStorage.getItem(C.REMEMBER_EMAIL_KEY) || C.FOUNDER_EMAIL;
      const emailInput = document.getElementById("sigma-email");
      const rememberCheck = document.getElementById("sigma-remember-me");
      if (emailInput && !emailInput.value && savedEmail) {
        emailInput.value = savedEmail;
      }
      if (rememberCheck) {
        rememberCheck.checked = Boolean(localStorage.getItem(C.REMEMBER_EMAIL_KEY));
      }
      renderBiometricStatus();
    }
    C.refreshIcons();
  }

  return {
    getSession,
    setSession,
    clearSession,
    getUsers,
    saveUsers,
    hashPassword,
    verifyPasswordRecord,
    getBans,
    saveBans,
    isUserBanned,
    getBiometricCredential,
    hasBiometricSupport,
    randomChallengeBytes,
    bytesToBase64,
    base64ToBytes,
    renderBiometricStatus,
    getAuthMode,
    setAuthMode,
    isCurrentUserFounder,
    isCurrentUserVerified,
    getVerifiedLabelText,
    syncHeaderAndNavigation
  };
})();
