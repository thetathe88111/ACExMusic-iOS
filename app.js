if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

const tracks = [
  { id: "1", title: "Velvet Rose", artist: "ACExMusic Studio", freq: 220, art: "./icon.jpg" },
  { id: "2", title: "Midnight Glass", artist: "ACExMusic Lo-Fi", freq: 261.63, art: "./icon.jpg" },
  { id: "3", title: "Champagne Drift", artist: "ACExMusic Ambient", freq: 293.66, art: "./icon.jpg" },
  { id: "4", title: "Ivory Echo", artist: "ACExMusic Sessions", freq: 329.63, art: "./icon.jpg" }
];

let currentIndex = 0;
let isPlaying = false;
let shuffle = false;
let repeat = false;
let audioCtx = null;
let oscNode = null;
let gainNode = null;

const audioEl = document.getElementById("audioEl");
const miniTitle = document.getElementById("miniTitle");
const miniArtist = document.getElementById("miniArtist");
const fullTitle = document.getElementById("fullTitle");
const fullArtist = document.getElementById("fullArtist");
const miniPlayBtn = document.getElementById("miniPlayBtn");
const playBtn = document.getElementById("playBtn");
const seekBar = document.getElementById("seekBar");
const currentTimeLabel = document.getElementById("currentTimeLabel");
const durationLabel = document.getElementById("durationLabel");

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function stopAmbientTone() {
  if (oscNode) {
    try { oscNode.stop(); } catch (_) {}
    oscNode.disconnect();
    oscNode = null;
  }
}

function startAmbientTone(freq) {
  stopAmbientTone();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") audioCtx.resume();
  oscNode = audioCtx.createOscillator();
  gainNode = audioCtx.createGain();
  oscNode.type = "sine";
  oscNode.frequency.value = freq;
  gainNode.gain.value = 0.06;
  oscNode.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  oscNode.start();
}

function updateTrackUi() {
  const t = tracks[currentIndex];
  if (!t) return;
  miniTitle.textContent = t.title;
  miniArtist.textContent = t.artist;
  fullTitle.textContent = t.title;
  fullArtist.textContent = t.artist;
  const glyph = isPlaying ? "⏸" : "▶";
  miniPlayBtn.textContent = glyph;
  playBtn.textContent = glyph;
}

function playTrack(index) {
  currentIndex = (index + tracks.length) % tracks.length;
  const t = tracks[currentIndex];
  stopAmbientTone();
  if (t.url) {
    audioEl.src = t.url;
    audioEl.play().catch(() => {});
  } else {
    audioEl.pause();
    audioEl.removeAttribute("src");
    startAmbientTone(t.freq || 220);
  }
  isPlaying = true;
  updateTrackUi();
}

function togglePlay() {
  const t = tracks[currentIndex];
  if (!t) return;
  if (isPlaying) {
    isPlaying = false;
    if (t.url) audioEl.pause();
    stopAmbientTone();
  } else {
    isPlaying = true;
    if (t.url) {
      if (!audioEl.src) audioEl.src = t.url;
      audioEl.play().catch(() => {});
    } else {
      startAmbientTone(t.freq || 220);
    }
  }
  updateTrackUi();
}

function nextTrack() {
  if (shuffle && tracks.length > 1) {
    let next = currentIndex;
    while (next === currentIndex) next = Math.floor(Math.random() * tracks.length);
    playTrack(next);
  } else {
    playTrack(currentIndex + 1);
  }
}

function prevTrack() {
  playTrack(currentIndex - 1);
}

function renderLists() {
  const quickGrid = document.getElementById("quickGrid");
  const trackList = document.getElementById("trackList");
  const countLabel = document.getElementById("trackCountLabel");
  countLabel.textContent = `${tracks.length} tracks`;

  quickGrid.innerHTML = "";
  trackList.innerHTML = "";

  tracks.slice(0, 4).forEach((t, idx) => {
    const card = document.createElement("div");
    card.className = "quick-tile glass-surface";
    card.innerHTML = `
      <img src="${t.art}" alt="${t.title}" class="quick-art" />
      <div>
        <div class="track-title">${t.title}</div>
        <div class="track-artist">${t.artist}</div>
      </div>
    `;
    card.onclick = () => playTrack(idx);
    quickGrid.appendChild(card);
  });

  tracks.forEach((t, idx) => {
    const row = document.createElement("div");
    row.className = "track-row glass-surface";
    row.innerHTML = `
      <img src="${t.art}" alt="${t.title}" />
      <div>
        <div class="track-title">${t.title}</div>
        <div class="track-artist">${t.artist}</div>
      </div>
    `;
    row.onclick = () => playTrack(idx);
    trackList.appendChild(row);
  });
}

// Local audio file picker (works offline on iPhone Files / iCloud Drive)
document.getElementById("fileInput").addEventListener("change", (e) => {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  files.forEach((file) => {
    const url = URL.createObjectURL(file);
    tracks.unshift({
      id: `${Date.now()}-${Math.random()}`,
      title: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Local Audio",
      url,
      art: "./icon.jpg"
    });
  });
  renderLists();
  playTrack(0);
});

