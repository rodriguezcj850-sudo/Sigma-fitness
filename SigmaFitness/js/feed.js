window.SigmaFeed = (function () {
  const C = window.SigmaConfig;
  const A = window.SigmaAuth;

  let activeReactionPickerPostId = null;
  const openCommentsSet = new Set();
  const editingPostIdSet = new Set();

  let draftMedia = null;
  let draftWorkout = null;
  let workoutBoxOpen = false;
  let cameraStream = null;
  let cameraFacingMode = "user";
  let cameraMode = "photo";
  let selectedFilterId = "normal";
  let selectedStickerId = "none";
  let selectedMusicId = "none";
  let customAudioUrl = "";
  let customAudioName = "";
  let activeMusicGenre = "Todos";
  let musicDrawerOpen = false;
  let mediaRecorder = null;
  let recordedChunks = [];
  let isRecordingVideo = false;
  let recTimerInterval = null;
  let recSeconds = 0;

  let audioCtx = null;
  let seqTimer = null;
  let seqStep = 0;
  let customAudioEl = null;

  const STICKERS_LIST = [
    { id: "none", label: "Sin sticker", text: "" },
    { id: "sf", label: "SF Official", text: "SF OFFICIAL" },
    { id: "pr", label: "Nuevo PR", text: "NUEVO PR" },
    { id: "beast", label: "Modo Bestia", text: "MODO BESTIA" },
    { id: "lock", label: "Disciplina", text: "DISCIPLINA" }
  ];

  const MUSIC_CATALOG = C.buildMusicCatalog();

  function getPosts() {
    const list = C.safeParse(localStorage.getItem(C.POSTS_KEY), null);
    if (!Array.isArray(list) || !list.length) {
      localStorage.setItem(C.POSTS_KEY, JSON.stringify(C.SEED_POSTS));
      return C.SEED_POSTS.slice();
    }
    return list;
  }

  function savePosts(posts) {
    localStorage.setItem(C.POSTS_KEY, JSON.stringify(posts));
  }

  function getSavedPostIds() {
    const list = C.safeParse(localStorage.getItem(C.SAVED_POSTS_KEY), []);
    return Array.isArray(list) ? list : [];
  }

  function saveSavedPostIds(ids) {
    localStorage.setItem(C.SAVED_POSTS_KEY, JSON.stringify(ids));
  }

  function getProfile() {
    const saved = C.safeParse(localStorage.getItem(C.PROFILE_KEY), {});
    const merged = { ...C.DEFAULT_PROFILE, ...saved };
    if (A.isCurrentUserFounder()) {
      merged.verified = true;
      merged.verificationStatus = "verified";
      merged.verificationCategory = C.VERIFIED_TRAINER_LABEL;
    } else if (merged.verified) {
      merged.verificationCategory = C.VERIFIED_TRAINER_LABEL;
    }
    return merged;
  }

  function saveProfile(profile) {
    localStorage.setItem(C.PROFILE_KEY, JSON.stringify(profile));
  }

  function getUserAvatarHtml(sizeClass = "") {
    const profile = getProfile();
    const initial = C.escapeHtml((profile.name || "S").trim().charAt(0).toUpperCase() || "S");
    if (profile.avatarUrl) {
      return `<img src="${C.escapeAttr(profile.avatarUrl)}" alt="${C.escapeAttr(profile.name || "Avatar")}" class="${sizeClass}" />`;
    }
    return `<span>${initial}</span>`;
  }

  function syncComposerAvatar() {
    const el = document.getElementById("sigma-composer-avatar");
    if (!el) return;
    el.innerHTML = getUserAvatarHtml("");
  }

  function openComposerBody(focusInput = false) {
    const body = document.getElementById("sigma-composer-body");
    if (!body) return;
    body.classList.remove("sigma-hidden");
    syncComposerAvatar();
    if (focusInput) {
      const textarea = document.getElementById("sigma-post-text");
      if (textarea) textarea.focus();
    }
    C.refreshIcons();
  }

  function renderDraftWorkoutSummary() {
    const target = document.getElementById("sigma-workout-summary-view");
    if (!target) return;
    if (!draftWorkout || (!draftWorkout.exercise && !draftWorkout.weight && !draftWorkout.reps && !draftWorkout.rpe)) {
      target.innerHTML = "";
      return;
    }
    const parts = [];
    if (draftWorkout.exercise) parts.push(draftWorkout.exercise);
    if (draftWorkout.weight) parts.push(draftWorkout.weight);
    if (draftWorkout.reps) parts.push(`Reps: ${draftWorkout.reps}`);
    if (draftWorkout.rpe) parts.push(`RPE ${draftWorkout.rpe}`);
    target.innerHTML = `<span class="sigma-workout-chip-summary"><i data-lucide="dumbbell" class="lucide-ico-sm"></i><span>${C.escapeHtml(parts.join(" · "))}</span></span>`;
    C.refreshIcons();
  }

  function toggleWorkoutBox() {
    openComposerBody(false);
    workoutBoxOpen = !workoutBoxOpen;
    const box = document.getElementById("sigma-workout-attach-box");
    const btn = document.getElementById("sigma-toggle-workout-btn");
    if (box) box.classList.toggle("sigma-hidden", !workoutBoxOpen);
    if (btn) btn.classList.toggle("active", workoutBoxOpen || Boolean(draftWorkout));
    C.refreshIcons();
  }

  function applyDraftWorkout() {
    const ex = (document.getElementById("sigma-wo-exercise")?.value || "").trim();
    const wt = (document.getElementById("sigma-wo-weight")?.value || "").trim();
    const rp = (document.getElementById("sigma-wo-reps")?.value || "").trim();
    const rpe = (document.getElementById("sigma-wo-rpe")?.value || "").trim();

    if (!ex && !wt && !rp && !rpe) {
      draftWorkout = null;
    } else {
      draftWorkout = { exercise: ex, weight: wt, reps: rp, rpe: rpe };
    }
    renderDraftWorkoutSummary();
    workoutBoxOpen = false;
    const box = document.getElementById("sigma-workout-attach-box");
    if (box) box.classList.add("sigma-hidden");
    const btn = document.getElementById("sigma-toggle-workout-btn");
    if (btn) btn.classList.toggle("active", Boolean(draftWorkout));
  }

  function clearDraftWorkout() {
    draftWorkout = null;
    workoutBoxOpen = false;
    ["sigma-wo-exercise", "sigma-wo-weight", "sigma-wo-reps", "sigma-wo-rpe"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    const box = document.getElementById("sigma-workout-attach-box");
    if (box) box.classList.add("sigma-hidden");
    const btn = document.getElementById("sigma-toggle-workout-btn");
    if (btn) btn.classList.remove("active");
    renderDraftWorkoutSummary();
  }

  function renderDraftPreview() {
    const preview = document.getElementById("sigma-draft-preview");
    const clearBtn = document.getElementById("sigma-clear-media-btn");
    if (!preview) return;
    if (!draftMedia || !draftMedia.url) {
      preview.innerHTML = "";
      if (clearBtn) clearBtn.classList.add("sigma-hidden");
      return;
    }
    if (clearBtn) clearBtn.classList.remove("sigma-hidden");
    if (draftMedia.type === "video") {
      preview.innerHTML = `<video src="${C.escapeAttr(draftMedia.url)}" controls playsinline></video>`;
    } else {
      preview.innerHTML = `<img src="${C.escapeAttr(draftMedia.url)}" alt="${C.escapeAttr(draftMedia.name || "Adjunto")}" />`;
    }
  }

  function clearDraftMedia() {
    draftMedia = null;
    const fileInput = document.getElementById("sigma-media-input");
    if (fileInput) fileInput.value = "";
    renderDraftPreview();
  }

  function handleMediaFileChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    openComposerBody(false);
    const isVideo = file.type.startsWith("video/");
    const reader = new FileReader();
    reader.onload = () => {
      draftMedia = {
        type: isVideo ? "video" : "image",
        url: String(reader.result || ""),
        name: file.name || "archivo"
      };
      renderDraftPreview();
    };
    reader.readAsDataURL(file);
  }

  function getActiveMusicTrack() {
    if (selectedMusicId === "custom" && customAudioUrl) {
      return {
        id: "custom",
        title: customAudioName || "Audio seleccionado",
        genre: "Personalizado",
        bpm: 0,
        wave: "sine",
        notes: [],
        customUrl: customAudioUrl,
        externalUrl: ""
      };
    }
    return MUSIC_CATALOG.find((m) => m.id === selectedMusicId) || MUSIC_CATALOG[0];
  }

  function stopMusicPlayback() {
    if (seqTimer) {
      clearInterval(seqTimer);
      seqTimer = null;
    }
    if (customAudioEl) {
      try {
        customAudioEl.pause();
        customAudioEl.currentTime = 0;
      } catch (_err) {}
    }
  }

  function startMusicPlayback() {
    stopMusicPlayback();
    const track = getActiveMusicTrack();
    if (!track || track.id === "none") return;

    if (track.customUrl) {
      if (!customAudioEl) customAudioEl = new Audio();
      customAudioEl.src = track.customUrl;
      customAudioEl.loop = true;
      customAudioEl.volume = 0.65;
      customAudioEl.play().catch(() => {});
      return;
    }

    if (!track.notes || !track.notes.length) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const stepMs = Math.max(150, Math.round((60 / (track.bpm || 120)) * 500));
      seqStep = 0;
      const playNote = () => {
        if (!audioCtx) return;
        const freq = track.notes[seqStep % track.notes.length];
        seqStep++;
        if (!freq) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = track.wave || "sine";
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.045, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + stepMs / 1000);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + stepMs / 1000);
      };
      playNote();
      seqTimer = setInterval(playNote, stepMs);
    } catch (_err) {}
  }

  function renderMusicUi() {
    const pill = document.getElementById("sigma-cam-music-pill");
    const label = document.getElementById("sigma-cam-music-label");
    const drawer = document.getElementById("sigma-cam-music-drawer");
    const track = getActiveMusicTrack();

    if (label && track) {
      label.textContent = track.id === "none" ? "Añadir sonido" : track.title;
    }
    if (pill) {
      pill.classList.toggle("active-track", Boolean(track && track.id !== "none"));
    }
    if (!drawer) return;
    drawer.classList.toggle("sigma-hidden", !musicDrawerOpen);
    if (!musicDrawerOpen) return;

    const genreButtons = C.MUSIC_GENRES.map((g) => {
      const active = activeMusicGenre === g ? "active" : "";
      return `<button type="button" class="sigma-pill ${active}" data-music-genre="${C.escapeAttr(g)}">${C.escapeHtml(g)}</button>`;
    }).join("");

    const filtered = MUSIC_CATALOG.filter((item) => {
      if (item.id === "none") return true;
      if (activeMusicGenre === "Todos") return true;
      return item.genre === activeMusicGenre;
    });

    const tracksHtml = filtered.map((t) => {
      const isSelected = t.id === selectedMusicId;
      return `
        <button type="button" class="sigma-music-track-btn ${isSelected ? "active" : ""}" data-select-music="${C.escapeAttr(t.id)}">
          <span><strong>${C.escapeHtml(t.title)}</strong> <small style="opacity:0.7;">· ${C.escapeHtml(t.genre)}</small></span>
          <span>${isSelected ? "Activa" : "Usar"}</span>
        </button>
      `;
    }).join("");

    const customTrackHtml = customAudioUrl
      ? `
        <button type="button" class="sigma-music-track-btn ${selectedMusicId === "custom" ? "active" : ""}" data-select-music="custom">
          <span><strong>${C.escapeHtml(customAudioName || "Audio del dispositivo")}</strong> <small style="opacity:0.7;">· Archivo local</small></span>
          <span>${selectedMusicId === "custom" ? "Activa" : "Usar"}</span>
        </button>
      `
      : "";

    drawer.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.4rem;flex-wrap:wrap;">
        <div class="sigma-filter-pills">${genreButtons}</div>
        <button type="button" class="sigma-pay-copy-btn" id="sigma-pick-audio-file-btn">
          <i data-lucide="upload" class="lucide-ico-sm"></i><span>Subir audio</span>
        </button>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.35rem;">
        ${customTrackHtml}
        ${tracksHtml}
      </div>
    `;
    C.refreshIcons();
  }

  function renderCameraFiltersAndStickers() {
    const strip = document.getElementById("sigma-filters-strip");
    const stickerBar = document.getElementById("sigma-sticker-bar");
    const stickerOverlay = document.getElementById("sigma-cam-sticker-overlay");
    const videoEl = document.getElementById("sigma-cam-video");

    const activeFilter = C.CAMERA_FILTERS.find((f) => f.id === selectedFilterId) || C.CAMERA_FILTERS[0];
    if (videoEl) {
      videoEl.style.filter = activeFilter.css === "none" ? "" : activeFilter.css;
      videoEl.style.transform = cameraFacingMode === "user" ? "scaleX(-1)" : "none";
    }

    if (strip) {
      strip.innerHTML = C.CAMERA_FILTERS.map((f) => {
        const active = f.id === selectedFilterId ? "active" : "";
        const filterStyle = f.css === "none" ? "" : `filter:${C.escapeAttr(f.css)};`;
        return `
          <button type="button" class="sigma-filter-card ${active}" data-cam-filter="${C.escapeAttr(f.id)}">
            <div class="sigma-filter-preview-box">
              <div class="sigma-filter-silhouette" style="${filterStyle}">
                <i data-lucide="dumbbell" class="lucide-ico-sm"></i>
              </div>
            </div>
            <span>${C.escapeHtml(f.name)}</span>
          </button>
        `;
      }).join("");
    }

    if (stickerBar) {
      stickerBar.innerHTML = STICKERS_LIST.map((st) => {
        const active = st.id === selectedStickerId ? "active" : "";
        return `<button type="button" class="sigma-sticker-chip ${active}" data-cam-sticker="${C.escapeAttr(st.id)}">${C.escapeHtml(st.label)}</button>`;
      }).join("");
    }

    const activeSticker = STICKERS_LIST.find((s) => s.id === selectedStickerId);
    if (stickerOverlay) {
      if (activeSticker && activeSticker.text) {
        stickerOverlay.textContent = activeSticker.text;
        stickerOverlay.classList.remove("sigma-hidden");
      } else {
        stickerOverlay.textContent = "";
        stickerOverlay.classList.add("sigma-hidden");
      }
    }

    const tagBox = document.getElementById("sigma-cam-overlay-tag");
    if (tagBox) {
      const track = getActiveMusicTrack();
      const chips = [`Filtro: ${activeFilter.name}`];
      if (track && track.id !== "none") chips.push(`Audio: ${track.title}`);
      tagBox.innerHTML = chips.map((c) => `<span class="sigma-cam-chip-badge">${C.escapeHtml(c)}</span>`).join("");
    }

    C.refreshIcons();
  }

  async function startCameraStream() {
    stopCameraStream();
    const videoEl = document.getElementById("sigma-cam-video");
    const statusEl = document.getElementById("sigma-cam-status");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (statusEl) statusEl.textContent = "Este navegador no admite acceso directo a cámara. Usa 'Subir foto/video'.";
      return;
    }
    try {
      const constraints = {
        video: { facingMode: cameraFacingMode },
        audio: cameraMode === "video"
      };
      cameraStream = await navigator.mediaDevices.getUserMedia(constraints);
      if (videoEl) {
        videoEl.srcObject = cameraStream;
        await videoEl.play().catch(() => {});
      }
      if (statusEl) {
        statusEl.textContent = cameraMode === "photo"
          ? "Toca el botón central para tomar foto."
          : "Toca el botón central para grabar video.";
      }
    } catch (_err) {
      if (statusEl) statusEl.textContent = "Permiso de cámara denegado o no disponible. Puedes subir foto o video.";
    }
  }

  function stopCameraStream() {
    if (recTimerInterval) {
      clearInterval(recTimerInterval);
      recTimerInterval = null;
    }
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try { mediaRecorder.stop(); } catch (_err) {}
    }
    mediaRecorder = null;
    isRecordingVideo = false;
    recordedChunks = [];
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      cameraStream = null;
    }
    const videoEl = document.getElementById("sigma-cam-video");
    if (videoEl) videoEl.srcObject = null;
    const recPill = document.getElementById("sigma-rec-pill");
    if (recPill) recPill.classList.add("sigma-hidden");
    const shutter = document.getElementById("sigma-shutter-btn");
    if (shutter) shutter.classList.remove("recording");
  }

  function openCameraStudio() {
    openComposerBody(false);
    const studio = document.getElementById("sigma-camera-studio");
    if (!studio) return;
    studio.classList.remove("sigma-hidden");
    renderCameraFiltersAndStickers();
    renderMusicUi();
    startCameraStream();
    startMusicPlayback();
    C.refreshIcons();
  }

  function closeCameraStudio() {
    stopMusicPlayback();
    stopCameraStream();
    musicDrawerOpen = false;
    const studio = document.getElementById("sigma-camera-studio");
    if (studio) studio.classList.add("sigma-hidden");
  }

  function capturePhotoFromStream() {
    const videoEl = document.getElementById("sigma-cam-video");
    if (!videoEl || !videoEl.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const activeFilter = C.CAMERA_FILTERS.find((f) => f.id === selectedFilterId) || C.CAMERA_FILTERS[0];
    if (activeFilter.css !== "none") {
      ctx.filter = activeFilter.css;
    }
    if (cameraFacingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    const activeSticker = STICKERS_LIST.find((s) => s.id === selectedStickerId);
    if (activeSticker && activeSticker.text) {
      ctx.save();
      ctx.scale(cameraFacingMode === "user" ? -1 : 1, 1);
      const xPos = cameraFacingMode === "user" ? -canvas.width + 24 : 24;
      ctx.font = "800 22px sans-serif";
      ctx.fillStyle = "rgba(9, 9, 11, 0.78)";
      const textW = ctx.measureText(activeSticker.text).width;
      ctx.fillRect(xPos - 10, 18, textW + 20, 34);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(activeSticker.text, xPos, 43);
      ctx.restore();
    }

    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    draftMedia = {
      type: "image",
      url: dataUrl,
      name: `foto-sf-${Date.now()}.jpg`
    };
    renderDraftPreview();
    closeCameraStudio();
  }

  function toggleVideoRecording() {
    const shutter = document.getElementById("sigma-shutter-btn");
    const recPill = document.getElementById("sigma-rec-pill");
    const recTimerEl = document.getElementById("sigma-rec-timer");

    if (isRecordingVideo && mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
      isRecordingVideo = false;
      if (shutter) shutter.classList.remove("recording");
      if (recPill) recPill.classList.add("sigma-hidden");
      if (recTimerInterval) {
        clearInterval(recTimerInterval);
        recTimerInterval = null;
      }
      return;
    }

    if (!cameraStream || typeof MediaRecorder === "undefined") return;
    recordedChunks = [];
    try {
      mediaRecorder = new MediaRecorder(cameraStream);
    } catch (_err) {
      return;
    }
    mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) recordedChunks.push(ev.data);
    };
    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || "video/webm" });
      const reader = new FileReader();
      reader.onload = () => {
        draftMedia = {
          type: "video",
          url: String(reader.result || ""),
          name: `video-sf-${Date.now()}.webm`
        };
        renderDraftPreview();
        closeCameraStudio();
      };
      reader.readAsDataURL(blob);
    };

    mediaRecorder.start();
    isRecordingVideo = true;
    recSeconds = 0;
    if (recTimerEl) recTimerEl.textContent = "00:00";
    if (recPill) recPill.classList.remove("sigma-hidden");
    if (shutter) shutter.classList.add("recording");

    recTimerInterval = setInterval(() => {
      recSeconds++;
      const mm = String(Math.floor(recSeconds / 60)).padStart(2, "0");
      const ss = String(recSeconds % 60).padStart(2, "0");
      if (recTimerEl) recTimerEl.textContent = `${mm}:${ss}`;
    }, 1000);
  }

  function handleShutterClick() {
    if (cameraMode === "photo") {
      capturePhotoFromStream();
    } else {
      toggleVideoRecording();
    }
  }

  function createPost({ text, workoutSummary = null, linkedRoutineId = "", linkedMethodId = "", sharedBoxTitle = "", sharedBoxBadge = "", sharedBoxContent = "", media = null }) {
    const session = A.getSession();
    const profile = getProfile();
    const authorName = (profile.name || session?.name || "Atleta SF").trim();
    const handle = (profile.username || "@atleta_sf").trim();
    const founder = A.isCurrentUserFounder();
    const verified = A.isCurrentUserVerified(profile);
    const streakData = C.recordTrainingStreak();

    const newPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author: authorName,
      handle: handle.startsWith("@") ? handle : `@${handle}`,
      role: "Entrenador",
      verified,
      isFounder: founder,
      streakDays: streakData.count,
      text: String(text || "").trim(),
      workoutSummary,
      linkedRoutineId: linkedRoutineId || "",
      linkedMethodId: linkedMethodId || "",
      sharedBoxTitle: sharedBoxTitle || "",
      sharedBoxBadge: sharedBoxBadge || "",
      sharedBoxContent: sharedBoxContent || "",
      mediaType: media ? media.type : null,
      mediaUrl: media ? media.url : "",
      mediaName: media ? media.name : "",
      createdAt: "Ahora mismo",
      reactions: { like: 0, love: 0, fire: 0, strong: 0, clap: 0, wow: 0 },
      userReactions: [],
      comments: []
    };

    const posts = getPosts();
    posts.unshift(newPost);
    savePosts(posts);
    return newPost;
  }

  function getPostReactionsTotal(post) {
    const rx = post.reactions || {};
    return Object.values(rx).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  function renderAuthorBadgesHtml(post) {
    const badges = [];
    if (post.isFounder) {
      badges.push(`<span class="sigma-founder-badge"><i data-lucide="crown" class="lucide-ico-sm"></i><span>Fundador</span></span>`);
    }
    if (post.verified) {
      badges.push(`<span class="sigma-verified-badge"><i data-lucide="badge-check" class="lucide-ico-sm"></i><span>${C.escapeHtml(C.VERIFIED_TRAINER_LABEL)}</span></span>`);
    }
    const streak = Number(post.streakDays) || 1;
    badges.push(`<span class="sigma-streak-badge"><i data-lucide="flame" class="lucide-ico-sm"></i><span>${streak}d</span></span>`);
    return badges.join("");
  }

  function renderSinglePostCard(post) {
    const totalReactions = getPostReactionsTotal(post);
    const commentsCount = Array.isArray(post.comments) ? post.comments.length : 0;
    const isPickerOpen = activeReactionPickerPostId === post.id;
    const isCommentsOpen = openCommentsSet.has(post.id);
    const isEditing = editingPostIdSet.has(post.id);
    const savedIds = getSavedPostIds();
    const isSaved = savedIds.includes(post.id);
    const userReactions = Array.isArray(post.userReactions) ? post.userReactions : [];
    const hasAnyReaction = userReactions.length > 0;
    const session = A.getSession();
    const profile = getProfile();
    const canManagePost = Boolean(
      session && (
        A.isCurrentUserFounder() ||
        post.handle === profile.username ||
        post.author === profile.name
      )
    );

    const reactionStatsHtml = C.REACTIONS_CATALOG.map((r) => {
      const count = Number((post.reactions && post.reactions[r.id]) || 0);
      if (!count) return "";
      return `<span class="sigma-reaction-stat"><i data-lucide="${r.icon}" class="lucide-ico-sm"></i><span>${count}</span></span>`;
    }).filter(Boolean).join("");

    const pickerButtonsHtml = C.REACTIONS_CATALOG.map((r) => {
      const reacted = userReactions.includes(r.id) ? "reacted" : "";
      return `
        <button type="button" class="sigma-reaction-option ${reacted}" data-react-post="${C.escapeAttr(post.id)}" data-react-type="${C.escapeAttr(r.id)}">
          <i data-lucide="${r.icon}" class="lucide-ico-sm"></i>
          <span>${C.escapeHtml(r.label)}</span>
        </button>
      `;
    }).join("");

    let workoutHtml = "";
    if (post.workoutSummary) {
      const w = post.workoutSummary;
      const metricParts = [];
      if (w.weight) metricParts.push(w.weight);
      if (w.reps) metricParts.push(`Reps: ${w.reps}`);
      if (w.rpe) metricParts.push(`RPE ${w.rpe}`);
      workoutHtml = `
        <div class="sigma-workout-card-badge">
          <div>
            <div class="sigma-workout-card-title">
              <i data-lucide="dumbbell" class="lucide-ico-sm"></i>
              <span>${C.escapeHtml(w.exercise || "Sesión de entrenamiento")}</span>
            </div>
            ${metricParts.length ? `<div class="sigma-workout-card-metrics">${C.escapeHtml(metricParts.join(" · "))}</div>` : ""}
          </div>
          <span class="sigma-badge">Entreno SF</span>
        </div>
      `;
    }

    let sharedBoxHtml = "";
    if (post.sharedBoxTitle || post.sharedBoxContent) {
      sharedBoxHtml = `
        <div class="sigma-shared-plan-box">
          <div class="sigma-shared-plan-header">
            <span class="sigma-shared-plan-title">${C.escapeHtml(post.sharedBoxTitle || "Ficha compartida")}</span>
            ${post.sharedBoxBadge ? `<span class="sigma-badge">${C.escapeHtml(post.sharedBoxBadge)}</span>` : ""}
          </div>
          ${post.sharedBoxContent ? `<div class="sigma-shared-plan-body">${C.escapeHtml(post.sharedBoxContent)}</div>` : ""}
        </div>
      `;
    }

    const linkActions = [];
    if (post.linkedRoutineId) {
      linkActions.push(`<button type="button" class="sigma-link-pill-btn" data-open-routine="${C.escapeAttr(post.linkedRoutineId)}"><i data-lucide="dumbbell" class="lucide-ico-sm"></i><span>Ver rutina</span></button>`);
    }
    if (post.linkedMethodId) {
      linkActions.push(`<button type="button" class="sigma-link-pill-btn" data-open-method="${C.escapeAttr(post.linkedMethodId)}"><i data-lucide="zap" class="lucide-ico-sm"></i><span>Ver método</span></button>`);
    }
    const linkActionsHtml = linkActions.length ? `<div class="sigma-post-link-actions">${linkActions.join("")}</div>` : "";

    let mediaHtml = "";
    if (post.mediaUrl) {
      if (post.mediaType === "video") {
        mediaHtml = `<div class="sigma-post-media"><video src="${C.escapeAttr(post.mediaUrl)}" controls playsinline preload="metadata"></video></div>`;
      } else {
        mediaHtml = `<div class="sigma-post-media"><img src="${C.escapeAttr(post.mediaUrl)}" alt="Publicación de ${C.escapeAttr(post.author)}" loading="lazy" /></div>`;
      }
    }

    const commentsListHtml = (post.comments || []).map((c) => `
      <div class="sigma-comment-item">
        <strong>${C.escapeHtml(c.author || "Atleta")}:</strong> ${C.escapeHtml(c.text || "")}
      </div>
    `).join("");

    const postMenuHtml = canManagePost ? `
      <div class="sigma-kebab-wrap">
        <button type="button" class="sigma-kebab-btn" data-post-menu-toggle="${C.escapeAttr(post.id)}" aria-label="Opciones de publicación" title="Más opciones">
          <i data-lucide="more-vertical" class="lucide-ico-sm"></i>
        </button>
        <div class="sigma-kebab-menu" id="sigma-post-menu-${C.escapeAttr(post.id)}">
          <button type="button" class="sigma-kebab-item" data-edit-post="${C.escapeAttr(post.id)}">
            <i data-lucide="pencil" class="lucide-ico-sm"></i><span>Editar publicación</span>
          </button>
          <button type="button" class="sigma-kebab-item danger" data-delete-post="${C.escapeAttr(post.id)}">
            <i data-lucide="trash-2" class="lucide-ico-sm"></i><span>Eliminar publicación</span>
          </button>
        </div>
      </div>
    ` : "";

    const bodyContentHtml = isEditing
      ? `
        <div class="sigma-post-edit-box">
          <textarea id="sigma-edit-textarea-${C.escapeAttr(post.id)}">${C.escapeHtml(post.text || "")}</textarea>
          <div style="display:flex;gap:0.45rem;justify-content:flex-end;">
            <button type="button" class="sigma-btn secondary" style="width:auto;padding:0.45rem 0.85rem;" data-cancel-edit-post="${C.escapeAttr(post.id)}">Cancelar</button>
            <button type="button" class="sigma-btn" style="width:auto;padding:0.45rem 0.95rem;" data-save-edit-post="${C.escapeAttr(post.id)}">Guardar cambios</button>
          </div>
        </div>
      `
      : `
        ${post.text ? `<div class="sigma-post-text">${C.escapeHtml(post.text)}</div>` : ""}
        ${workoutHtml}
        ${sharedBoxHtml}
        ${linkActionsHtml}
        ${mediaHtml}
      `;

    return `
      <article class="sigma-post-card" data-post-id="${C.escapeAttr(post.id)}">
        <div class="sigma-post-header">
          <div>
            <div class="sigma-post-author">
              <span>${C.escapeHtml(post.author)}</span>
              ${renderAuthorBadgesHtml(post)}
            </div>
            <div class="sigma-post-meta">${C.escapeHtml(post.handle)} · ${C.escapeHtml(post.createdAt || "Hoy")}</div>
          </div>
          ${postMenuHtml}
        </div>
        ${bodyContentHtml}
        <div class="sigma-reactions-row">${reactionStatsHtml}</div>
        <div class="sigma-reaction-picker ${isPickerOpen ? "open" : ""}" id="sigma-picker-${C.escapeAttr(post.id)}">
          ${pickerButtonsHtml}
        </div>
        <div class="sigma-post-actions">
          <button type="button" class="sigma-action-btn ${hasAnyReaction ? "active" : ""}" data-toggle-picker="${C.escapeAttr(post.id)}">
            <i data-lucide="flame" class="lucide-ico-sm"></i>
            <span>Reaccionar${totalReactions ? ` (${totalReactions})` : ""}</span>
          </button>
          <button type="button" class="sigma-action-btn ${isCommentsOpen ? "active" : ""}" data-toggle-comments="${C.escapeAttr(post.id)}">
            <i data-lucide="message-circle" class="lucide-ico-sm"></i>
            <span>Comentar${commentsCount ? ` (${commentsCount})` : ""}</span>
          </button>
          <button type="button" class="sigma-action-btn ${isSaved ? "active" : ""}" data-toggle-save-post="${C.escapeAttr(post.id)}">
            <i data-lucide="bookmark" class="lucide-ico-sm"></i>
            <span>${isSaved ? "Guardado" : "Guardar"}</span>
          </button>
        </div>
        <div class="sigma-comments-box ${isCommentsOpen ? "open" : ""}" id="sigma-comments-${C.escapeAttr(post.id)}">
          <div class="sigma-comments-list">${commentsListHtml}</div>
          <form class="sigma-comment-form" data-comment-form="${C.escapeAttr(post.id)}">
            <input type="text" placeholder="Escribe un comentario..." required />
            <button type="submit" class="sigma-btn">Enviar</button>
          </form>
        </div>
      </article>
    `;
  }

  function renderFeed() {
    const listEl = document.getElementById("sigma-post-list");
    if (!listEl) return;
    const posts = getPosts();
    listEl.innerHTML = posts.map(renderSinglePostCard).join("");
    C.refreshIcons();
  }

  function toggleReaction(postId, reactionType) {
    const posts = getPosts();
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    post.reactions = post.reactions || { like: 0, love: 0, fire: 0, strong: 0, clap: 0, wow: 0 };
    post.userReactions = Array.isArray(post.userReactions) ? post.userReactions : [];

    const idx = post.userReactions.indexOf(reactionType);
    if (idx >= 0) {
      post.userReactions.splice(idx, 1);
      post.reactions[reactionType] = Math.max(0, (Number(post.reactions[reactionType]) || 0) - 1);
    } else {
      post.userReactions.push(reactionType);
      post.reactions[reactionType] = (Number(post.reactions[reactionType]) || 0) + 1;
    }

    activeReactionPickerPostId = null;
    savePosts(posts);
    renderFeed();
  }

  function toggleReactionPicker(postId) {
    activeReactionPickerPostId = activeReactionPickerPostId === postId ? null : postId;
    renderFeed();
  }

  function toggleCommentsBox(postId) {
    if (openCommentsSet.has(postId)) {
      openCommentsSet.delete(postId);
    } else {
      openCommentsSet.add(postId);
    }
    renderFeed();
  }

  function toggleSavePost(postId) {
    const ids = getSavedPostIds();
    const idx = ids.indexOf(postId);
    if (idx >= 0) {
      ids.splice(idx, 1);
    } else {
      ids.unshift(postId);
    }
    saveSavedPostIds(ids);
    renderFeed();
  }

  function startEditPost(postId) {
    editingPostIdSet.add(postId);
    renderFeed();
  }

  function cancelEditPost(postId) {
    editingPostIdSet.delete(postId);
    renderFeed();
  }

  function saveEditPost(postId) {
    const textarea = document.getElementById(`sigma-edit-textarea-${postId}`);
    if (!textarea) return;
    const nextText = textarea.value.trim();
    const posts = getPosts();
    const post = posts.find((p) => p.id === postId);
    if (post) {
      post.text = nextText;
      savePosts(posts);
    }
    editingPostIdSet.delete(postId);
    renderFeed();
  }

  function deletePost(postId) {
    const posts = getPosts().filter((p) => p.id !== postId);
    savePosts(posts);
    const savedIds = getSavedPostIds().filter((id) => id !== postId);
    saveSavedPostIds(savedIds);
    renderFeed();
  }

  function addComment(postId, text) {
    const clean = String(text || "").trim();
    if (!clean) return;
    const session = A.getSession();
    const profile = getProfile();
    const author = (profile.name || session?.name || "Atleta SF").trim();
    const posts = getPosts();
    const post = posts.find((p) => p.id === postId);
    if (!post) return;
    post.comments = Array.isArray(post.comments) ? post.comments : [];
    post.comments.push({
      id: `c-${Date.now()}`,
      author,
      text: clean,
      createdAt: "Ahora"
    });
    openCommentsSet.add(postId);
    savePosts(posts);
    renderFeed();
  }

  function renderSearchResults(query = "", filterType = "all") {
    const container = document.getElementById("sigma-search-results");
    if (!container) return;
    const q = String(query || "").trim().toLowerCase();

    const matches = C.SEARCH_DIRECTORY.filter((item) => {
      const matchesType = filterType === "all" || item.type === filterType;
      if (!matchesType) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
      );
    });

    if (!matches.length) {
      container.innerHTML = `<div class="sigma-result-item"><span style="color:var(--text-secondary);font-size:0.86rem;">No encontramos resultados con ese filtro.</span></div>`;
      return;
    }

    container.innerHTML = matches.map((m) => `
      <div class="sigma-result-item">
        <div>
          <strong style="font-size:0.9rem;">${C.escapeHtml(m.title)}</strong>
          <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:0.15rem;">${C.escapeHtml(m.subtitle)}</div>
        </div>
        <span class="sigma-badge">${C.escapeHtml(m.badge)}</span>
      </div>
    `).join("");
  }

  function renderProfileView() {
    const profile = getProfile();
    const session = A.getSession();
    const posts = getPosts();
    const isFounder = A.isCurrentUserFounder();
    const isVerified = A.isCurrentUserVerified(profile);
    const currentStreak = C.getCurrentStreakDays();

    const myPosts = posts.filter((p) => {
      if (isFounder && p.isFounder) return true;
      return p.handle === profile.username || p.author === profile.name;
    });

    const handleTitleEl = document.getElementById("sigma-profile-handle-title");
    const avatarBox = document.getElementById("sigma-profile-avatar");
    const postsCountEl = document.getElementById("sigma-stat-posts");
    const followersCountEl = document.getElementById("sigma-stat-followers");
    const followingCountEl = document.getElementById("sigma-stat-following");
    const nameEl = document.getElementById("sigma-profile-name");
    const badgesEl = document.getElementById("sigma-profile-badges");
    const bioEl = document.getElementById("sigma-profile-bio");
    const gridEl = document.getElementById("sigma-profile-media-grid");

    if (handleTitleEl) handleTitleEl.textContent = profile.username || "@atleta_sf";
    if (avatarBox) avatarBox.innerHTML = getUserAvatarHtml("");
    if (postsCountEl) postsCountEl.textContent = C.formatCompactNumber(myPosts.length);
    if (followersCountEl) followersCountEl.textContent = C.formatCompactNumber(profile.followers || 0);
    if (followingCountEl) followingCountEl.textContent = C.formatCompactNumber(profile.following || 0);

    if (nameEl) {
      nameEl.textContent = profile.name || session?.name || "Atleta SF";
    }

    if (badgesEl) {
      const b = [];
      if (isFounder) {
        b.push(`<span class="sigma-founder-badge"><i data-lucide="crown" class="lucide-ico-sm"></i><span>Fundador</span></span>`);
      }
      if (isVerified) {
        b.push(`<span class="sigma-verified-badge"><i data-lucide="badge-check" class="lucide-ico-sm"></i><span>${C.escapeHtml(C.VERIFIED_TRAINER_LABEL)}</span></span>`);
      }
      b.push(`<span class="sigma-streak-badge"><i data-lucide="flame" class="lucide-ico-sm"></i><span>Racha ${currentStreak}d</span></span>`);
      badgesEl.innerHTML = b.join("");
    }

    if (bioEl) {
      bioEl.textContent = profile.bio || "";
    }

    if (gridEl) {
      const mediaPosts = myPosts.filter((p) => p.mediaUrl);
      if (!mediaPosts.length) {
        gridEl.innerHTML = `
          <div class="sigma-profile-empty-box" style="grid-column:1 / -1;">
            <p style="font-size:0.86rem;color:var(--text-secondary);">Aún no tienes fotos o videos publicados en tu perfil.</p>
          </div>
        `;
      } else {
        gridEl.innerHTML = mediaPosts.map((mp) => {
          if (mp.mediaType === "video") {
            return `<div class="sigma-profile-tile"><video src="${C.escapeAttr(mp.mediaUrl)}" muted playsinline></video></div>`;
          }
          return `<div class="sigma-profile-tile"><img src="${C.escapeAttr(mp.mediaUrl)}" alt="Media de perfil" loading="lazy" /></div>`;
        }).join("");
      }
    }

    syncComposerAvatar();
    C.refreshIcons();
  }

  function handleAvatarUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const profile = getProfile();
      profile.avatarUrl = String(reader.result || "");
      saveProfile(profile);
      renderProfileView();
      renderFeed();
    };
    reader.readAsDataURL(file);
  }

  function bindFeedEvents(onNavigateTab) {
    const trigger = document.getElementById("sigma-composer-trigger");
    if (trigger) trigger.addEventListener("click", () => openComposerBody(true));

    const openCamBtn = document.getElementById("sigma-open-camera-btn");
    if (openCamBtn) openCamBtn.addEventListener("click", openCameraStudio);

    const mediaInput = document.getElementById("sigma-media-input");
    if (mediaInput) mediaInput.addEventListener("change", handleMediaFileChange);

    const clearMediaBtn = document.getElementById("sigma-clear-media-btn");
    if (clearMediaBtn) clearMediaBtn.addEventListener("click", clearDraftMedia);

    const toggleWoBtn = document.getElementById("sigma-toggle-workout-btn");
    if (toggleWoBtn) toggleWoBtn.addEventListener("click", toggleWorkoutBox);

    const applyWoBtn = document.getElementById("sigma-apply-workout-btn");
    if (applyWoBtn) applyWoBtn.addEventListener("click", applyDraftWorkout);

    const clearWoBtn = document.getElementById("sigma-clear-workout-btn");
    if (clearWoBtn) clearWoBtn.addEventListener("click", clearDraftWorkout);

    const postForm = document.getElementById("sigma-post-form");
    if (postForm) {
      postForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const textarea = document.getElementById("sigma-post-text");
        const feedback = document.getElementById("sigma-post-feedback");
        const text = (textarea?.value || "").trim();

        if (!text && !draftMedia && !draftWorkout) {
          C.setFeedback(feedback, "Escribe algo, adjunta una foto/video o añade un entreno.", false);
          return;
        }

        createPost({
          text,
          workoutSummary: draftWorkout,
          media: draftMedia
        });

        if (textarea) textarea.value = "";
        clearDraftMedia();
        clearDraftWorkout();
        C.setFeedback(feedback, "¡Publicado en Sigma Fitness!", true);
        renderFeed();
        renderProfileView();
      });
    }

    const closeCamBtn = document.getElementById("sigma-close-cam-btn");
    if (closeCamBtn) closeCamBtn.addEventListener("click", closeCameraStudio);

    const flipCamBtn = document.getElementById("sigma-flip-cam-btn");
    if (flipCamBtn) {
      flipCamBtn.addEventListener("click", () => {
        cameraFacingMode = cameraFacingMode === "user" ? "environment" : "user";
        renderCameraFiltersAndStickers();
        startCameraStream();
      });
    }

    const shutterBtn = document.getElementById("sigma-shutter-btn");
    if (shutterBtn) shutterBtn.addEventListener("click", handleShutterClick);

    document.querySelectorAll(".sigma-cam-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        cameraMode = btn.dataset.camMode || "photo";
        document.querySelectorAll(".sigma-cam-mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
        startCameraStream();
      });
    });

    const filtersStrip = document.getElementById("sigma-filters-strip");
    if (filtersStrip) {
      filtersStrip.addEventListener("click", (e) => {
        const card = e.target.closest("[data-cam-filter]");
        if (!card) return;
        selectedFilterId = card.dataset.camFilter || "normal";
        renderCameraFiltersAndStickers();
      });
    }

    const stickerBar = document.getElementById("sigma-sticker-bar");
    if (stickerBar) {
      stickerBar.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-cam-sticker]");
        if (!chip) return;
        selectedStickerId = chip.dataset.camSticker || "none";
        renderCameraFiltersAndStickers();
      });
    }

    const musicPill = document.getElementById("sigma-cam-music-pill");
    if (musicPill) {
      musicPill.addEventListener("click", () => {
        musicDrawerOpen = !musicDrawerOpen;
        renderMusicUi();
      });
    }

    const musicDrawer = document.getElementById("sigma-cam-music-drawer");
    const audioFileInput = document.getElementById("sigma-cam-audio-file");
    if (musicDrawer) {
      musicDrawer.addEventListener("click", (e) => {
        const genreBtn = e.target.closest("[data-music-genre]");
        if (genreBtn) {
          activeMusicGenre = genreBtn.dataset.musicGenre || "Todos";
          renderMusicUi();
          return;
        }
        const trackBtn = e.target.closest("[data-select-music]");
        if (trackBtn) {
          selectedMusicId = trackBtn.dataset.selectMusic || "none";
          renderMusicUi();
          renderCameraFiltersAndStickers();
          startMusicPlayback();
          return;
        }
        if (e.target.closest("#sigma-pick-audio-file-btn") && audioFileInput) {
          audioFileInput.click();
        }
      });
    }

    if (audioFileInput) {
      audioFileInput.addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        customAudioUrl = URL.createObjectURL(f);
        customAudioName = f.name;
        selectedMusicId = "custom";
        renderMusicUi();
        renderCameraFiltersAndStickers();
        startMusicPlayback();
      });
    }

    const searchToggleBtn = document.getElementById("sigma-toggle-search-btn");
    const searchPanel = document.getElementById("sigma-search-panel");
    const searchInput = document.getElementById("sigma-search-input");
    const filterPillsWrap = document.getElementById("sigma-search-filter-pills");
    let activeSearchFilter = "all";

    if (searchToggleBtn && searchPanel) {
      searchToggleBtn.addEventListener("click", () => {
        const isOpen = searchPanel.classList.toggle("open");
        searchToggleBtn.classList.toggle("active", isOpen);
        if (isOpen) {
          renderSearchResults(searchInput?.value || "", activeSearchFilter);
          if (searchInput) searchInput.focus();
        }
      });
    }

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        renderSearchResults(searchInput.value, activeSearchFilter);
      });
    }

    if (filterPillsWrap) {
      filterPillsWrap.addEventListener("click", (e) => {
        const pill = e.target.closest("[data-filter-type]");
        if (!pill) return;
        activeSearchFilter = pill.dataset.filterType || "all";
        filterPillsWrap.querySelectorAll(".sigma-pill").forEach((p) => p.classList.toggle("active", p === pill));
        renderSearchResults(searchInput?.value || "", activeSearchFilter);
      });
    }

    const postList = document.getElementById("sigma-post-list");
    if (postList) {
      postList.addEventListener("click", (e) => {
        const menuToggle = e.target.closest("[data-post-menu-toggle]");
        if (menuToggle) {
          e.stopPropagation();
          const pid = menuToggle.dataset.postMenuToggle;
          const menuEl = document.getElementById(`sigma-post-menu-${pid}`);
          document.querySelectorAll(".sigma-kebab-menu.open").forEach((m) => {
            if (m !== menuEl) m.classList.remove("open");
          });
          if (menuEl) menuEl.classList.toggle("open");
          return;
        }

        const editBtn = e.target.closest("[data-edit-post]");
        if (editBtn) {
          startEditPost(editBtn.dataset.editPost);
          return;
        }

        const cancelEditBtn = e.target.closest("[data-cancel-edit-post]");
        if (cancelEditBtn) {
          cancelEditPost(cancelEditBtn.dataset.cancelEditPost);
          return;
        }

        const saveEditBtn = e.target.closest("[data-save-edit-post]");
        if (saveEditBtn) {
          saveEditPost(saveEditBtn.dataset.saveEditPost);
          return;
        }

        const delBtn = e.target.closest("[data-delete-post]");
        if (delBtn) {
          deletePost(delBtn.dataset.deletePost);
          return;
        }

        const pickerBtn = e.target.closest("[data-toggle-picker]");
        if (pickerBtn) {
          toggleReactionPicker(pickerBtn.dataset.togglePicker);
          return;
        }

        const reactOpt = e.target.closest("[data-react-post]");
        if (reactOpt) {
          toggleReaction(reactOpt.dataset.reactPost, reactOpt.dataset.reactType);
          return;
        }

        const commBtn = e.target.closest("[data-toggle-comments]");
        if (commBtn) {
          toggleCommentsBox(commBtn.dataset.toggleComments);
          return;
        }

        const saveBtn = e.target.closest("[data-toggle-save-post]");
        if (saveBtn) {
          toggleSavePost(saveBtn.dataset.toggleSavePost);
          return;
        }

        const routineBtn = e.target.closest("[data-open-routine]");
        if (routineBtn && typeof onNavigateTab === "function") {
          onNavigateTab("routines", { routineId: routineBtn.dataset.openRoutine });
          return;
        }

        const methodBtn = e.target.closest("[data-open-method]");
        if (methodBtn && typeof onNavigateTab === "function") {
          onNavigateTab("methods", { methodId: methodBtn.dataset.openMethod });
        }
      });

      postList.addEventListener("submit", (e) => {
        const form = e.target.closest("[data-comment-form]");
        if (!form) return;
        e.preventDefault();
        const postId = form.dataset.commentForm;
        const input = form.querySelector("input");
        if (!input) return;
        addComment(postId, input.value);
        input.value = "";
      });
    }

    const editProfileBtn = document.getElementById("sigma-edit-profile-btn");
    const profileEditForm = document.getElementById("sigma-profile-edit-form");
    const cancelProfileEditBtn = document.getElementById("sigma-cancel-profile-edit-btn");

    if (editProfileBtn && profileEditForm) {
      editProfileBtn.addEventListener("click", () => {
        const p = getProfile();
        const nameInput = document.getElementById("sigma-edit-name");
        const userInput = document.getElementById("sigma-edit-username");
        const bioInput = document.getElementById("sigma-edit-bio");
        if (nameInput) nameInput.value = p.name || "";
        if (userInput) userInput.value = p.username || "";
        if (bioInput) bioInput.value = p.bio || "";
        profileEditForm.classList.toggle("sigma-hidden");
      });
    }

    if (cancelProfileEditBtn && profileEditForm) {
      cancelProfileEditBtn.addEventListener("click", () => {
        profileEditForm.classList.add("sigma-hidden");
      });
    }

    if (profileEditForm) {
      profileEditForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const p = getProfile();
        const nextName = (document.getElementById("sigma-edit-name")?.value || "").trim();
        let nextUser = (document.getElementById("sigma-edit-username")?.value || "").trim();
        const nextBio = (document.getElementById("sigma-edit-bio")?.value || "").trim();
        if (nextUser && !nextUser.startsWith("@")) nextUser = `@${nextUser}`;

        p.name = nextName || p.name;
        p.username = nextUser || p.username;
        p.bio = nextBio;
        saveProfile(p);
        profileEditForm.classList.add("sigma-hidden");
        renderProfileView();
        renderFeed();
      });
    }

    const avatarCameraBtn = document.getElementById("sigma-avatar-camera-btn");
    const avatarFileInput = document.getElementById("sigma-avatar-file-input");
    if (avatarCameraBtn && avatarFileInput) {
      avatarCameraBtn.addEventListener("click", () => avatarFileInput.click());
      avatarFileInput.addEventListener("change", (ev) => {
        const file = ev.target.files && ev.target.files[0];
        handleAvatarUpload(file);
      });
    }
  }

  return {
    getPosts,
    savePosts,
    getSavedPostIds,
    saveSavedPostIds,
    getProfile,
    saveProfile,
    createPost,
    renderFeed,
    renderSearchResults,
    renderProfileView,
    syncComposerAvatar,
    bindFeedEvents
  };
})();
