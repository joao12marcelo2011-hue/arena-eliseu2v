/* =====================================================================
   Arena Eliseu — Expansão Visual & Produtividade (hoje-nav.js v1.0)
   100% compatível com CSP script-src 'self' (zero inline handlers).
   Prefixo de localStorage próprio: arena_eliseu_*
   ===================================================================== */
(() => {
  "use strict";

  const THEME_KEY = "arena_eliseu_ext_theme";
  const THEMES = [
    { id: "dark", label: "Obsidiana & Ouro" },
    { id: "light", label: "Pergaminho Claro" },
    { id: "emerald", label: "Esmeralda" },
    { id: "oled", label: "Ônix (OLED)" }
  ];

  let pomoTimer = null;
  let pomoRemaining = 25 * 60;
  let pomoRunning = false;

  const $ = id => document.getElementById(id);

  function getSavedTheme() {
    try { return localStorage.getItem(THEME_KEY) || ""; } catch (_) { return ""; }
  }

  function applyTheme(themeId) {
    const valid = THEMES.some(t => t.id === themeId) ? themeId : "dark";
    document.documentElement.setAttribute("data-theme", valid);
    const meta = $("metaThemeColor");
    if (meta) {
      const colors = { dark: "#0c0f14", light: "#f6f1e7", emerald: "#071410", oled: "#000000" };
      meta.setAttribute("content", colors[valid] || "#0c0f14");
    }
    try { localStorage.setItem(THEME_KEY, valid); } catch (_) {}
    const btn = $("btnAeThemeCycle");
    const info = THEMES.find(t => t.id === valid);
    if (btn && info) btn.textContent = `Tema: ${info.label.split(" ")[0]}`;
  }

  function cycleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const idx = THEMES.findIndex(t => t.id === cur);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id);
    const prefTheme = $("prefTheme");
    if (prefTheme && (next.id === "dark" || next.id === "light")) {
      prefTheme.value = next.id;
    }
  }

  function syncGoalRing() {
    const goalEl = $("kpiGoal");
    const ringFg = $("aeRingFg");
    const ringTxt = $("aeRingTxt");
    const subEl = $("aeQuickSub");
    if (!goalEl || !ringFg || !ringTxt) return;

    const raw = (goalEl.textContent || "0/10").trim();
    let done = 0;
    let total = 10;
    if (raw.toLowerCase().includes("feita")) {
      const m = raw.match(/\((\d+)\)/);
      done = m ? Number(m[1]) : 10;
      total = Math.max(10, done);
    } else if (raw.includes("/")) {
      const parts = raw.split("/");
      done = Number(parts[0]) || 0;
      total = Math.max(1, Number(parts[1]) || 10);
    }
    const pct = Math.min(100, Math.round((done / total) * 100));
    const circ = 2 * Math.PI * 19;
    ringFg.style.strokeDasharray = String(circ);
    ringFg.style.strokeDashoffset = String(circ - (pct / 100) * circ);
    ringTxt.textContent = `${pct}%`;

    const xp = $("heroXp") ? $("heroXp").textContent : "0";
    const streak = $("kpiStreak") ? $("kpiStreak").textContent : "0";
    if (subEl) subEl.textContent = `${xp} XP • Sequência: ${streak} • Meta: ${raw}`;
  }

  // ---------- Card PNG de Conquistas (Offline) ----------
  function exportAchievementCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");

    // Fundo
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, "#0c0f14");
    grad.addColorStop(1, "#162033");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Moldura dourada
    ctx.strokeStyle = "#e5b95c";
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 904, 484);

    const lvl = ($("heroLevel") || {}).textContent || "1";
    const rank = ($("heroRank") || {}).textContent || "Iniciante";
    const xp = ($("heroXp") || {}).textContent || "0";
    const hits = ($("kpiHits") || {}).textContent || "0";
    const acc = ($("kpiAcc") || {}).textContent || "0%";
    const ready = ($("heroReady") || {}).textContent || "0%";

    ctx.fillStyle = "#e5b95c";
    ctx.font = "700 22px system-ui, sans-serif";
    ctx.fillText("ARENA ELISEU • 2 REIS 2–9", 64, 92);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 52px Georgia, serif";
    ctx.fillText(`Nível ${lvl} — ${rank}`, 64, 168);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 24px system-ui, sans-serif";
    ctx.fillText("Vestibular Bíblico 2027 • IEADPE Área 19", 64, 214);

    const stats = [
      ["XP TOTAL", xp],
      ["ACERTOS", hits],
      ["PRECISÃO", acc],
      ["PRONTIDÃO", ready]
    ];
    stats.forEach((s, i) => {
      const x = 64 + i * 212;
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x, 270, 192, 130);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillText(s[0], x + 20, 312);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 38px system-ui, sans-serif";
      ctx.fillText(String(s[1]), x + 20, 366);
    });

    ctx.fillStyle = "#64748b";
    ctx.font = "500 18px system-ui, sans-serif";
    const dt = new Date().toLocaleDateString("pt-BR");
    ctx.fillText(`Gerado offline em ${dt}`, 64, 468);

    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `arena-eliseu-card-${dt.replace(/\//g, "-")}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    }, "image/png");
  }

  // ---------- Pomodoro (15/25 min) ----------
  function formatPomo(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updatePomoUI() {
    const box = $("aePomoFloat");
    const clock = $("aePomoClock");
    const btn = $("btnAePomoToggle");
    if (clock) clock.textContent = formatPomo(pomoRemaining);
    if (btn) btn.textContent = pomoRunning ? "Pausar" : "Iniciar";
    if (box && pomoRunning) box.classList.remove("hidden");
  }

  function togglePomo() {
    const box = $("aePomoFloat");
    if (box) box.classList.remove("hidden");
    if (pomoRunning) {
      pomoRunning = false;
      clearInterval(pomoTimer);
      pomoTimer = null;
    } else {
      if (pomoRemaining <= 0) pomoRemaining = 25 * 60;
      pomoRunning = true;
      pomoTimer = setInterval(() => {
        pomoRemaining = Math.max(0, pomoRemaining - 1);
        updatePomoUI();
        if (pomoRemaining <= 0) {
          pomoRunning = false;
          clearInterval(pomoTimer);
          pomoTimer = null;
          updatePomoUI();
        }
      }, 1000);
    }
    updatePomoUI();
  }

  // ---------- Busca Rápida / Paleta de Comandos (Ctrl+K) ----------
  const COMMANDS = [
    { label: "Ir para Atlas (2 Reis 2–9)", tag: "Aba", run: () => $("nav-trilha")?.click() },
    { label: "Ir para Quiz / Flashcards SRS", tag: "Aba", run: () => $("nav-quiz")?.click() },
    { label: "Ir para Jogos de Fixação", tag: "Aba", run: () => $("nav-jogo")?.click() },
    { label: "Ir para Simulado Cronometrado", tag: "Aba", run: () => $("nav-prova")?.click() },
    { label: "Abrir Caderno de Erros", tag: "Aba", run: () => $("nav-erros")?.click() },
    { label: "Abrir Plano & Diagnóstico PWA", tag: "Aba", run: () => $("nav-plano")?.click() },
    { label: "Abrir Textos, Áudio & Vídeo", tag: "Atlas", run: () => { $("nav-trilha")?.click(); document.querySelector('[data-atlas="midia"]')?.click(); } },
    { label: "Alternar Modo Foco de Leitura", tag: "UI", run: () => document.body.classList.toggle("ae-focus-mode") },
    { label: "Baixar Card PNG de Conquistas", tag: "PNG", run: () => exportAchievementCard() },
    { label: "Alternar Tema Visual (4 opções)", tag: "Tema", run: () => cycleTheme() },
    { label: "Abrir / Pausar Pomodoro 25 min", tag: "Foco", run: () => togglePomo() }
  ];

  function openCmd() {
    const bd = $("aeCmdBackdrop");
    const inp = $("aeCmdInput");
    if (!bd || !inp) return;
    bd.classList.remove("hidden");
    inp.value = "";
    renderCmdList("");
    inp.focus();
  }

  function closeCmd() {
    $("aeCmdBackdrop")?.classList.add("hidden");
  }

  function renderCmdList(query) {
    const list = $("aeCmdList");
    if (!list) return;
    const q = query.trim().toLowerCase();
    const items = q
      ? COMMANDS.filter(c => c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q))
      : COMMANDS;
    list.innerHTML = "";
    items.forEach(item => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ae-cmd-item";
      btn.innerHTML = `<span>${item.label}</span><span class="ae-cmd-tag">${item.tag}</span>`;
      btn.addEventListener("click", () => {
        closeCmd();
        item.run();
      });
      list.appendChild(btn);
    });
  }

  // ---------- Injeção da UI ----------
  function mountUI() {
    const main = $("mainContent");
    if (main && !$("aeQuickBar")) {
      const bar = document.createElement("section");
      bar.id = "aeQuickBar";
      bar.className = "ae-quick-bar";
      bar.setAttribute("aria-label", "Atalhos rápidos de hoje");
      bar.innerHTML = `
        <div class="ae-quick-left">
          <div class="ae-ring-wrap">
            <svg class="ae-ring-svg" viewBox="0 0 48 48" aria-hidden="true">
              <circle class="ae-ring-bg" cx="24" cy="24" r="19"></circle>
              <circle class="ae-ring-fg" id="aeRingFg" cx="24" cy="24" r="19"></circle>
            </svg>
            <div class="ae-ring-txt" id="aeRingTxt">0%</div>
          </div>
          <div class="ae-quick-meta">
            <div class="ae-quick-title">Painel Rápido • Arena Eliseu</div>
            <div class="ae-quick-sub" id="aeQuickSub">0 XP • Sequência: 0 • Meta: 0/10</div>
          </div>
        </div>
        <div class="ae-quick-actions">
          <button type="button" class="ae-pill-btn primary" id="btnAeCmd">Busca (Ctrl+K)</button>
          <button type="button" class="ae-pill-btn" id="btnAePomo">Pomodoro 25m</button>
          <button type="button" class="ae-pill-btn" id="btnAeFocus">Modo Foco</button>
          <button type="button" class="ae-pill-btn" id="btnAeCard">Card PNG</button>
          <button type="button" class="ae-pill-btn" id="btnAeThemeCycle">Tema</button>
        </div>
      `;
      main.parentNode.insertBefore(bar, main);
    }

    if (!$("aeFocusExit")) {
      const exitBtn = document.createElement("button");
      exitBtn.type = "button";
      exitBtn.id = "aeFocusExit";
      exitBtn.className = "ae-pill-btn primary ae-focus-exit";
      exitBtn.textContent = "✕ Sair do Modo Foco";
      exitBtn.addEventListener("click", () => document.body.classList.remove("ae-focus-mode"));
      document.body.appendChild(exitBtn);
    }

    if (!$("aePomoFloat")) {
      const pf = document.createElement("div");
      pf.id = "aePomoFloat";
      pf.className = "ae-pomo-float hidden";
      pf.innerHTML = `
        <span>🍅</span>
        <span id="aePomoClock">25:00</span>
        <button type="button" class="ae-pill-btn" id="btnAePomoToggle">Iniciar</button>
        <button type="button" class="ae-pill-btn" id="btnAePomoClose" aria-label="Fechar Pomodoro">✕</button>
      `;
      document.body.appendChild(pf);
      $("btnAePomoToggle")?.addEventListener("click", togglePomo);
      $("btnAePomoClose")?.addEventListener("click", () => {
        pomoRunning = false;
        clearInterval(pomoTimer);
        pomoTimer = null;
        pf.classList.add("hidden");
      });
    }

    if (!$("aeCmdBackdrop")) {
      const bd = document.createElement("div");
      bd.id = "aeCmdBackdrop";
      bd.className = "ae-cmd-backdrop hidden";
      bd.setAttribute("role", "dialog");
      bd.setAttribute("aria-modal", "true");
      bd.innerHTML = `
        <div class="ae-cmd-box">
          <input type="search" id="aeCmdInput" class="ae-cmd-input" placeholder="Ir para aba, tema, Pomodoro, Card PNG…" autocomplete="off">
          <div class="ae-cmd-list" id="aeCmdList"></div>
        </div>
      `;
      document.body.appendChild(bd);
      bd.addEventListener("click", e => { if (e.target === bd) closeCmd(); });
      $("aeCmdInput")?.addEventListener("input", e => renderCmdList(e.target.value));
    }

    // Bindings dos botões da faixa
    $("btnAeCmd")?.addEventListener("click", openCmd);
    $("btnAePomo")?.addEventListener("click", togglePomo);
    $("btnAeFocus")?.addEventListener("click", () => document.body.classList.toggle("ae-focus-mode"));
    $("btnAeCard")?.addEventListener("click", exportAchievementCard);
    $("btnAeThemeCycle")?.addEventListener("click", cycleTheme);

    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCmd();
      } else if (e.key === "Escape") {
        closeCmd();
      }
    });

    const saved = getSavedTheme();
    if (saved) applyTheme(saved);
    else {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      const info = THEMES.find(t => t.id === cur) || THEMES[0];
      const btn = $("btnAeThemeCycle");
      if (btn) btn.textContent = `Tema: ${info.label.split(" ")[0]}`;
    }

    syncGoalRing();
    setInterval(syncGoalRing, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountUI);
  } else {
    mountUI();
  }
})();