// Audio element events
audioEl.addEventListener("timeupdate", () => {
  if (!audioEl.duration) return;
  seekBar.value = (audioEl.currentTime / audioEl.duration) * 100;
  currentTimeLabel.textContent = formatTime(audioEl.currentTime);
  durationLabel.textContent = formatTime(audioEl.duration);
});

audioEl.addEventListener("ended", () => {
  if (repeat) playTrack(currentIndex);
  else nextTrack();
});

seekBar.addEventListener("input", () => {
  if (audioEl.duration) {
    audioEl.currentTime = (seekBar.value / 100) * audioEl.duration;
  }
});

// Tabs
document.querySelectorAll(".nav-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-pill").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-view").forEach((v) => v.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
  });
});

// Transport controls
document.getElementById("playFeaturedBtn").onclick = () => playTrack(0);
miniPlayBtn.onclick = (e) => { e.stopPropagation(); togglePlay(); };
document.getElementById("miniNextBtn").onclick = (e) => { e.stopPropagation(); nextTrack(); };
playBtn.onclick = togglePlay;
document.getElementById("nextBtn").onclick = nextTrack;
document.getElementById("prevBtn").onclick = prevTrack;

const shuffleBtn = document.getElementById("shuffleBtn");
const repeatBtn = document.getElementById("repeatBtn");
shuffleBtn.onclick = () => { shuffle = !shuffle; shuffleBtn.classList.toggle("active", shuffle); };
repeatBtn.onclick = () => { repeat = !repeat; repeatBtn.classList.toggle("active", repeat); };

const fullPlayer = document.getElementById("fullPlayer");
document.getElementById("miniPlayer").onclick = () => fullPlayer.classList.remove("hidden");
document.getElementById("closeFullBtn").onclick = () => fullPlayer.classList.add("hidden");

// Apple UI Customizer
const rootStyle = document.documentElement.style;
const headerSub = document.getElementById("headerSubtitle");

function applyPreset(name) {
  if (name === "rose") {
    rootStyle.setProperty("--bg", "#070607");
    rootStyle.setProperty("--text", "#f7f2ee");
    rootStyle.setProperty("--muted", "#b8aba7");
    rootStyle.setProperty("--accent", "#d8a1a6");
    rootStyle.setProperty("--accent-2", "#c8a25f");
    rootStyle.setProperty("--glass-bg", "rgba(28, 22, 24, 0.56)");
    rootStyle.setProperty("--glass-border", "rgba(255, 255, 255, 0.14)");
    headerSub.textContent = "Rose Aesthetic • Spatial Glass";
  } else if (name === "mono-dark") {
    rootStyle.setProperty("--bg", "#000000");
    rootStyle.setProperty("--text", "#ffffff");
    rootStyle.setProperty("--muted", "#9a9aa0");
    rootStyle.setProperty("--accent", "#ffffff");
    rootStyle.setProperty("--accent-2", "#d1d1d6");
    rootStyle.setProperty("--glass-bg", "rgba(24, 24, 26, 0.62)");
    rootStyle.setProperty("--glass-border", "rgba(255, 255, 255, 0.16)");
    headerSub.textContent = "Monochrome Black • Spatial Glass";
  } else if (name === "mono-light") {
    rootStyle.setProperty("--bg", "#ffffff");
    rootStyle.setProperty("--text", "#000000");
    rootStyle.setProperty("--muted", "#636366");
    rootStyle.setProperty("--accent", "#000000");
    rootStyle.setProperty("--accent-2", "#3a3a3c");
    rootStyle.setProperty("--glass-bg", "rgba(242, 242, 247, 0.72)");
    rootStyle.setProperty("--glass-border", "rgba(0, 0, 0, 0.1)");
    headerSub.textContent = "Monochrome White • Spatial Glass";
  } else if (name === "ivory") {
    rootStyle.setProperty("--bg", "#faf6f3");
    rootStyle.setProperty("--text", "#1e1d1b");
    rootStyle.setProperty("--muted", "#6b5e5a");
    rootStyle.setProperty("--accent", "#a66268");
    rootStyle.setProperty("--accent-2", "#9b7843");
    rootStyle.setProperty("--glass-bg", "rgba(241, 233, 228, 0.74)");
    rootStyle.setProperty("--glass-border", "rgba(30, 29, 27, 0.1)");
    headerSub.textContent = "Warm Ivory • Spatial Glass";
  }
}

document.querySelectorAll(".preset-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".preset-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    applyPreset(chip.dataset.preset);
  });
});

document.getElementById("accentPicker").addEventListener("input", (e) => {
  rootStyle.setProperty("--accent", e.target.value);
});

document.getElementById("blurSlider").addEventListener("input", (e) => {
  rootStyle.setProperty("--blur", `${e.target.value}px`);
  document.getElementById("blurValueLabel").textContent = `${e.target.value} px`;
});

document.getElementById("radiusSlider").addEventListener("input", (e) => {
  rootStyle.setProperty("--radius", `${e.target.value}px`);
  document.getElementById("radiusValueLabel").textContent = `${e.target.value} px`;
});

document.querySelectorAll(".font-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".font-chip").forEach((c) => c.classList.remove("active"));
    chip.classList.add("active");
    rootStyle.setProperty("--font", chip.dataset.font);
  });
});

renderLists();
updateTrackUi();
