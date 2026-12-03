(() => {
  const speech = window.speechSynthesis;
  const dbName = "cvreader-recordings";
  let activeButton = null;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("Recording storage is unavailable."));
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore("recordings", { keyPath: "name" });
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

  function stopReading() {
    speech?.cancel();
    if (activeButton) {
      activeButton.textContent = activeButton.dataset.idleText || "Read aloud";
      activeButton.setAttribute("aria-pressed", "false");
      activeButton = null;
    }
  }

  function toggleReading(text, button) {
    if (!speech || typeof SpeechSynthesisUtterance === "undefined") return false;
    if (activeButton === button && (speech.speaking || speech.pending)) { stopReading(); return true; }
    stopReading();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.onend = utterance.onerror = () => {
      if (activeButton === button) stopReading();
    };
    activeButton = button;
    button.dataset.idleText ||= button.textContent;
    button.textContent = "Stop reading";
    button.setAttribute("aria-pressed", "true");
    speech.speak(utterance);
    return true;
  }

  function previewSyllable(text, button) {
    if (!speech || typeof SpeechSynthesisUtterance === "undefined") return false;
    stopReading();
    button.dataset.idleText ||= button.textContent;
    button.textContent = "Stop preview";
    button.setAttribute("aria-pressed", "true");
    activeButton = button;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.onend = utterance.onerror = () => { if (activeButton === button) stopReading(); };
    speech.speak(utterance);
    return true;
  }

  function playRecording(blob, button) {
    if (!(blob instanceof Blob)) return false;
    stopReading();
    const audio = new Audio(URL.createObjectURL(blob));
    button.dataset.idleText ||= button.textContent;
    activeButton = button;
    button.textContent = "Stop playback";
    button.setAttribute("aria-pressed", "true");
    const finish = () => {
      URL.revokeObjectURL(audio.src);
      if (activeButton === button) stopReading();
    };
    audio.onended = audio.onerror = finish;
    audio.play().catch(finish);
    return true;
  }

  window.CVEngine = { saveRecording, getRecording, toggleReading, previewSyllable, playRecording, stopReading,
    isSpeechSupported: () => Boolean(speech && typeof SpeechSynthesisUtterance !== "undefined") };
})();
