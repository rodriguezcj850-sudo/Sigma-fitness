window.SigmaConfig = (function () {
  const DB_KEY = "sigma_fitness_users_v1";
  const SESSION_KEY = "sigma_fitness_session_v1";
  const REMEMBER_EMAIL_KEY = "sigma_fitness_remember_email_v1";
  const POSTS_KEY = "sigma_fitness_posts_v1";
  const PROFILE_KEY = "sigma_fitness_profile_v1";
  const CHAT_KEY = "sigma_fitness_chat_e2e_v1";
  const SETTINGS_KEY = "sigma_fitness_settings_v1";
  const SAVED_POSTS_KEY = "sigma_fitness_saved_posts_v1";
  const SAVED_ROUTINES_KEY = "sigma_fitness_saved_routines_v1";
  const SAVED_METHODS_KEY = "sigma_fitness_saved_methods_v1";
  const PRO_KEY = "sigma_fitness_pro_plan_v1";
  const PRO_PROOFS_KEY = "sigma_fitness_pro_proofs_v1";
  const STREAK_KEY = "sigma_fitness_streak_v1";
  const DIETS_KEY = "sigma_fitness_diets_v1";
  const MEALS_KEY = "sigma_fitness_meals_v1";
  const COACHES_KEY = "sigma_fitness_coaches_v1";
  const BANS_KEY = "sigma_fitness_bans_v1";
  const BIO_CRED_KEY = "sigma_fitness_biometric_cred_v1";

  const FOUNDER_EMAIL = "rodriguezcj850@gmail.com";
  const FOUNDER_PHONE = "0414-5574866";
  const VERIFIED_TRAINER_LABEL = "Verificado entrenador";

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  const REACTIONS_CATALOG = [
    { id: "like", icon: "thumbs-up", label: "Me gusta" },
    { id: "love", icon: "heart", label: "Me encanta" },
    { id: "fire", icon: "flame", label: "Fuego" },
    { id: "strong", icon: "dumbbell", label: "Fuerza" },
    { id: "clap", icon: "award", label: "Aplausos" },
    { id: "wow", icon: "sparkles", label: "Asombro" }
  ];

  const CAMERA_FILTERS = [
    { id: "normal", name: "Normal", css: "none" },
    { id: "pump", name: "Pump / Definición", css: "contrast(1.25) saturate(1.1) brightness(0.95)" },
    { id: "steel", name: "Acero / Gym", css: "grayscale(0.8) contrast(1.35)" },
    { id: "golden", name: "Estética Dorada", css: "sepia(0.25) contrast(1.15) saturate(1.2)" },
    { id: "vivid", name: "Vívido", css: "saturate(1.42) contrast(1.08)" },
    { id: "cool", name: "Frío", css: "hue-rotate(185deg) saturate(1.15)" }
  ];

  const MUSIC_GENRES = [
    "Todos", "Phonk pesado", "Rock/Metal inst.", "Reggaetón/Trap inst.", "EDM / House", "Lo-Fi"
  ];

  const ROYALTY_FREE_SEEDS = [
    { genre: "Phonk pesado", title: "Royalty Iron Drift", bpm: 140, wave: "sawtooth", scale: [110, 130.81, 146.83, 164.81, 130.81, 196, 146.83, 110] },
    { genre: "Phonk pesado", title: "Royalty Heavy Cowbell", bpm: 144, wave: "sawtooth", scale: [98, 116.54, 130.81, 146.83, 174.61, 146.83, 130.81, 98] },
    { genre: "Rock/Metal inst.", title: "Royalty Riff Instrumental", bpm: 152, wave: "sawtooth", scale: [82.41, 82.41, 98, 110, 123.47, 110, 98, 82.41] },
    { genre: "Rock/Metal inst.", title: "Royalty Power Chords", bpm: 146, wave: "square", scale: [110, 110, 146.83, 164.81, 146.83, 123.47, 110, 98] },
    { genre: "Reggaetón/Trap inst.", title: "Royalty Dembow Base", bpm: 98, wave: "triangle", scale: [146.83, 146.83, 196, 220, 196, 174.61, 146.83, 130.81] },
    { genre: "Reggaetón/Trap inst.", title: "Royalty 808 Beat", bpm: 142, wave: "triangle", scale: [130.81, 0, 155.56, 196, 233.08, 196, 155.56, 130.81] },
    { genre: "EDM / House", title: "Royalty Club Synth", bpm: 128, wave: "square", scale: [220, 261.63, 329.63, 392, 329.63, 293.66, 261.63, 220] },
    { genre: "Lo-Fi", title: "Royalty Recovery Loop", bpm: 80, wave: "sine", scale: [196, 246.94, 293.66, 392, 329.63, 293.66, 246.94, 196] }
  ];

  function buildMusicCatalog() {
    const list = [
      { id: "none", title: "Sin audio", genre: "Todos", bpm: 0, wave: "sine", notes: [], customUrl: "", externalUrl: "" }
    ];
    ROYALTY_FREE_SEEDS.forEach((seed, idx) => {
      list.push({
        id: `rf-${idx + 1}`,
        title: `${seed.title} · ${seed.bpm} BPM`,
        genre: seed.genre,
        bpm: seed.bpm,
        wave: seed.wave,
        notes: seed.scale,
        customUrl: "",
        externalUrl: ""
      });
    });
    return list;
  }

  const PRO_PLANS = {
    weekly: { id: "weekly", name: "Plan Semanal", price: "$2.99", billing: "por semana", badge: "Acceso rápido" },
    monthly: { id: "monthly", name: "Plan Mensual", price: "$8.99", billing: "al mes", badge: "Más popular" },
    quarterly: { id: "quarterly", name: "Plan 3 Meses", price: "$22.99", billing: "cada 3 meses", badge: "Ahorra 15%" },
    five_months: { id: "five_months", name: "Plan 5 Meses", price: "$34.99", billing: "cada 5 meses", badge: "Ahorra 22%" },
    yearly: { id: "yearly", name: "Plan Anual (1 Año)", price: "$69.99", billing: "al año", badge: "Mejor valor" }
  };

  const PAYMENT_METHODS = [
    {
      id: "pago_movil",
      name: "Pago Móvil",
      subtitle: "Transferencia bancaria móvil inmediata",
      fields: [
        { label: "Teléfono SF", value: FOUNDER_PHONE },
        { label: "Correo contacto", value: FOUNDER_EMAIL },
        { label: "Concepto", value: "SF Pro" }
      ]
    },
    {
      id: "binance",
      name: "Binance Pay",
      subtitle: "Pago rápido con USDT / saldo Binance",
      fields: [
        { label: "Correo / ID Binance", value: FOUNDER_EMAIL },
        { label: "Referencia", value: "Sigma Fitness Pro" }
      ]
    }
  ];

  const ROUTINES_CATALOG = [
    {
      id: "rt-1",
      title: "Fuerza y Potencia 4 Días",
      category: "Fuerza",
      level: "Intermedio",
      summary: "Enfoque en básicos compuestos, control excéntrico y progresión de carga.",
      exercises: [
        "Sentadilla o prensa pesada: 4x5-6 (RPE 8)",
        "Press banca o mancuernas: 4x5-6 (RPE 8)",
        "Remo con barra o jalón: 4x6-8",
        "Peso muerto rumano o curl femoral: 3x8"
      ]
    },
    {
      id: "rt-2",
      title: "Hipertrofia Torso / Pierna",
      category: "Hipertrofia",
      level: "Todos los niveles",
      summary: "Volumen efectivo repartido en 4 sesiones con descanso de 60-120s.",
      exercises: [
        "Press inclinado: 3x8-12",
        "Elevaciones laterales: 4x12-15",
        "Prensa de piernas: 3x10-12",
        "Extensiones de cuádriceps: 3x12-15"
      ]
    },
    {
      id: "rt-3",
      title: "Acondicionamiento y Base SF",
      category: "Base",
      level: "Principiante",
      summary: "Construye resistencia muscular, técnica y adherencia semanal.",
      exercises: [
        "Circuito de movilidad y core: 10 min",
        "Goblet squat o sentadilla libre: 3x10-12",
        "Flexiones o press ligero: 3x10-12",
        "Caminata o trote suave: 15-20 min"
      ]
    }
  ];

  const METHODS_CATALOG = [
    {
      id: "mt-1",
      title: "Sobrecarga Progresiva Controlada",
      tag: "Fuerza y Masa",
      summary: "Sube repeticiones dentro del rango objetivo antes de aumentar el peso en la barra o mancuerna.",
      points: [
        "Define un rango (ej. 8-12 repeticiones).",
        "Anota cargas y sensaciones en cada sesión.",
        "Sube peso cuando completes el tope con buena técnica."
      ]
    },
    {
      id: "mt-2",
      title: "RIR / RPE Inteligente",
      tag: "Autorregulación",
      summary: "Deja 1 a 2 repeticiones en recámara en la mayoría de series para acumular volumen de calidad.",
      points: [
        "Evita el fallo técnico en ejercicios multiarticulares pesados.",
        "Ajusta la carga según tu fatiga y descanso real.",
        "Mantén consistencia semana tras semana."
      ]
    },
    {
      id: "mt-3",
      title: "Densidad y Tempo",
      tag: "Control Muscular",
      summary: "Controla la fase excéntrica (2-3 segundos) para maximizar el estímulo y cuidar articulaciones.",
      points: [
        "Baja el peso sin rebotes ni impulsos bruscos.",
        "Pausa breve en puntos de máxima tensión cuando convenga.",
        "Prioriza rango de movimiento completo y limpio."
      ]
    }
  ];

  const DEFAULT_COACHES = [
    {
      id: "coach-1",
      name: "Juan Luis Rodríguez",
      handle: "@juan_rodriguez",
      specialty: "Fuerza, hipertrofia y reprogramación física",
      availability: "Disponible · SF",
      bio: "Fundador de Sigma Fitness. Acompañamiento práctico en fuerza, composición corporal y hábitos sostenibles.",
      verified: true,
      isFounder: true
    },
    {
      id: "coach-2",
      name: "Valeria Mendoza",
      handle: "@valeria_coach",
      specialty: "Recomposición corporal y entrenamiento funcional",
      availability: "Cupos abiertos",
      bio: "Planificación adaptable a gimnasio o casa con seguimiento semanal de progreso.",
      verified: true,
      isFounder: false
    },
    {
      id: "coach-3",
      name: "Diego Castellanos",
      handle: "@diego_fuerza",
      specialty: "Técnica de básicos y ganancia muscular",
      availability: "Asesoría online",
      bio: "Enfoque en técnica limpia, progresión constante y prevención de sobrecargas.",
      verified: false,
      isFounder: false
    }
  ];

  const DEFAULT_PROFILE = {
    name: "Juan Luis Rodríguez",
    username: "@juan_rodriguez",
    bio: "Fundador de Sigma Fitness · Disciplina, fuerza y constancia real.",
    avatarUrl: "",
    followers: 5500,
    following: 128,
    verified: true,
    verificationStatus: "verified",
    verificationCategory: "Fundador SF",
    verificationReason: "Cuenta oficial del fundador de Sigma Fitness."
  };

  const DEFAULT_SETTINGS = {
    theme: "dark",
    accountPrivacy: "public",
    dmPrivacy: "everyone"
  };

  const DEFAULT_CHAT_THREADS = [
    {
      id: "thread-juan",
      name: "Juan Luis Rodríguez",
      role: "Fundador · Coach SF",
      avatar: "J",
      messages: [
        {
          id: "m-1",
          sender: "Juan Luis Rodríguez",
          mine: false,
          text: "Bienvenido al chat directo de Sigma Fitness. ¿En qué meta entrenamos hoy?",
          time: "Hoy"
        }
      ]
    },
    {
      id: "thread-valeria",
      name: "Valeria Mendoza",
      role: "Entrenadora SF",
      avatar: "V",
      messages: [
        {
          id: "m-2",
          sender: "Valeria Mendoza",
          mine: false,
          text: "¡Hola! Si necesitas ajustar series o descanso en tu rutina, avísame por aquí.",
          time: "Ayer"
        }
      ]
    },
    {
      id: "thread-diego",
      name: "Diego Castellanos",
      role: "Coach de Fuerza",
      avatar: "D",
      messages: [
        {
          id: "m-3",
          sender: "Diego Castellanos",
          mine: false,
          text: "Recuerda priorizar la técnica limpia antes de subir kilos en la barra.",
          time: "Ayer"
        }
      ]
    }
  ];

  const SEED_POSTS = [
    {
      id: "post-seed-1",
      author: "Juan Luis Rodríguez",
      handle: "@juan_rodriguez",
      role: "Entrenador",
      verified: true,
      isFounder: true,
      streakDays: 7,
      text: "Bienvenidos a Sigma Fitness (SF). Este espacio es para entrenar con cabeza, compartir avances reales, conectar con coaches y crecer en comunidad.",
      workoutSummary: null,
      linkedRoutineId: "",
      linkedMethodId: "",
      sharedBoxTitle: "",
      sharedBoxBadge: "",
      sharedBoxContent: "",
      mediaType: null,
      mediaUrl: "",
      mediaName: "",
      createdAt: "Hoy",
      reactions: { like: 24, love: 11, fire: 15, strong: 9, clap: 6, wow: 4 },
      userReactions: [],
      comments: [
        { id: "c-seed-1", author: "Comunidad SF", text: "¡Vamos con todo este ciclo!", createdAt: "Hoy" }
      ]
    }
  ];

  const SEARCH_DIRECTORY = [
    { id: "dir-1", type: "entrenador", title: "Juan Luis Rodríguez", subtitle: "Fundador SF · Fuerza y recomposición física", badge: "Entrenador" },
    { id: "dir-2", type: "entrenador", title: "Valeria Mendoza", subtitle: "Entrenadora · Recomposición y funcional", badge: "Entrenador" },
    { id: "dir-3", type: "entrenador", title: "Diego Castellanos", subtitle: "Coach · Técnica de básicos y fuerza", badge: "Entrenador" },
    { id: "dir-4", type: "persona", title: "Carlos Rivas", subtitle: "Atleta de la comunidad SF", badge: "Atleta" },
    { id: "dir-5", type: "persona", title: "Andrea Peña", subtitle: "Miembro activo · Constancia diaria", badge: "Atleta" },
    { id: "dir-6", type: "grupo", title: "Club Constancia 90 Días", subtitle: "Grupo de hábitos, disciplina y seguimiento", badge: "Grupo" },
    { id: "dir-7", type: "grupo", title: "Fuerza y Técnica SF", subtitle: "Comunidad enfocada en progresión limpia", badge: "Grupo" },
    { id: "dir-8", type: "rutina", title: "Fuerza y Potencia 4 Días", subtitle: "Básicos compuestos y progresión de carga", badge: "Rutina" },
    { id: "dir-9", type: "rutina", title: "Hipertrofia Torso / Pierna", subtitle: "Volumen repartido en 4 sesiones semanales", badge: "Rutina" },
    { id: "dir-10", type: "metodo", title: "Sobrecarga Progresiva Controlada", subtitle: "Progresión por repeticiones y cargas", badge: "Método" },
    { id: "dir-11", type: "metodo", title: "RIR / RPE Inteligente", subtitle: "Control de esfuerzo y fatiga", badge: "Método" }
  ];

  function safeParse(raw, fallback) {
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function isFounderEmail(email) {
    return normalizeEmail(email) === FOUNDER_EMAIL;
  }

  function formatCompactNumber(num) {
    const n = Number(num) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    return String(n);
  }

  function getDayKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getYesterdayKey() {
    const d = new Date(Date.now() - 86400000);
    return getDayKey(d);
  }

  function getStreakData() {
    const stored = safeParse(localStorage.getItem(STREAK_KEY), null);
    const today = getDayKey(new Date());
    if (!stored || typeof stored.count !== "number") {
      const initial = { count: 1, lastDay: today };
      localStorage.setItem(STREAK_KEY, JSON.stringify(initial));
      return initial;
    }
    return stored;
  }

  function recordTrainingStreak() {
    const today = getDayKey(new Date());
    const yesterday = getYesterdayKey();
    const current = getStreakData();
    let nextCount = current.count || 1;

    if (current.lastDay === today) {
      nextCount = Math.max(1, nextCount);
    } else if (current.lastDay === yesterday) {
      nextCount = (current.count || 0) + 1;
    } else {
      nextCount = 1;
    }

    const updated = { count: nextCount, lastDay: today };
    localStorage.setItem(STREAK_KEY, JSON.stringify(updated));
    return updated;
  }

  function getCurrentStreakDays() {
    const data = getStreakData();
    const today = getDayKey(new Date());
    const yesterday = getYesterdayKey();
    if (data.lastDay === today || data.lastDay === yesterday) {
      return Math.max(1, Number(data.count) || 1);
    }
    return 1;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/`/g, "&#96;");
  }

  function getSettings() {
    return { ...DEFAULT_SETTINGS, ...safeParse(localStorage.getItem(SETTINGS_KEY), {}) };
  }

  function saveSettings(next) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  }

  function applyTheme(theme) {
    const isLight = theme === "light";
    document.body.classList.toggle("sigma-theme-light", isLight);
    const labelEl = document.getElementById("sigma-theme-label");
    const btnEl = document.getElementById("sigma-toggle-theme-btn");
    if (labelEl) labelEl.textContent = isLight ? "Tema claro" : "Tema oscuro";
    if (btnEl) {
      btnEl.innerHTML = isLight
        ? `<i data-lucide="moon" class="lucide-ico-sm"></i><span>Tema oscuro</span>`
        : `<i data-lucide="sun" class="lucide-ico-sm"></i><span>Tema claro</span>`;
      refreshIcons();
    }
  }

  function setFeedback(el, message, isOk) {
    if (!el) return;
    el.textContent = message || "";
    el.classList.toggle("ok", Boolean(isOk));
  }

  return {
    DB_KEY,
    SESSION_KEY,
    REMEMBER_EMAIL_KEY,
    POSTS_KEY,
    PROFILE_KEY,
    CHAT_KEY,
    SETTINGS_KEY,
    SAVED_POSTS_KEY,
    SAVED_ROUTINES_KEY,
    SAVED_METHODS_KEY,
    PRO_KEY,
    PRO_PROOFS_KEY,
    STREAK_KEY,
    DIETS_KEY,
    MEALS_KEY,
    COACHES_KEY,
    BANS_KEY,
    BIO_CRED_KEY,
    FOUNDER_EMAIL,
    FOUNDER_PHONE,
    VERIFIED_TRAINER_LABEL,
    REACTIONS_CATALOG,
    CAMERA_FILTERS,
    MUSIC_GENRES,
    buildMusicCatalog,
    PRO_PLANS,
    PAYMENT_METHODS,
    ROUTINES_CATALOG,
    METHODS_CATALOG,
    DEFAULT_COACHES,
    DEFAULT_PROFILE,
    DEFAULT_SETTINGS,
    DEFAULT_CHAT_THREADS,
    SEED_POSTS,
    SEARCH_DIRECTORY,
    refreshIcons,
    safeParse,
    normalizeEmail,
    isFounderEmail,
    formatCompactNumber,
    getStreakData,
    recordTrainingStreak,
    getCurrentStreakDays,
    escapeHtml,
    escapeAttr,
    getSettings,
    saveSettings,
    applyTheme,
    setFeedback
  };
})();
