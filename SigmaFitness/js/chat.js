window.SigmaChat = (function () {
  const C = window.SigmaConfig;
  const A = window.SigmaAuth;
  const F = window.SigmaFeed;

  let activeThreadId = C.DEFAULT_CHAT_THREADS[0].id;
  let mobileChatOpen = false;
  let selectedPlanId = "monthly";
  let selectedPayMethodId = C.PAYMENT_METHODS[0].id;
  let proofMedia = null;
  let activeDietResult = null;
  let activeMealPlanResult = null;

  function getChatThreads() {
    const saved = C.safeParse(localStorage.getItem(C.CHAT_KEY), null);
    if (!Array.isArray(saved) || !saved.length) {
      localStorage.setItem(C.CHAT_KEY, JSON.stringify(C.DEFAULT_CHAT_THREADS));
      return C.DEFAULT_CHAT_THREADS.slice();
    }
    return saved;
  }

  function saveChatThreads(threads) {
    localStorage.setItem(C.CHAT_KEY, JSON.stringify(threads));
  }

  function renderChatThreads() {
    const sidebar = document.getElementById("sigma-chat-sidebar");
    if (!sidebar) return;
    const threads = getChatThreads();
    if (!threads.some((t) => t.id === activeThreadId)) {
      activeThreadId = threads[0]?.id || "";
    }

    sidebar.innerHTML = threads.map((t) => {
      const lastMsg = Array.isArray(t.messages) && t.messages.length
        ? t.messages[t.messages.length - 1].text
        : t.role;
      const isActive = t.id === activeThreadId;
      return `
        <button type="button" class="sigma-thread-btn ${isActive ? "active" : ""}" data-select-thread="${C.escapeAttr(t.id)}">
          <div class="sigma-thread-avatar">${C.escapeHtml(t.avatar || t.name.charAt(0) || "S")}</div>
          <div class="sigma-thread-info">
            <span class="sigma-thread-name">${C.escapeHtml(t.name)}</span>
            <span class="sigma-thread-sub">${C.escapeHtml(lastMsg)}</span>
          </div>
        </button>
      `;
    }).join("");
  }

  function renderChatMessages() {
    const layout = document.getElementById("sigma-messages-layout");
    const titleEl = document.getElementById("sigma-chat-active-title");
    const subEl = document.getElementById("sigma-chat-active-sub");
    const listEl = document.getElementById("sigma-chat-messages");
    if (!listEl) return;

    if (layout) {
      layout.classList.toggle("chat-open", mobileChatOpen);
    }

    const threads = getChatThreads();
    const thread = threads.find((t) => t.id === activeThreadId) || threads[0];
    if (!thread) return;

    if (titleEl) titleEl.textContent = thread.name;
    if (subEl) subEl.textContent = thread.role || "Chat directo";

    const msgs = Array.isArray(thread.messages) ? thread.messages : [];
    if (!msgs.length) {
      listEl.innerHTML = `<div style="font-size:0.84rem;color:var(--text-secondary);text-align:center;padding:1rem;">Aún no hay mensajes en esta conversación.</div>`;
      return;
    }

    listEl.innerHTML = msgs.map((m) => {
      const cls = m.mine ? "mine" : "theirs";
      return `
        <div class="sigma-msg-bubble ${cls}">
          <div>${C.escapeHtml(m.text)}</div>
          <div class="sigma-msg-meta">
            <i data-lucide="lock" class="lucide-ico-sm"></i>
            <span>${C.escapeHtml(m.time || "Ahora")}</span>
          </div>
        </div>
      `;
    }).join("");

    listEl.scrollTop = listEl.scrollHeight;
    C.refreshIcons();
  }

  function sendChatMessage(text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    const threads = getChatThreads();
    const thread = threads.find((t) => t.id === activeThreadId) || threads[0];
    if (!thread) return;
    thread.messages = Array.isArray(thread.messages) ? thread.messages : [];
    thread.messages.push({
      id: `msg-${Date.now()}`,
      sender: F.getProfile().name || "Tú",
      mine: true,
      text: clean,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    });
    saveChatThreads(threads);
    renderChatThreads();
    renderChatMessages();
  }

  function getSavedRoutineIds() {
    const list = C.safeParse(localStorage.getItem(C.SAVED_ROUTINES_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function saveRoutineIds(ids) {
    localStorage.setItem(C.SAVED_ROUTINES_KEY, JSON.stringify(ids));
  }

  function renderRoutinesView(highlightId = "") {
    const container = document.getElementById("sigma-routines-list");
    if (!container) return;
    const savedIds = getSavedRoutineIds();

    container.innerHTML = C.ROUTINES_CATALOG.map((rt) => {
      const isSaved = savedIds.includes(rt.id);
      const isHighlighted = highlightId && highlightId === rt.id;
      const itemsHtml = rt.exercises.map((ex) => `<li>· ${C.escapeHtml(ex)}</li>`).join("");
      return `
        <article class="sigma-feature-card ${isHighlighted ? "selected-plan" : ""}">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;margin-bottom:0.35rem;">
              <span class="sigma-badge">${C.escapeHtml(rt.category)} · ${C.escapeHtml(rt.level)}</span>
            </div>
            <strong style="font-size:1rem;">${C.escapeHtml(rt.title)}</strong>
            <p style="font-size:0.83rem;color:var(--text-secondary);margin-top:0.25rem;line-height:1.42;">${C.escapeHtml(rt.summary)}</p>
            <ul class="sigma-exercise-list" style="margin-top:0.6rem;">${itemsHtml}</ul>
          </div>
          <div class="sigma-btn-row" style="margin-top:0.5rem;">
            <button type="button" class="sigma-btn secondary" data-save-routine="${C.escapeAttr(rt.id)}">
              <i data-lucide="bookmark" class="lucide-ico-sm"></i>
              <span>${isSaved ? "Guardada" : "Guardar"}</span>
            </button>
            <button type="button" class="sigma-btn" data-share-routine="${C.escapeAttr(rt.id)}">
              <i data-lucide="share-2" class="lucide-ico-sm"></i>
              <span>Compartir</span>
            </button>
          </div>
        </article>
      `;
    }).join("");
    C.refreshIcons();
  }

  function getSavedMethodIds() {
    const list = C.safeParse(localStorage.getItem(C.SAVED_METHODS_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function saveMethodIds(ids) {
    localStorage.setItem(C.SAVED_METHODS_KEY, JSON.stringify(ids));
  }

  function renderMethodsView(highlightId = "") {
    const container = document.getElementById("sigma-methods-list");
    if (!container) return;
    const savedIds = getSavedMethodIds();

    container.innerHTML = C.METHODS_CATALOG.map((mt) => {
      const isSaved = savedIds.includes(mt.id);
      const isHighlighted = highlightId && highlightId === mt.id;
      const ptsHtml = mt.points.map((pt) => `<li>· ${C.escapeHtml(pt)}</li>`).join("");
      return `
        <article class="sigma-feature-card ${isHighlighted ? "selected-plan" : ""}">
          <div>
            <span class="sigma-badge">${C.escapeHtml(mt.tag)}</span>
            <strong style="display:block;font-size:1rem;margin-top:0.4rem;">${C.escapeHtml(mt.title)}</strong>
            <p style="font-size:0.83rem;color:var(--text-secondary);margin-top:0.25rem;line-height:1.42;">${C.escapeHtml(mt.summary)}</p>
            <ul class="sigma-exercise-list" style="margin-top:0.6rem;">${ptsHtml}</ul>
          </div>
          <div class="sigma-btn-row" style="margin-top:0.5rem;">
            <button type="button" class="sigma-btn secondary" data-save-method="${C.escapeAttr(mt.id)}">
              <i data-lucide="bookmark" class="lucide-ico-sm"></i>
              <span>${isSaved ? "Guardado" : "Guardar"}</span>
            </button>
            <button type="button" class="sigma-btn" data-share-method="${C.escapeAttr(mt.id)}">
              <i data-lucide="share-2" class="lucide-ico-sm"></i>
              <span>Compartir</span>
            </button>
          </div>
        </article>
      `;
    }).join("");
    C.refreshIcons();
  }

  function buildDietPlan({ sex, age, weight, height, activity, goal }) {
    const w = Math.max(35, Number(weight) || 75);
    const h = Math.max(120, Number(height) || 170);
    const a = Math.max(14, Number(age) || 25);
    const actMult = { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725 }[activity] || 1.55;

    const bmr = sex === "female"
      ? 10 * w + 6.25 * h - 5 * a - 161
      : 10 * w + 6.25 * h - 5 * a + 5;

    let tdee = Math.round(bmr * actMult);
    let goalLabel = "Mantenimiento";
    let kcalTarget = tdee;
    if (goal === "cut") {
      goalLabel = "Definición / Pérdida de grasa";
      kcalTarget = Math.max(1300, Math.round(tdee * 0.82));
    } else if (goal === "bulk") {
      goalLabel = "Volumen / Ganancia muscular";
      kcalTarget = Math.round(tdee * 1.12);
    }

    const proteinGrams = Math.round(w * (goal === "cut" ? 2.1 : 1.9));
    const fatGrams = Math.max(40, Math.round((kcalTarget * 0.26) / 9));
    const carbsGrams = Math.max(60, Math.round((kcalTarget - proteinGrams * 4 - fatGrams * 9) / 4));

    return {
      goalLabel,
      kcalTarget,
      proteinGrams,
      fatGrams,
      carbsGrams,
      meals: [
        `Desayuno: Fuente proteica magra + carbohidrato complejo + fruta o café sin exceso de azúcar.`,
        `Almuerzo: Proteína principal + porción medida de arroz, papa, arepa o pasta + vegetales frescos.`,
        `Merienda / Pre-entreno: Carbohidrato de fácil digestión + fuente de proteína o lácteo.`,
        `Cena: Proteína magra + vegetales + grasa saludable moderada (aceite de oliva, aguacate o frutos secos).`
      ]
    };
  }

  function renderDietResult() {
    const box = document.getElementById("sigma-diet-result");
    if (!box) return;
    if (!activeDietResult) {
      box.classList.add("sigma-hidden");
      box.innerHTML = "";
      return;
    }
    const d = activeDietResult;
    box.classList.remove("sigma-hidden");
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
        <strong style="font-size:1rem;">${C.escapeHtml(d.goalLabel)}</strong>
        <span class="sigma-badge">${d.kcalTarget} kcal / día</span>
      </div>
      <div class="sigma-exercise-list">
        <li>· Proteína estimada: <strong>${d.proteinGrams} g</strong></li>
        <li>· Carbohidratos estimados: <strong>${d.carbsGrams} g</strong></li>
        <li>· Grasas estimadas: <strong>${d.fatGrams} g</strong></li>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.4rem;">
        ${d.meals.map((m) => `<div class="sigma-meal-row">${C.escapeHtml(m)}</div>`).join("")}
      </div>
      <div class="sigma-btn-row">
        <button type="button" class="sigma-btn" id="sigma-share-diet-btn">
          <i data-lucide="share-2" class="lucide-ico-sm"></i><span>Compartir dieta en el feed</span>
        </button>
      </div>
    `;
    C.refreshIcons();
  }

  function renderMealPlanResult() {
    const box = document.getElementById("sigma-meal-plan-result");
    if (!box) return;
    if (!activeMealPlanResult) {
      box.classList.add("sigma-hidden");
      box.innerHTML = "";
      return;
    }
    const p = activeMealPlanResult;
    box.classList.remove("sigma-hidden");
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
        <strong style="font-size:0.95rem;">Plan de comidas · ${C.escapeHtml(p.objectiveLabel)}</strong>
        <span class="sigma-badge">${p.mealsCount} comidas</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.4rem;">
        ${p.items.map((it) => `<div class="sigma-meal-row">${C.escapeHtml(it)}</div>`).join("")}
      </div>
      <div class="sigma-btn-row">
        <button type="button" class="sigma-btn" id="sigma-share-meal-plan-btn">
          <i data-lucide="share-2" class="lucide-ico-sm"></i><span>Compartir plan de comidas</span>
        </button>
      </div>
    `;
    C.refreshIcons();
  }

  function getCoaches() {
    const saved = C.safeParse(localStorage.getItem(C.COACHES_KEY), null);
    if (!Array.isArray(saved) || !saved.length) {
      localStorage.setItem(C.COACHES_KEY, JSON.stringify(C.DEFAULT_COACHES));
      return C.DEFAULT_COACHES.slice();
    }
    return saved;
  }

  function saveCoaches(list) {
    localStorage.setItem(C.COACHES_KEY, JSON.stringify(list));
  }

  function renderCoachesView() {
    const listEl = document.getElementById("sigma-coaches-list");
    if (!listEl) return;
    const coaches = getCoaches();

    listEl.innerHTML = coaches.map((ch) => {
      const badges = [];
      if (ch.isFounder) badges.push(`<span class="sigma-founder-badge"><i data-lucide="crown" class="lucide-ico-sm"></i><span>Fundador</span></span>`);
      if (ch.verified) badges.push(`<span class="sigma-verified-badge"><i data-lucide="badge-check" class="lucide-ico-sm"></i><span>${C.escapeHtml(C.VERIFIED_TRAINER_LABEL)}</span></span>`);
      return `
        <article class="sigma-feature-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;">
              <strong style="font-size:0.98rem;">${C.escapeHtml(ch.name)}</strong>
              <span class="sigma-badge">${C.escapeHtml(ch.availability || "Disponible")}</span>
            </div>
            <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:0.15rem;">${C.escapeHtml(ch.handle || "")} · ${C.escapeHtml(ch.specialty || "")}</div>
            <div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-top:0.4rem;">${badges.join("")}</div>
            <p style="font-size:0.83rem;color:var(--text-secondary);margin-top:0.45rem;line-height:1.42;">${C.escapeHtml(ch.bio || "")}</p>
          </div>
          <div class="sigma-btn-row" style="margin-top:0.4rem;">
            <button type="button" class="sigma-btn" data-chat-coach="${C.escapeAttr(ch.name)}">
              <i data-lucide="message-square" class="lucide-ico-sm"></i><span>Escribir al coach</span>
            </button>
          </div>
        </article>
      `;
    }).join("");
    C.refreshIcons();
  }

  function getProState() {
    return C.safeParse(localStorage.getItem(C.PRO_KEY), null);
  }

  function saveProState(state) {
    localStorage.setItem(C.PRO_KEY, JSON.stringify(state));
  }

  function getProProofs() {
    const list = C.safeParse(localStorage.getItem(C.PRO_PROOFS_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function saveProProofs(list) {
    localStorage.setItem(C.PRO_PROOFS_KEY, JSON.stringify(list));
  }

  function renderProPlansGrid() {
    const grid = document.getElementById("sigma-pro-plans-grid");
    if (!grid) return;
    const plans = Object.values(C.PRO_PLANS);
    grid.innerHTML = plans.map((p) => {
      const selected = p.id === selectedPlanId ? "selected-plan" : "";
      return `
        <article class="sigma-feature-card ${selected}">
          <div>
            <span class="sigma-badge">${C.escapeHtml(p.badge)}</span>
            <strong style="display:block;font-size:1rem;margin-top:0.45rem;">${C.escapeHtml(p.name)}</strong>
            <div class="sigma-price-big" style="margin-top:0.25rem;">${C.escapeHtml(p.price)}</div>
            <div style="font-size:0.78rem;color:var(--text-secondary);">${C.escapeHtml(p.billing)}</div>
          </div>
          <button type="button" class="sigma-btn ${p.id === selectedPlanId ? "" : "secondary"}" data-select-pro-plan="${C.escapeAttr(p.id)}">
            ${p.id === selectedPlanId ? "Plan seleccionado" : "Elegir plan"}
          </button>
        </article>
      `;
    }).join("");
  }

  function renderPaymentMethodsAndDetails() {
    const methodsWrap = document.getElementById("sigma-pay-methods-grid");
    const detailsWrap = document.getElementById("sigma-pay-details-box");
    const plan = C.PRO_PLANS[selectedPlanId] || C.PRO_PLANS.monthly;
    const method = C.PAYMENT_METHODS.find((m) => m.id === selectedPayMethodId) || C.PAYMENT_METHODS[0];

    if (methodsWrap) {
      methodsWrap.innerHTML = C.PAYMENT_METHODS.map((m) => {
        const active = m.id === method.id ? "active" : "";
        return `
          <button type="button" class="sigma-pay-method-btn ${active}" data-select-pay-method="${C.escapeAttr(m.id)}">
            <strong>${C.escapeHtml(m.name)}</strong>
            <span>${C.escapeHtml(m.subtitle)}</span>
          </button>
        `;
      }).join("");
    }

    if (detailsWrap) {
      const rowsHtml = method.fields.map((f) => `
        <div class="sigma-pay-row">
          <span><strong>${C.escapeHtml(f.label)}:</strong> ${C.escapeHtml(f.value)}</span>
          <button type="button" class="sigma-pay-copy-btn" data-copy-value="${C.escapeAttr(f.value)}">
            <i data-lucide="copy" class="lucide-ico-sm"></i><span>Copiar</span>
          </button>
        </div>
      `).join("");

      detailsWrap.innerHTML = `
        <div style="font-size:0.8rem;color:var(--text-secondary);">Plan elegido: <strong>${C.escapeHtml(plan.name)} (${C.escapeHtml(plan.price)})</strong></div>
        ${rowsHtml}
      `;
    }
    C.refreshIcons();
  }

  function renderProStatus() {
    const statusBox = document.getElementById("sigma-pro-status-box");
    const proofsBox = document.getElementById("sigma-pro-proofs-list");
    const pro = getProState();
    const proofs = getProProofs();

    if (statusBox) {
      if (pro && pro.planName) {
        statusBox.innerHTML = `
          <div class="sigma-verif-card" style="margin-top:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;">
              <strong>Estado SF Pro: ${C.escapeHtml(pro.statusLabel || "En revisión")}</strong>
              <span class="sigma-badge">${C.escapeHtml(pro.planName)}</span>
            </div>
            <div style="font-size:0.82rem;color:var(--text-secondary);">Método: ${C.escapeHtml(pro.methodName || "")} · Ref: ${C.escapeHtml(pro.reference || "Pendiente")}</div>
          </div>
        `;
      } else {
        statusBox.innerHTML = "";
      }
    }

    if (proofsBox) {
      if (!proofs.length) {
        proofsBox.innerHTML = "";
      } else {
        proofsBox.innerHTML = proofs.map((pr) => `
          <div class="sigma-mod-item">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">
              <strong>${C.escapeHtml(pr.planName)} · ${C.escapeHtml(pr.methodName)}</strong>
              <span class="sigma-badge">${C.escapeHtml(pr.status)}</span>
            </div>
            <div style="font-size:0.78rem;color:var(--text-secondary);">Ref: ${C.escapeHtml(pr.reference)} · ${C.escapeHtml(pr.createdAt)}</div>
            ${pr.imageUrl ? `<img src="${C.escapeAttr(pr.imageUrl)}" alt="Comprobante de pago" class="sigma-proof-thumb" />` : ""}
          </div>
        `).join("");
      }
    }
  }

  function renderModerationPanel() {
    const panel = document.getElementById("sigma-moderation-panel");
    if (!panel) return;
    if (!A.isCurrentUserFounder()) {
      panel.classList.add("sigma-hidden");
      return;
    }
    panel.classList.remove("sigma-hidden");

    const usersSelect = document.getElementById("sigma-mod-user-select");
    const bansListEl = document.getElementById("sigma-mod-bans-list");
    const users = A.getUsers();

    if (usersSelect) {
      const options = users
        .filter((u) => !C.isFounderEmail(u.email))
        .map((u) => `<option value="${C.escapeAttr(u.email)}">${C.escapeHtml(u.name || u.email)} (${C.escapeHtml(u.email)})</option>`);
      usersSelect.innerHTML = options.length
        ? options.join("")
        : `<option value="">No hay otros usuarios registrados aún</option>`;
    }

    if (bansListEl) {
      const bans = A.getBans();
      const entries = Object.entries(bans);
      if (!entries.length) {
        bansListEl.innerHTML = `<div style="font-size:0.82rem;color:var(--text-secondary);">Sin sanciones activas.</div>`;
      } else {
        bansListEl.innerHTML = entries.map(([email, info]) => {
          const desc = info.permanent
            ? "Baneo permanente"
            : `Hasta ${new Date(info.until || 0).toLocaleString()}`;
          return `
            <div class="sigma-mod-item">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;">
                <strong>${C.escapeHtml(email)}</strong>
                <span class="sigma-badge">${C.escapeHtml(desc)}</span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-secondary);">Motivo: ${C.escapeHtml(info.reason || "Normas SF")}</div>
              <button type="button" class="sigma-pay-copy-btn" data-unban-email="${C.escapeAttr(email)}">Quitar sanción</button>
            </div>
          `;
        }).join("");
      }
    }
  }

  function bindChatAndSectionsEvents(onNavigateTab) {
    const sidebar = document.getElementById("sigma-chat-sidebar");
    if (sidebar) {
      sidebar.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-select-thread]");
        if (!btn) return;
        activeThreadId = btn.dataset.selectThread;
        mobileChatOpen = true;
        renderChatThreads();
        renderChatMessages();
      });
    }

    const backBtn = document.getElementById("sigma-chat-mobile-back");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        mobileChatOpen = false;
        renderChatMessages();
      });
    }

    const chatForm = document.getElementById("sigma-chat-form");
    if (chatForm) {
      chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = document.getElementById("sigma-chat-input");
        if (!input) return;
        sendChatMessage(input.value);
        input.value = "";
      });
    }

    const routinesList = document.getElementById("sigma-routines-list");
    if (routinesList) {
      routinesList.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("[data-save-routine]");
        if (saveBtn) {
          const id = saveBtn.dataset.saveRoutine;
          const ids = getSavedRoutineIds();
          const idx = ids.indexOf(id);
          if (idx >= 0) ids.splice(idx, 1);
          else ids.push(id);
          saveRoutineIds(ids);
          renderRoutinesView(id);
          return;
        }
        const shareBtn = e.target.closest("[data-share-routine]");
        if (shareBtn) {
          const rt = C.ROUTINES_CATALOG.find((r) => r.id === shareBtn.dataset.shareRoutine);
          if (rt) {
            F.createPost({
              text: `Compartiendo rutina en Sigma Fitness: ${rt.title}`,
              linkedRoutineId: rt.id,
              sharedBoxTitle: rt.title,
              sharedBoxBadge: rt.category,
              sharedBoxContent: `${rt.summary}\n${rt.exercises.join("\n")}`
            });
            F.renderFeed();
            if (typeof onNavigateTab === "function") onNavigateTab("feed");
          }
        }
      });
    }

    const methodsList = document.getElementById("sigma-methods-list");
    if (methodsList) {
      methodsList.addEventListener("click", (e) => {
        const saveBtn = e.target.closest("[data-save-method]");
        if (saveBtn) {
          const id = saveBtn.dataset.saveMethod;
          const ids = getSavedMethodIds();
          const idx = ids.indexOf(id);
          if (idx >= 0) ids.splice(idx, 1);
          else ids.push(id);
          saveMethodIds(ids);
          renderMethodsView(id);
          return;
        }
        const shareBtn = e.target.closest("[data-share-method]");
        if (shareBtn) {
          const mt = C.METHODS_CATALOG.find((m) => m.id === shareBtn.dataset.shareMethod);
          if (mt) {
            F.createPost({
              text: `Método clave de entrenamiento: ${mt.title}`,
              linkedMethodId: mt.id,
              sharedBoxTitle: mt.title,
              sharedBoxBadge: mt.tag,
              sharedBoxContent: `${mt.summary}\n${mt.points.join("\n")}`
            });
            F.renderFeed();
            if (typeof onNavigateTab === "function") onNavigateTab("feed");
          }
        }
      });
    }

    const dietForm = document.getElementById("sigma-diet-form");
    if (dietForm) {
      dietForm.addEventListener("submit", (e) => {
        e.preventDefault();
        activeDietResult = buildDietPlan({
          sex: document.getElementById("sigma-diet-sex")?.value || "male",
          age: document.getElementById("sigma-diet-age")?.value || 25,
          weight: document.getElementById("sigma-diet-weight")?.value || 75,
          height: document.getElementById("sigma-diet-height")?.value || 170,
          activity: document.getElementById("sigma-diet-activity")?.value || "moderate",
          goal: document.getElementById("sigma-diet-goal")?.value || "maintain"
        });
        renderDietResult();
      });
    }

    const mealPlanForm = document.getElementById("sigma-meal-plan-form");
    if (mealPlanForm) {
      mealPlanForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const count = Number(document.getElementById("sigma-meal-count")?.value || 4);
        const objective = document.getElementById("sigma-meal-objective")?.value || "equilibrio";
        const labels = { equilibrio: "Equilibrio diario", ganancia: "Ganancia muscular", definicion: "Definición" };
        const items = [];
        for (let i = 1; i <= count; i++) {
          items.push(`Comida ${i}: Proteína de calidad + carbohidrato acorde a tu actividad + vegetales.`);
        }
        activeMealPlanResult = {
          mealsCount: count,
          objectiveLabel: labels[objective] || "Plan de comidas",
          items
        };
        renderMealPlanResult();
      });
    }

    const dietsSection = document.getElementById("sigma-diets-section");
    if (dietsSection) {
      dietsSection.addEventListener("click", (e) => {
        if (e.target.closest("#sigma-share-diet-btn") && activeDietResult) {
          F.createPost({
            text: `Mi objetivo nutricional en SF: ${activeDietResult.goalLabel} (${activeDietResult.kcalTarget} kcal/día).`,
            sharedBoxTitle: activeDietResult.goalLabel,
            sharedBoxBadge: `${activeDietResult.kcalTarget} kcal`,
            sharedBoxContent: `Proteína: ${activeDietResult.proteinGrams}g · Carbs: ${activeDietResult.carbsGrams}g · Grasas: ${activeDietResult.fatGrams}g`
          });
          F.renderFeed();
          if (typeof onNavigateTab === "function") onNavigateTab("feed");
        }
        if (e.target.closest("#sigma-share-meal-plan-btn") && activeMealPlanResult) {
          F.createPost({
            text: `Plan de ${activeMealPlanResult.mealsCount} comidas (${activeMealPlanResult.objectiveLabel}).`,
            sharedBoxTitle: `Plan de ${activeMealPlanResult.mealsCount} comidas`,
            sharedBoxBadge: activeMealPlanResult.objectiveLabel,
            sharedBoxContent: activeMealPlanResult.items.join("\n")
          });
          F.renderFeed();
          if (typeof onNavigateTab === "function") onNavigateTab("feed");
        }
      });
    }

    const coachesList = document.getElementById("sigma-coaches-list");
    if (coachesList) {
      coachesList.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-chat-coach]");
        if (!btn) return;
        const coachName = btn.dataset.chatCoach;
        const threads = getChatThreads();
        let target = threads.find((t) => t.name === coachName);
        if (!target) {
          target = {
            id: `thread-${Date.now()}`,
            name: coachName,
            role: "Coach SF",
            avatar: coachName.charAt(0).toUpperCase(),
            messages: []
          };
          threads.unshift(target);
          saveChatThreads(threads);
        }
        activeThreadId = target.id;
        mobileChatOpen = true;
        if (typeof onNavigateTab === "function") onNavigateTab("messages");
      });
    }

    const proPlansGrid = document.getElementById("sigma-pro-plans-grid");
    if (proPlansGrid) {
      proPlansGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-select-pro-plan]");
        if (!btn) return;
        selectedPlanId = btn.dataset.selectProPlan;
        renderProPlansGrid();
        renderPaymentMethodsAndDetails();
      });
    }

    const payMethodsGrid = document.getElementById("sigma-pay-methods-grid");
    if (payMethodsGrid) {
      payMethodsGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-select-pay-method]");
        if (!btn) return;
        selectedPayMethodId = btn.dataset.selectPayMethod;
        renderPaymentMethodsAndDetails();
      });
    }

    const payDetailsBox = document.getElementById("sigma-pay-details-box");
    if (payDetailsBox) {
      payDetailsBox.addEventListener("click", (e) => {
        const copyBtn = e.target.closest("[data-copy-value]");
        if (!copyBtn) return;
        const val = copyBtn.dataset.copyValue || "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).catch(() => {});
        }
      });
    }

    const openProofBtn = document.getElementById("sigma-open-proof-drawer-btn");
    const proofDrawer = document.getElementById("sigma-proof-drawer");
    if (openProofBtn && proofDrawer) {
      openProofBtn.addEventListener("click", () => {
        proofDrawer.classList.toggle("sigma-hidden");
      });
    }

    const proofFileInput = document.getElementById("sigma-proof-file-input");
    const proofPreviewWrap = document.getElementById("sigma-proof-preview-wrap");
    if (proofFileInput) {
      proofFileInput.addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          proofMedia = String(reader.result || "");
          if (proofPreviewWrap) {
            proofPreviewWrap.innerHTML = `<img src="${C.escapeAttr(proofMedia)}" alt="Vista previa comprobante" class="sigma-proof-thumb" />`;
          }
        };
        reader.readAsDataURL(f);
      });
    }

    const proofForm = document.getElementById("sigma-proof-form");
    if (proofForm) {
      proofForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const refInput = document.getElementById("sigma-proof-ref");
        const feedback = document.getElementById("sigma-proof-feedback");
        const ref = (refInput?.value || "").trim();
        if (!ref) {
          C.setFeedback(feedback, "Ingresa la referencia o número de operación.", false);
          return;
        }
        const plan = C.PRO_PLANS[selectedPlanId] || C.PRO_PLANS.monthly;
        const method = C.PAYMENT_METHODS.find((m) => m.id === selectedPayMethodId) || C.PAYMENT_METHODS[0];
        const entry = {
          id: `proof-${Date.now()}`,
          planName: plan.name,
          methodName: method.name,
          reference: ref,
          imageUrl: proofMedia || "",
          status: "Comprobante enviado",
          createdAt: "Hoy"
        };
        const proofs = getProProofs();
        proofs.unshift(entry);
        saveProProofs(proofs);

        saveProState({
          planId: plan.id,
          planName: plan.name,
          methodName: method.name,
          reference: ref,
          statusLabel: "Comprobante enviado"
        });

        if (refInput) refInput.value = "";
        proofMedia = null;
        if (proofPreviewWrap) proofPreviewWrap.innerHTML = "";
        C.setFeedback(feedback, "Comprobante registrado correctamente.", true);
        renderProStatus();
      });
    }

    const modForm = document.getElementById("sigma-mod-ban-form");
    if (modForm) {
      modForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!A.isCurrentUserFounder()) return;
        const email = C.normalizeEmail(document.getElementById("sigma-mod-user-select")?.value || "");
        const duration = document.getElementById("sigma-mod-duration")?.value || "1d";
        const reason = (document.getElementById("sigma-mod-reason")?.value || "").trim() || "Incumplimiento de normas";
        if (!email || C.isFounderEmail(email)) return;

        const bans = A.getBans();
        const durationsMs = {
          "1h": 3600 * 1000,
          "1d": 86400 * 1000,
          "7d": 7 * 86400 * 1000,
          "30d": 30 * 86400 * 1000
        };
        bans[email] = {
          permanent: duration === "perm",
          until: duration === "perm" ? null : Date.now() + (durationsMs[duration] || 86400 * 1000),
          reason
        };
        A.saveBans(bans);
        renderModerationPanel();
      });
    }

    const bansListEl = document.getElementById("sigma-mod-bans-list");
    if (bansListEl) {
      bansListEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-unban-email]");
        if (!btn || !A.isCurrentUserFounder()) return;
        const email = C.normalizeEmail(btn.dataset.unbanEmail);
        const bans = A.getBans();
        delete bans[email];
        A.saveBans(bans);
        renderModerationPanel();
      });
    }
  }

  return {
    renderChatThreads,
    renderChatMessages,
    renderRoutinesView,
    renderMethodsView,
    renderCoachesView,
    renderProPlansGrid,
    renderPaymentMethodsAndDetails,
    renderProStatus,
    renderModerationPanel,
    bindChatAndSectionsEvents
  };
})();
