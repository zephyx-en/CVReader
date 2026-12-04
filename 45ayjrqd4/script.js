(() => {
  const $ = (id) => document.getElementById(id);
  const version = document.createElement("small");
  version.className = "version-label";
  version.textContent = "CVReader · 1.0.0";
  document.body.append(version);

  const settingsKey = "cvreader-reading-settings";
  const themeKey = "cvreader-reader-theme";
  const importedThemesKey = "cvreader-imported-reader-themes";
  const defaults = { size: "medium", spacing: "comfortable", font: "serif" };
  const themes = [
    { id: "warm-sand", name: "Warm Sand", background: "#dfc58d", text: "#342b1c", surface: "#f7edd4", accent: "#8c6239" },
    { id: "soft-sage", name: "Soft Sage", background: "#c7d3bb", text: "#263329", surface: "#eef2e8", accent: "#557451" },
    { id: "lavender-dusk", name: "Lavender Dusk", background: "#cdc3d9", text: "#342b3d", surface: "#f0ebf4", accent: "#7164a1" },
    { id: "quiet-ocean", name: "Quiet Ocean", background: "#a8cdd0", text: "#20383a", surface: "#e6f1f1", accent: "#39777b" }
  ];
  let reading = { ...defaults };
  let importedThemes = [];
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) || "{}");
    for (const key of Object.keys(defaults)) if (Object.hasOwn(defaults, key) && Object.hasOwn(saved, key) &&
      ({ size: ["small", "medium", "large"], spacing: ["comfortable", "spacious"], font: ["serif", "sans-serif"] })[key].includes(saved[key])) reading[key] = saved[key];
  } catch { /* Keep defaults if browser storage is unavailable. */ }
  try {
    const saved = JSON.parse(localStorage.getItem(importedThemesKey) || "[]");
    if (Array.isArray(saved)) importedThemes = saved.filter((t) => t && typeof t.id === "string" && typeof t.name === "string" &&
      [t.background, t.text, t.surface, t.accent].every((c) => typeof c === "string" && /^#[\da-f]{6}$/i.test(c)) &&
      (!t.image || /^data:image\/(png|jpeg|webp);base64,/i.test(t.image)));
  } catch { /* Built-in themes remain available. */ }

  function applySettings() {
    const root = document.documentElement.style;
    root.setProperty("--reader-font-size", { small: ".95rem", medium: "1.1rem", large: "1.3rem" }[reading.size]);
    root.setProperty("--reader-line-height", { comfortable: "1.8", spacious: "2.1" }[reading.spacing]);
    root.setProperty("--reader-font-family", reading.font === "sans-serif" ? "Arial, sans-serif" : "Georgia, serif");
  }
  Object.entries({ size: $("readerFontSize"), spacing: $("readerLineSpacing"), font: $("readerFontFamily") }).forEach(([key, control]) => {
    if (!control) return;
    control.value = reading[key];
    control.addEventListener("change", () => {
      reading[key] = control.value;
      applySettings();
      try { localStorage.setItem(settingsKey, JSON.stringify(reading)); $("settingsStatus").textContent = "Your reading preferences have been saved."; }
      catch { if ($("settingsStatus")) $("settingsStatus").textContent = "Applied for this visit, but browser storage is unavailable."; }
    });
  });
  applySettings();
  $("resetSettings")?.addEventListener("click", () => {
    reading = { ...defaults };
    Object.entries({ size: $("readerFontSize"), spacing: $("readerLineSpacing"), font: $("readerFontFamily") }).forEach(([key, el]) => { if (el) el.value = reading[key]; });
    applySettings();
    try { localStorage.setItem(settingsKey, JSON.stringify(reading)); $("settingsStatus").textContent = "Preferences reset to their defaults."; }
    catch { $("settingsStatus").textContent = "Defaults applied for this visit."; }
  });

  function allThemes() { return [...themes, ...importedThemes]; }
  let activeTheme = allThemes().find((t) => t.id === localStorage.getItem(themeKey)) || themes[0];
  function applyTheme(theme) {
    const root = document.documentElement.style;
    root.setProperty("--page-background", theme.background);
    root.setProperty("--page-text", theme.text);
    root.setProperty("--surface", theme.surface);
    root.setProperty("--surface-border", `color-mix(in srgb, ${theme.text} 22%, ${theme.background})`);
    root.setProperty("--muted-text", `color-mix(in srgb, ${theme.text} 72%, ${theme.background})`);
    root.setProperty("--accent", theme.accent);
    root.setProperty("--reader-wallpaper", theme.image ? `url("${theme.image}")` : "none");
  }
  try { activeTheme = allThemes().find((t) => t.id === localStorage.getItem(themeKey)) || themes[0]; } catch { activeTheme = themes[0]; }
  applyTheme(activeTheme);

  const themeGrid = $("readerThemeShowcase");
  function renderThemes() {
    if (!themeGrid) return;
    themeGrid.replaceChildren();
    allThemes().forEach((theme) => {
      const card = document.createElement("article");
      card.className = "theme-card";
      card.setAttribute("aria-current", String(activeTheme.id === theme.id));
      const swatch = document.createElement("div");
      swatch.className = "theme-swatch";
      swatch.style.backgroundColor = theme.background;
      swatch.style.color = theme.text;
      if (theme.image) swatch.style.backgroundImage = `url("${theme.image}")`;
      swatch.textContent = "Aa";
      const title = document.createElement("h2"); title.textContent = theme.name;
      const sample = document.createElement("p"); sample.textContent = theme.description || "A comfortable place to read.";
      const actions = document.createElement("div"); actions.className = "theme-actions";
      const button = document.createElement("button"); button.type = "button";
      button.textContent = activeTheme.id === theme.id ? "Selected" : "Use this theme";
      button.setAttribute("aria-pressed", String(activeTheme.id === theme.id));
      button.addEventListener("click", () => {
        activeTheme = theme; applyTheme(theme); renderThemes();
        try { localStorage.setItem(themeKey, theme.id); } catch { /* Applies for this visit. */ }
      });
      const download = document.createElement("button"); download.type = "button";
      download.textContent = "Download SVG";
      download.addEventListener("click", () => {
        const escapeXml = (value) => String(value).replace(/[&<>\"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\\\"": "&quot;", "'": "&apos;" })[character]);
        const artwork = theme.image
          ? `<image href="${escapeXml(theme.image)}" width="640" height="360" preserveAspectRatio="xMidYMid slice"/>`
          : `<rect width="640" height="360" fill="${theme.background}"/><text x="320" y="180" text-anchor="middle" dominant-baseline="middle" font-family="Arial, sans-serif" font-size="72" font-weight="700" fill="${theme.text}">Aa</text>`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">${artwork}<rect y="280" width="640" height="80" fill="${theme.surface}" fill-opacity=".9"/><text x="320" y="326" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="${theme.text}">${escapeXml(theme.name)}</text></svg>`;
        const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        const link = document.createElement("a"); link.href = url;
        link.download = `${theme.name.replace(/[^a-z0-9_-]+/gi, "-") || "reader-theme"}.svg`;
        link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      actions.append(button, download);
      card.append(swatch, title, sample, actions); themeGrid.append(card);
    });
  }
  renderThemes();
  $("themeFileInput")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    const status = $("themeImportStatus");
    if (!file) return;
    try {
      let theme;
      const ext = file.name.split(".").pop().toLowerCase();
      const mime = { png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" }[ext];
      if (mime) {
        if (file.size > 2 * 1024 * 1024) throw new Error("Choose an image under 2 MB.");
        if (ext === "svg") throw new Error("SVG images are not supported for safety. Choose PNG, JPEG, or WEBP.");
        const image = await new Promise((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file);
        });
        theme = { id: `custom-${Date.now()}`, name: file.name.replace(/\.[^.]+$/, "") || "Image theme", background: "#e9e6ef", text: "#24212a", surface: "#f7f5fa", accent: "#7164d8", image };
      } else {
        const data = JSON.parse(await file.text());
        const hex = (v) => typeof v === "string" && /^#[\da-f]{6}$/i.test(v);
        if (!data || typeof data.name !== "string" || !data.name.trim() || !hex(data.background) || !hex(data.text) || (data.surface && !hex(data.surface)) || (data.accent && !hex(data.accent))) throw new Error("Check your JSON: name, background, and text are required; colors must be six-digit hex values.");
        theme = { id: `custom-${Date.now()}`, name: data.name.trim(), background: data.background, text: data.text, surface: data.surface || data.background, accent: data.accent || "#7164d8" };
      }
      importedThemes.push(theme);
      try { localStorage.setItem(importedThemesKey, JSON.stringify(importedThemes)); }
      catch { importedThemes.pop(); throw new Error("Could not save this theme. Browser storage may be full."); }
      activeTheme = theme; applyTheme(theme); localStorage.setItem(themeKey, theme.id); renderThemes();
      status.textContent = `Imported and applied “${theme.name}”.`;
    } catch (error) { status.textContent = error.message || "Could not import that theme."; }
    event.target.value = "";
  });

  const fileInput = $("bookFiles"), bookList = $("bookList"), reader = $("reader");
  if (fileInput && bookList && reader) {
    const storageKey = "cvreader-books";
    let books = [];
    try { const data = JSON.parse(localStorage.getItem(storageKey) || "[]"); if (Array.isArray(data)) books = data.filter((b) => b && typeof b.name === "string" && typeof b.text === "string"); } catch { books = []; }
    const content = $("bookContent"), title = $("bookTitle"), status = $("importStatus");
    const deleteDialog = $("deleteDialog");
    let pendingDelete = null, currentText = "", page = 0, pageEnds = [0];
    function saveBooks() { try { localStorage.setItem(storageKey, JSON.stringify(books)); return true; } catch { status.textContent = "Could not save books. Browser storage may be full."; return false; } }
    function displayName(book) { return book.name.replace(/\.(txt|md|bk)$/i, ""); }
    function renderBooks() {
      bookList.replaceChildren();
      books.forEach((book) => {
        const li = document.createElement("li"), open = document.createElement("button"), remove = document.createElement("button");
        open.type = "button"; open.className = "book-cover"; open.textContent = displayName(book); open.setAttribute("aria-label", `Open ${displayName(book)}`);
        open.addEventListener("click", () => openBook(book));
        remove.type = "button"; remove.className = "remove-book"; remove.textContent = "Remove"; remove.setAttribute("aria-label", `Remove ${displayName(book)}`);
        remove.addEventListener("click", () => { pendingDelete = book; $("deleteMessage").textContent = `Remove “${displayName(book)}” from your library?`; deleteDialog.showModal(); });
        li.append(open, remove); bookList.append(li);
      });
    }
    function calculatePages() {
      const width = Math.max(240, content.clientWidth - 64);
      const charsPerLine = Math.max(20, Math.floor(width / (parseFloat(getComputedStyle(content).fontSize) * .55)));
      const lines = Math.max(8, Math.floor((content.clientHeight - 64) / (parseFloat(getComputedStyle(content).fontSize) * 1.8)));
      const pageSize = charsPerLine * lines;
      pageEnds = [];
      for (let i = pageSize; i < currentText.length; i += pageSize) {
        let end = currentText.lastIndexOf(" ", i);
        if (end <= (pageEnds[pageEnds.length - 1] || 0)) end = i;
        pageEnds.push(end);
      }
      if (pageEnds[pageEnds.length - 1] !== currentText.length) pageEnds.push(currentText.length);
      if (!pageEnds.length) pageEnds = [0];
    }
    function showPage() {
      const start = page ? pageEnds[page - 1] : 0;
      content.textContent = currentText.slice(start, pageEnds[page]);
      content.scrollTop = 0;
      $("bookPageStatus").textContent = `Page ${page + 1} of ${pageEnds.length}`;
      $("previousBookPage").disabled = page === 0;
      $("nextBookPage").disabled = page >= pageEnds.length - 1;
    }
    function openBook(book) {
      currentText = book.text; page = 0; title.textContent = displayName(book);
      reader.showModal(); requestAnimationFrame(() => { calculatePages(); showPage(); });
    }
    $("previousBookPage").addEventListener("click", () => { if (page > 0) { page--; showPage(); } });
    $("nextBookPage").addEventListener("click", () => { if (page < pageEnds.length - 1) { page++; showPage(); } });
    $("closeReader").addEventListener("click", () => reader.close());
    reader.addEventListener("close", () => window.CVEngine?.stopReading());
    $("playBook").addEventListener("click", () => window.CVEngine?.toggleReading(currentText, $("playBook")));
    deleteDialog.addEventListener("close", () => {
      if (deleteDialog.returnValue === "delete" && pendingDelete) { books = books.filter((b) => b !== pendingDelete); saveBooks(); renderBooks(); }
      pendingDelete = null;
    });
    fileInput.addEventListener("change", async () => {
      let imported = 0, duplicates = 0, skipped = 0;
      for (const file of fileInput.files || []) {
        if (!/\.(txt|md|bk)$/i.test(file.name)) { skipped++; continue; }
        try {
          const text = await file.text();
          if (books.some((b) => b.name === file.name && b.text === text)) { duplicates++; continue; }
          books.push({ name: file.name, text }); imported++;
        } catch { skipped++; }
      }
      const saved = imported ? saveBooks() : true;
      renderBooks();
      status.textContent = [imported && `Imported ${imported} book${imported === 1 ? "" : "s"}.`, duplicates && `${duplicates} duplicate${duplicates === 1 ? "" : "s"} skipped.`, skipped && `${skipped} unsupported or unreadable file${skipped === 1 ? "" : "s"}.`, !saved && "Some changes could not be saved."].filter(Boolean).join(" ");
      fileInput.value = "";
    });
    window.addEventListener("resize", () => { if (reader.open) { const position = page ? pageEnds[page - 1] : 0; calculatePages(); page = Math.min(pageEnds.findIndex((end) => end > position), pageEnds.length - 1); if (page < 0) page = pageEnds.length - 1; showPage(); } });
    renderBooks();
  }

  const practiceItems = "a e i o u ba be bi bo bu da de di do du fa fe fi fo fu ga ge gi go gu ha he hi ho hu ja je ji jo ju ka ke ki ko ku la le li lo lu ma me mi mo mu na ne ni no nu pa pe pi po pu ra re ri ro ru sa se si so su ta te ti to tu va ve vi vo vu wa we wi wo wu ya ye yi yo yu za ze zi zo zu am an at in it on up cat bed sit top cup ship chin thin then sing black clap stop spring street".split(" ");
  if ($("syllableDisplay")) initPractice(practiceItems);
  function initPractice(items) {
    const customKey = "cvreader-custom-practice-syllables";
    try { const saved = JSON.parse(localStorage.getItem(customKey) || "[]"); if (Array.isArray(saved)) saved.forEach((s) => { if (typeof s === "string" && !items.some((x) => x.toLowerCase() === s.toLowerCase())) items.push(s); }); } catch { /* Use the built-in set. */ }
    let index = 0, stream = null, recorder = null, chunks = [], recording = null;
    const show = async () => {
      $("syllableDisplay").textContent = items[index]; $("syllablePosition").textContent = `(${index + 1} of ${items.length})`;
      $("previousSyllable").disabled = index === 0; $("nextSyllable").disabled = index === items.length - 1;
      recording = null; $("playRecording").disabled = true;
      try { recording = await window.CVEngine.getRecording(items[index]); $("playRecording").disabled = !recording; } catch { /* Recording storage may be unavailable. */ }
      $("recordingStatus").textContent = stream ? "Microphone is ready. Record this syllable when you are ready." : "Allow microphone access if you want to make a recording.";
    };
    $("enableMicrophone").addEventListener("click", async () => {
      if (!navigator.mediaDevices?.getUserMedia) { $("recordingStatus").textContent = "Microphone recording is not supported in this browser."; return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); $("enableMicrophone").disabled = true; $("enableMicrophone").textContent = "Microphone allowed"; $("recordTake").disabled = false; $("recordingStatus").textContent = "Microphone is ready."; }
      catch { $("recordingStatus").textContent = "Microphone access was blocked or unavailable. Check your browser permissions."; }
    });
    $("recordTake").addEventListener("click", () => {
      if (!stream || !window.MediaRecorder) { $("recordingStatus").textContent = "Recording is not supported by this browser."; return; }
      try {
        chunks = []; recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        recorder.onstop = async () => {
          try { recording = new Blob(chunks, { type: recorder.mimeType || "audio/webm" }); await window.CVEngine.saveRecording(items[index], recording); $("playRecording").disabled = false; $("savedStatus").textContent = `Recording saved for “${items[index]}” on this device.`; $("recordTake").disabled = false; }
          catch { $("recordingStatus").textContent = "Could not save the recording in browser storage."; $("recordTake").disabled = false; }
        };
        recorder.start(); $("recordTake").disabled = true; $("stopTake").disabled = false; $("recordingStatus").textContent = `Recording “${items[index]}”…`;
      } catch { $("recordingStatus").textContent = "Could not start recording."; }
    });
    $("stopTake").addEventListener("click", () => { if (recorder?.state === "recording") recorder.stop(); $("stopTake").disabled = true; });
    $("previewSyllable").addEventListener("click", () => {
      if (!window.CVEngine?.previewSyllable(items[index], $("previewSyllable"))) $("recordingStatus").textContent = "Speech preview is not supported in this browser.";
    });
    $("playRecording").addEventListener("click", () => window.CVEngine?.playRecording(recording, $("playRecording")));
    $("previousSyllable").addEventListener("click", () => { if (index > 0) { index--; show(); } });
    $("nextSyllable").addEventListener("click", () => { if (index < items.length - 1) { index++; show(); } });
    $("addSyllablesForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const additions = $("customSyllables").value.split(/[\s,;]+/).filter(Boolean);
      const seen = new Set(items.map((x) => x.toLowerCase())); let count = 0;
      additions.forEach((item) => { if (!seen.has(item.toLowerCase())) { items.push(item); seen.add(item.toLowerCase()); count++; } });
      if (!count) { $("customSyllablesStatus").textContent = "Enter a new syllable; duplicates are skipped."; return; }
      try { localStorage.setItem(customKey, JSON.stringify(items.slice(practiceItems.length))); $("customSyllablesStatus").textContent = `Added ${count} syllable${count === 1 ? "" : "s"}.`; }
      catch { $("customSyllablesStatus").textContent = "Added for this visit, but could not save syllables."; }
      $("customSyllables").value = ""; show();
    });
    window.addEventListener("beforeunload", () => stream?.getTracks().forEach((track) => track.stop()));
    show();
  }

  $("downloadSourceBundle")?.addEventListener("click", async (event) => {
    const button = event.currentTarget, status = $("sourceDownloadStatus");
    const files = ["index.html", "Home.html", "About.html", "Legalstuff.html", "Settings.html", "Themes.html", "RecordSyllables.html", "Version.html", "Download-Sourcecode.html", "UIEngine.css", "script.js", "CVEngine.js", "favicon.svg"];
    button.disabled = true; status.textContent = "Preparing the source bundle…";
    try {
      const parts = await Promise.all(files.map(async (name) => { const response = await fetch(name); if (!response.ok) throw new Error(name); return `===== ${name} =====\n${await response.text()}`; }));
      const url = URL.createObjectURL(new Blob([parts.join("\n\n")], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "CVReader-Source-Code.txt"; link.click(); URL.revokeObjectURL(url);
      status.textContent = "Downloaded the source bundle.";
    } catch { status.textContent = "Could not assemble the bundle. Open this page from the project so its files can be loaded."; }
    finally { button.disabled = false; }
  });
})();
