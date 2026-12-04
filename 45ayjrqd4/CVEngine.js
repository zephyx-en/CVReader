(() => {
  const speech = window.speechSynthesis;
  const dbName = "cvreader-recordings";
  let activeButton = null;
  let activeAudio = null;
  let activeToken = 0;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("Recording storage is unavailable."));
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("recordings")) {
          request.result.createObjectStore("recordings", { keyPath: "name" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveRecording(name, blob) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("recordings", "readwrite");
      tx.objectStore("recordings").put({ name: name.toLowerCase(), blob });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error || new Error("Recording save was cancelled.")); };
    });
  }

  async function getRecording(name) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction("recordings", "readonly").objectStore("recordings").get(name.toLowerCase());
      request.onsuccess = () => { const result = request.result?.blob || null; db.close(); resolve(result); };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }

  async function getAllRecordings() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction("recordings", "readonly").objectStore("recordings").getAll();
      request.onsuccess = () => {
        const recordings = new Map(request.result.map((entry) => [entry.name.toLowerCase(), entry.blob]));
        db.close();
        resolve(recordings);
      };
      request.onerror = () => { db.close(); reject(request.error); };
    });
  }

  function resetButton(button) {
    if (!button) return;
    button.textContent = button.dataset.idleText || (button.id === "playBook" ? "Read aloud" : "Play recording");
    button.setAttribute("aria-pressed", "false");
  }

  function stopReading() {
    activeToken++;
    speech?.cancel();
    if (activeAudio) {
      activeAudio.pause();
      URL.revokeObjectURL(activeAudio.src);
      activeAudio.src = "";
      activeAudio = null;
    }
    resetButton(activeButton);
    activeButton = null;
  }

  function makeSegments(text, recordings) {
    const segments = [];
    let plain = [];
    const flush = () => {
      if (!plain.length) return;
      let chunk = "";
      for (const word of plain) {
        if (chunk && chunk.length + word.length + 1 > 120) {
          segments.push({ text: chunk });
          chunk = "";
        }
        chunk += `${chunk ? " " : ""}${word}`;
      }
      if (chunk) segments.push({ text: chunk });
      plain = [];
    };

    for (const word of text.match(/\S+/g) || []) {
      const key = word.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "").toLowerCase();
      const recording = recordings.get(key);
      if (recording) {
        flush();
        segments.push({ text: word, blob: recording });
      } else {
        plain.push(word);
      }
    }
    flush();
    return segments;
  }

  function speakSegments(segments, index, token, button) {
    if (token !== activeToken) return;
    if (index >= segments.length) {
      stopReading();
      return;
    }

    const segment = segments[index];
    if (segment.blob) {
      const audio = new Audio(URL.createObjectURL(segment.blob));
      activeAudio = audio;
      let finished = false;
      const next = (fallback = false) => {
        if (finished) return;
        finished = true;
        URL.revokeObjectURL(audio.src);
        if (activeAudio === audio) activeAudio = null;
        if (token !== activeToken) return;
        if (fallback) speakText(segment.text, () => speakSegments(segments, index + 1, token, button), token);
        else speakSegments(segments, index + 1, token, button);
      };
      audio.onended = () => next();
      audio.onerror = () => next(true);
      audio.play().catch(() => next(true));
      return;
    }
    speakText(segment.text, () => speakSegments(segments, index + 1, token, button), token);
  }

  function speakText(text, done, token) {
    if (token !== activeToken) return;
    if (!speech || typeof SpeechSynthesisUtterance === "undefined") {
      done();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.onend = done;
    utterance.onerror = done;
    speech.speak(utterance);
  }

  async function toggleReading(text, button) {
    if (!speech || typeof SpeechSynthesisUtterance === "undefined") return false;
    if (activeButton === button) { stopReading(); return true; }
    stopReading();
    const token = activeToken;
    activeButton = button;
    button.dataset.idleText ||= button.textContent;
    button.textContent = "Stop reading";
    button.setAttribute("aria-pressed", "true");

    let recordings = new Map();
    try { recordings = await getAllRecordings(); } catch { /* Continue with browser speech if storage is unavailable. */ }
    if (token !== activeToken) return true;
    speakSegments(makeSegments(text, recordings), 0, token, button);
    return true;
  }

  function previewSyllable(text, button) {
    if (!speech || typeof SpeechSynthesisUtterance === "undefined") return false;
    if (activeButton === button) { stopReading(); return true; }
    stopReading();
    const token = activeToken;
    activeButton = button;
    button.dataset.idleText ||= button.textContent;
    button.textContent = "Stop preview";
    button.setAttribute("aria-pressed", "true");
    speakText(text, () => { if (token === activeToken) stopReading(); }, token);
    return true;
  }

  function playRecording(blob, button) {
    if (!(blob instanceof Blob)) return false;
    if (activeButton === button) { stopReading(); return true; }
    stopReading();
    activeButton = button;
    button.dataset.idleText ||= button.textContent;
    button.textContent = "Stop playback";
    button.setAttribute("aria-pressed", "true");
    const audio = new Audio(URL.createObjectURL(blob));
    activeAudio = audio;
    const finish = () => {
      if (activeAudio !== audio) return;
      URL.revokeObjectURL(audio.src);
      activeAudio = null;
      stopReading();
    };
    audio.onended = audio.onerror = finish;
    audio.play().catch(finish);
    return true;
  }

  window.CVEngine = {
    saveRecording, getRecording, getAllRecordings, toggleReading, previewSyllable,
    playRecording, stopReading,
    isSpeechSupported: () => Boolean(speech && typeof SpeechSynthesisUtterance !== "undefined")
  };
})();
