(function () {
  const C = window.SigmaConfig;
  const A = window.SigmaAuth;
  const F = window.SigmaFeed;
  const CH = window.SigmaChat;

  const SECTION_MAP = {
    feed: "sigma-feed-view",
    routines: "sigma-routines-section",
    methods: "sigma-methods-section",
    diets: "sigma-diets-section",
    coaches: "sigma-coaches-section",
    messages: "sigma-messages-section",
    profile: "sigma-profile-section",
    settings: "sigma-settings-section",
    pro: "sigma-pro-section"
  };

  let currentTab = "feed";

  function closeAllKebabMenus(exceptEl = null) {
    document.querySelectorAll(".sigma-kebab-menu.open").forEach((menu) => {
      if (menu !== exceptEl) menu.classList.remove("open");
    });
  }
  function closeAllKebabMenus(exceptEl = null) {
    document.querySelectorAll(".sigma-kebab-menu.open").forEach((menu) => {
      if (menu !== exceptEl) menu.classList.remove("open");
    });
  }

  function showSocialShellAndHideLogin() {
    const loginScreen = document.getElementById("sigma-login-screen");
    const socialScreen = document.getElementById("sigma-social-screen");
    const feedView = document.getElementById("sigma-feed-view");
    const profileSection = document.getElementById("sigma-profile-section");

    if (loginScreen) loginScreen.classList.add("sigma-hidden");
    if (socialScreen) socialScreen.classList.remove("sigma-hidden");
    if (feedView) feedView.classList.remove("sigma-hidden");
    if (profileSection) profileSection.classList.add("sigma-hidden");
  }

  function navigateToTab(tabName, opts = {}) {
    const targetTab = SECTION_MAP[tabName] ? tabName : "feed";
    currentTab = targetTab;
  function navigateToTab(tabName, opts = {}) {
    const targetTab = SECTION_MAP[tabName] ? tabName : "feed";
    currentTab = targetTab;
    showSocialShellAndHideLogin();

    Object.entries(SECTION_MAP).forEach(([key, secId]) => {
    Object.entries(SECTION_MAP).forEach(([key, secId]) => {
      const el = document.getElementById(secId);
      if (el) el.classList.toggle("sigma-hidden", key !== targetTab);
    });

    document.querySelectorAll(".sigma-nav-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.navTab === targetTab);
    });

    document.querySelectorAll(".sigma-bottom-tab").forEach((tabBtn) => {
      tabBtn.classList.toggle("active", tabBtn.dataset.bottomTab === targetTab);
    });

    if (targetTab === "feed") {
      F.renderFeed();
      F.syncComposerAvatar();
    } else if (targetTab === "routines") {
      CH.renderRoutinesView(opts.routineId || "");
    } else if (targetTab === "methods") {
      CH.renderMethodsView(opts.methodId || "");
    } else if (targetTab === "coaches") {
      CH.renderCoachesView();
    } else if (targetTab === "messages") {
      CH.renderChatThreads();
      CH.renderChatMessages();
    } else if (targetTab === "profile") {
      F.renderProfileView();
    } else if (targetTab === "settings") {
      CH.renderModerationPanel();
    } else if (targetTab === "pro") {
      CH.renderProPlansGrid();
      CH.renderPaymentMethodsAndDetails();
      CH.renderProStatus();
    }

    C.refreshIcons();
  }

  function bindAuthEvents() {
    document.querySelectorAll(".sigma-auth-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        A.setAuthMode(tab.dataset.mode || "login");
      });
    });

    const togglePwdBtn = document.getElementById("sigma-toggle-password");
    const pwdInput = document.getElementById("sigma-password");
    if (togglePwdBtn && pwdInput) {
      togglePwdBtn.addEventListener("click", () => {
        const isPwd = pwdInput.type === "password";
        pwdInput.type = isPwd ? "text" : "password";
        togglePwdBtn.innerHTML = `<i data-lucide="${isPwd ? "eye-off" : "eye"}" class="lucide-ico-sm"></i>`;
        C.refreshIcons();
      });
    }

    const authForm = document.getElementById("sigma-auth-form");
    if (authForm) {
      authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const mode = A.getAuthMode();
        const email = C.normalizeEmail(document.getElementById("sigma-email")?.value || "");
        const nameInput = document.getElementById("sigma-name");
        const passwordInput = document.getElementById("sigma-password");
        const remember = Boolean(document.getElementById("sigma-remember-me")?.checked);
        const feedback = document.getElementById("sigma-auth-feedback");

        if (!email) {
          C.setFeedback(feedback, "Ingresa tu correo electrónico.", false);
          return;
        }

        const banRecord = A.isUserBanned(email);
        if (banRecord) {
          const msg = banRecord.permanent
            ? `Cuenta restringida de forma permanente. Motivo: ${banRecord.reason || "Normas SF"}.`
            : `Cuenta restringida temporalmente. Motivo: ${banRecord.reason || "Normas SF"}.`;
          C.setFeedback(feedback, msg, false);
          return;
        }

        const users = A.getUsers();

        if (mode === "register") {
          const name = (nameInput?.value || "").trim();
          const password = String(passwordInput?.value || "");
          if (!name) {
            C.setFeedback(feedback, "Ingresa tu nombre completo.", false);
            return;
          }
          if (password.length < 4) {
            C.setFeedback(feedback, "La contraseña debe tener al menos 4 caracteres.", false);
            return;
          }
          const existing = users.find((u) => C.normalizeEmail(u.email) === email);
          if (existing) {
            C.setFeedback(feedback, "Ese correo ya está registrado. Inicia sesión.", false);
            return;
          }

          const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
          const newUser = {
            id: `usr-${Date.now()}`,
            name,
            email,
            passwordSalt: salt,
            passwordHash: A.hashPassword(password, salt),
            isFounder: C.isFounderEmail(email)
          };
          users.push(newUser);
          A.saveUsers(users);

          const prof = F.getProfile();
          prof.name = name;
          if (C.isFounderEmail(email)) {
            prof.verified = true;
            prof.verificationStatus = "verified";
            prof.verificationCategory = C.VERIFIED_TRAINER_LABEL;
          }
          F.saveProfile(prof);

          const sessionObj = { id: newUser.id, name: newUser.name, email: newUser.email };
          A.setSession(sessionObj, remember);
          C.setFeedback(feedback, "¡Cuenta creada! Entrando a Sigma Fitness...", true);
          A.syncHeaderAndNavigation(sessionObj);
          navigateToTab("feed");
          return;
        }

        if (mode === "recover") {
          const found = users.find((u) => C.normalizeEmail(u.email) === email);
          if (!found) {
            C.setFeedback(feedback, "No encontramos una cuenta con ese correo.", false);
            return;
          }
          const tempPass = "SigmaSF2026";
          const salt = `${Date.now().toString(36)}_rec`;
          found.passwordSalt = salt;
          found.passwordHash = A.hashPassword(tempPass, salt);
          delete found.password;
          A.saveUsers(users);
          if (passwordInput) {
            passwordInput.value = tempPass;
            passwordInput.type = "text";
          }
          A.setAuthMode("login");
          C.setFeedback(document.getElementById("sigma-auth-feedback"), `Clave temporal asignada: ${tempPass} (puedes cambiarla al entrar).`, true);
          return;
        }

        const password = String(passwordInput?.value || "");
        const matched = users.find((u) => C.normalizeEmail(u.email) === email);

        if (matched) {
          if (!A.verifyPasswordRecord(matched, password)) {
            C.setFeedback(feedback, "Contraseña incorrecta.", false);
            return;
          }
          const sessionObj = { id: matched.id, name: matched.name, email: matched.email };
          A.setSession(sessionObj, remember);
          A.syncHeaderAndNavigation(sessionObj);
          navigateToTab("feed");
          return;
        }

        if (C.isFounderEmail(email) && password.length >= 4) {
          const salt = `${Date.now().toString(36)}_founder`;
          const founderUser = {
            id: "usr-founder",
            name: "Juan Luis Rodríguez",
            email: C.FOUNDER_EMAIL,
            passwordSalt: salt,
            passwordHash: A.hashPassword(password, salt),
            isFounder: true
          };
          users.push(founderUser);
          A.saveUsers(users);
          const sessionObj = { id: founderUser.id, name: founderUser.name, email: founderUser.email };
          A.setSession(sessionObj, remember);
          A.syncHeaderAndNavigation(sessionObj);
          navigateToTab("feed");
          return;
        }

        C.setFeedback(feedback, "Usuario no encontrado. Crea una cuenta en la pestaña Registro.", false);
      });
    }

    const bioAuthBtn = document.getElementById("sigma-bio-auth-btn");
    const bioRegBtn = document.getElementById("sigma-bio-register-btn");

    if (bioRegBtn) {
      bioRegBtn.addEventListener("click", async () => {
        const feedback = document.getElementById("sigma-auth-feedback");
        if (!A.hasBiometricSupport()) {
          C.setFeedback(feedback, "Biometría no compatible en este dispositivo.", false);
          return;
        }
        try {
          const email = C.normalizeEmail(document.getElementById("sigma-email")?.value || localStorage.getItem(C.REMEMBER_EMAIL_KEY) || C.FOUNDER_EMAIL);
          const cred = await navigator.credentials.create({
            publicKey: {
              challenge: A.randomChallengeBytes(32),
              rp: { name: "Sigma Fitness" },
              user: {
                id: A.randomChallengeBytes(16),
                name: email,
                displayName: email
              },
              pubKeyCredParams: [{ type: "public-key", alg: -7 }],
              authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "preferred" },
              timeout: 60000
            }
          });
          if (cred && cred.rawId) {
            localStorage.setItem(C.BIO_CRED_KEY, JSON.stringify({
              rawId: A.bytesToBase64(cred.rawId),
              email,
              label: "Biometría registrada"
            }));
            A.renderBiometricStatus();
            C.setFeedback(feedback, "Huella / Face ID registrada en este dispositivo.", true);
          }
        } catch (_err) {
          C.setFeedback(feedback, "No se completó el registro biométrico.", false);
        }
      });
    }

    if (bioAuthBtn) {
      bioAuthBtn.addEventListener("click", async () => {
        const feedback = document.getElementById("sigma-auth-feedback");
        const storedCred = A.getBiometricCredential();
        if (!A.hasBiometricSupport() || !storedCred || !storedCred.rawId) {
          C.setFeedback(feedback, "Primero registra tu huella o Face ID en este dispositivo.", false);
          return;
        }
        try {
          const assertion = await navigator.credentials.get({
            publicKey: {
              challenge: A.randomChallengeBytes(32),
              allowCredentials: [{
                type: "public-key",
                id: A.base64ToBytes(storedCred.rawId)
              }],
              userVerification: "preferred",
              timeout: 60000
            }
          });
          if (assertion) {
            const targetEmail = C.normalizeEmail(storedCred.email || C.FOUNDER_EMAIL);
            const ban = A.isUserBanned(targetEmail);
            if (ban) {
              C.setFeedback(feedback, "Esta cuenta tiene una restricción activa.", false);
              return;
            }
            const users = A.getUsers();
            const u = users.find((item) => C.normalizeEmail(item.email) === targetEmail);
            const sessionObj = u
              ? { id: u.id, name: u.name, email: u.email }
              : { id: "usr-founder", name: "Juan Luis Rodríguez", email: C.FOUNDER_EMAIL };
            A.setSession(sessionObj, true);
            A.syncHeaderAndNavigation(sessionObj);
            navigateToTab("feed");
          }
        } catch (_err) {
          C.setFeedback(feedback, "Verificación biométrica cancelada o no disponible.", false);
        }
      });
    }

    const logoutBtn = document.getElementById("sigma-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        A.clearSession();
        A.syncHeaderAndNavigation(null);
      });
    }
  }

  function bindNavigationAndChromeEvents() {
    document.querySelectorAll("[data-nav-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateToTab(btn.dataset.navTab);
      });
    });

    document.querySelectorAll("[data-bottom-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateToTab(btn.dataset.bottomTab);
      });
    });

    const moreMenuBtn = document.getElementById("sigma-more-menu-btn");
    const moreMenu = document.getElementById("sigma-more-menu");
    if (moreMenuBtn && moreMenu) {
      moreMenuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = !moreMenu.classList.contains("open");
        closeAllKebabMenus(moreMenu);
        moreMenu.classList.toggle("open", willOpen);
      });

      moreMenu.addEventListener("click", (e) => {
        const item = e.target.closest("[data-menu-tab]");
        if (!item) return;
        const tab = item.dataset.menuTab;
        moreMenu.classList.remove("open");
        if (tab === "moderation") {
          navigateToTab("settings");
          CH.renderModerationPanel();
          return;
        }
        navigateToTab(tab);
      });
    }

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".sigma-kebab-wrap")) {
        closeAllKebabMenus(null);
      }
    });

    const toggleThemeBtn = document.getElementById("sigma-toggle-theme-btn");
    if (toggleThemeBtn) {
      toggleThemeBtn.addEventListener("click", () => {
        const settings = C.getSettings();
        settings.theme = settings.theme === "light" ? "dark" : "light";
        C.saveSettings(settings);
        C.applyTheme(settings.theme);
      });
    }

    const accountPrivacySelect = document.getElementById("sigma-account-privacy");
    const dmPrivacySelect = document.getElementById("sigma-dm-privacy");
    const settingsSavedLabel = document.getElementById("sigma-settings-saved");
    const initialSettings = C.getSettings();

    if (accountPrivacySelect) {
      accountPrivacySelect.value = initialSettings.accountPrivacy || "public";
      accountPrivacySelect.addEventListener("change", () => {
        const s = C.getSettings();
        s.accountPrivacy = accountPrivacySelect.value;
        C.saveSettings(s);
        if (settingsSavedLabel) {
          settingsSavedLabel.textContent = "Guardado";
          setTimeout(() => { settingsSavedLabel.textContent = ""; }, 1800);
        }
      });
    }

    if (dmPrivacySelect) {
      dmPrivacySelect.value = initialSettings.dmPrivacy || "everyone";
      dmPrivacySelect.addEventListener("change", () => {
        const s = C.getSettings();
        s.dmPrivacy = dmPrivacySelect.value;
        C.saveSettings(s);
        if (settingsSavedLabel) {
          settingsSavedLabel.textContent = "Guardado";
          setTimeout(() => { settingsSavedLabel.textContent = ""; }, 1800);
        }
      });
    }
  }

  function init() {
    const settings = C.getSettings();
    C.applyTheme(settings.theme);

    bindAuthEvents();
    bindNavigationAndChromeEvents();
    F.bindFeedEvents(navigateToTab);
    CH.bindChatAndSectionsEvents(navigateToTab);

    const session = A.getSession();
    if (session && session.email) {
      const ban = A.isUserBanned(session.email);
      if (ban) {
        A.clearSession();
        A.syncHeaderAndNavigation(null);
      } else {
        A.syncHeaderAndNavigation(session);
        navigateToTab(currentTab);
      }
    } else {
      A.syncHeaderAndNavigation(null);
    }

    F.renderFeed();
    F.renderSearchResults("", "all");
    F.renderProfileView();
    CH.renderRoutinesView();
    CH.renderMethodsView();
    CH.renderCoachesView();
    CH.renderChatThreads();
    CH.renderChatMessages();
    CH.renderProPlansGrid();
    CH.renderPaymentMethodsAndDetails();
    CH.renderProStatus();
    CH.renderModerationPanel();
    C.refreshIcons();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
