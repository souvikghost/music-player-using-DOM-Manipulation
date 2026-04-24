/* ═══════════════════════════════════════════════════
       DATA  — songs array
       Each song: { id, name, artist, genre, img, source, emoji }
       source: path to audio file (leave '' for demo)
    ═══════════════════════════════════════════════════ */
const songs = [
  { id: 1, name: "Blinding Lights", artist: "The Weeknd", genre: "Pop", emoji: "🎵", img: "", source: "./music/blinding_lights.mp3" },
  { id: 2, name: "After Hours", artist: "The Weeknd", genre: "Rock", emoji: "🎸", img: "", source: "./music/after_hours.mp3" },
  { id: 3, name: "Dame tu cosita", artist: "ABC", genre: "Hip-Hop", emoji: "🎤", img: "", source: "./music/dame_tu_cosita.mp3" },
  { id: 4, name: "Doja Cat + The Weeknd", artist: "The Weeknd", genre: "Jazz", emoji: "🎷", img: "", source: "./music/doja_cat_the_weeknd.mp3" },
  { id: 5, name: "Gangnam Style", artist: "Gangnam", genre: "Classical", emoji: "🎻", img: "", source: "./music/gangnam_style.mp3" }
];

/* ═══════════════════════════════════════════════════
       STATE
    ═══════════════════════════════════════════════════ */
let playlists = [
  { id: 1, name: "Favourites", emoji: "❤️", color: "#7b61ff", songs: [1, 7] }
];
let nextPlaylistId = 4;

let currentSongId = null; // id of currently loaded song
let isPlaying = false;
let currentGenre = "all";
let songSearchQuery = "";
let playlistSearchQ = "";
let progressTimer = null;

const audio = document.getElementById("audio-player");

/* ═══════════════════════════════════════════════════
       HELPERS
    ═══════════════════════════════════════════════════ */
function getSongById(id) {
  return songs.find((s) => s.id === id);
}

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 2500);
}

function fmtTime(sec) {
  if (isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

/* ═══════════════════════════════════════════════════
       toggleTheme()
    ═══════════════════════════════════════════════════ */
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
  const icon = document.getElementById("theme-icon");
  icon.innerHTML = isDark ? '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>' : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
}
document.getElementById("toggle-theme").addEventListener("click", toggleTheme);

/* ═══════════════════════════════════════════════════
       showSongs()  — renders filtered song list
    ═══════════════════════════════════════════════════ */
function showSongs() {
  const list = document.getElementById("song-list");
  const q = songSearchQuery.toLowerCase();

  const filtered = songs.filter((s) => {
    const matchGenre = currentGenre === "all" || s.genre === currentGenre;
    const matchSearch = s.name.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q);
    return matchGenre && matchSearch;
  });

  document.getElementById("song-count").textContent = `${filtered.length} tracks`;

  if (filtered.length === 0) {
    list.innerHTML = `<div class="empty-list">No songs found</div>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      (s) => `
        <li class="song-item ${s.id === currentSongId ? "active" : ""}"
            onclick="renderCurrentSong(${s.id})">
          <div class="song-thumb">${s.img ? `<img src="${s.img}" alt="${s.name}" />` : s.emoji}</div>
          <div class="song-info">
            <div class="song-name">${s.name}</div>
            <div class="song-artist">${s.artist}</div>
          </div>
          <span class="song-genre-tag">${s.genre}</span>
          <div class="playing-bars"><span></span><span></span><span></span></div>
        </li>
      `,
    )
    .join("");
}

/* genre dropdown change event */
document.getElementById("genre-filter").addEventListener("change", function () {
  currentGenre = this.value;
  showSongs();
});

/* song search input change event */
document.getElementById("song-search").addEventListener("input", function () {
  songSearchQuery = this.value;
  showSongs();
});

/* ═══════════════════════════════════════════════════
       renderCurrentSong(id)
    ═══════════════════════════════════════════════════ */
function renderCurrentSong(id) {
  const song = getSongById(id);
  if (!song) return;

  currentSongId = id;

  /* update card UI */
  document.getElementById("current-song-name").textContent = song.name;
  document.getElementById("current-song-artist").textContent = song.artist;

  const img = document.getElementById("current-song-img");
  const emoji = document.getElementById("album-emoji");
  if (song.img) {
    img.src = song.img;
    img.style.display = "block";
    emoji.style.display = "none";
  } else {
    img.style.display = "none";
    emoji.style.display = "block";
    emoji.textContent = song.emoji;
  }

  /* load audio */
  if (song.source) {
    audio.src = song.source;
    audio.load();
    playAudio();
  } else {
    /* demo mode — simulate play with fake progress */
    isPlaying = true;
    updatePlayIcon();
    simulateFakeProgress();
  }

  /* re-render song list to move active highlight */
  showSongs();

  /* reset progress */
  document.getElementById("progress-fill").style.width = "0%";
  document.getElementById("time-current").textContent = "0:00";
  document.getElementById("time-total").textContent = "0:00";
}

/* ═══════════════════════════════════════════════════
       Audio Controls
    ═══════════════════════════════════════════════════ */
function playAudio() {
  audio
    .play()
    .then(() => {
      isPlaying = true;
      updatePlayIcon();
    })
    .catch(() => {});
}

function pauseAudio() {
  audio.pause();
  isPlaying = false;
  updatePlayIcon();
  clearInterval(progressTimer);
}

function updatePlayIcon() {
  document.getElementById("play-icon").innerHTML = isPlaying
    ? '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>' // pause
    : '<path d="M8 5v14l11-7z"/>'; // play
}

/* play/pause button */
document.getElementById("play-btn").addEventListener("click", () => {
  if (currentSongId === null) {
    showToast("Select a song first!");
    return;
  }
  if (isPlaying) {
    if (audio.src && audio.src !== window.location.href) pauseAudio();
    else {
      isPlaying = false;
      updatePlayIcon();
      clearInterval(progressTimer);
    }
  } else {
    if (audio.src && audio.src !== window.location.href) playAudio();
    else {
      isPlaying = true;
      updatePlayIcon();
      simulateFakeProgress();
    }
  }
});

/* ─── audio real-time progress ── */
audio.addEventListener("timeupdate", () => {
  if (!audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  document.getElementById("progress-fill").style.width = pct + "%";
  document.getElementById("time-current").textContent = fmtTime(audio.currentTime);
  document.getElementById("time-total").textContent = fmtTime(audio.duration);
});

audio.addEventListener("ended", () => {
  nextSong();
});

/* progress bar click to seek */
document.getElementById("progress-bar").addEventListener("click", function (e) {
  if (!audio.duration) return;
  const rect = this.getBoundingClientRect();
  const pct = (e.clientX - rect.left) / rect.width;
  audio.currentTime = pct * audio.duration;
});

/* ─── fake progress for demo (no actual audio file) ── */
function simulateFakeProgress() {
  clearInterval(progressTimer);
  const duration = 210; // 3:30 fake duration
  let elapsed = 0;
  document.getElementById("time-total").textContent = fmtTime(duration);
  progressTimer = setInterval(() => {
    if (!isPlaying) {
      clearInterval(progressTimer);
      return;
    }
    elapsed++;
    const pct = (elapsed / duration) * 100;
    document.getElementById("progress-fill").style.width = Math.min(pct, 100) + "%";
    document.getElementById("time-current").textContent = fmtTime(elapsed);
    if (elapsed >= duration) {
      clearInterval(progressTimer);
      nextSong();
    }
  }, 1000);
}

/* ═══════════════════════════════════════════════════
       next / prev — handle edge cases
    ═══════════════════════════════════════════════════ */
function getVisibleSongs() {
  const q = songSearchQuery.toLowerCase();
  return songs.filter((s) => {
    const matchGenre = currentGenre === "all" || s.genre === currentGenre;
    const matchSearch = s.name.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q);
    return matchGenre && matchSearch;
  });
}

function nextSong() {
  const visible = getVisibleSongs();
  if (visible.length === 0) return;
  if (currentSongId === null) {
    renderCurrentSong(visible[0].id);
    return;
  }
  const idx = visible.findIndex((s) => s.id === currentSongId);
  const next = visible[(idx + 1) % visible.length]; // wraps to start
  renderCurrentSong(next.id);
}

function prevSong() {
  const visible = getVisibleSongs();
  if (visible.length === 0) return;
  if (currentSongId === null) {
    renderCurrentSong(visible[0].id);
    return;
  }
  const idx = visible.findIndex((s) => s.id === currentSongId);
  const prev = visible[(idx - 1 + visible.length) % visible.length]; // wraps to end
  renderCurrentSong(prev.id);
}

document.getElementById("next-btn").addEventListener("click", nextSong);
document.getElementById("prev-btn").addEventListener("click", prevSong);

/* ═══════════════════════════════════════════════════
       PLAYLIST RENDERING
    ═══════════════════════════════════════════════════ */
function renderPlaylists() {
  const q = playlistSearchQ.toLowerCase();
  const listEl = document.getElementById("playlist-list");
  const selectEl = document.getElementById("playlist-select-card");

  const filtered = playlists.filter((p) => p.name.toLowerCase().includes(q));

  document.getElementById("playlist-count").textContent = `${playlists.length} lists`;

  /* Rebuild the <select> in the card */
  selectEl.innerHTML = `<option value="">Select Playlist</option>` + playlists.map((p) => `<option value="${p.id}">${p.name}</option>`).join("");

  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="empty-list" style="padding:24px;text-align:center;color:var(--muted);font-family:'Space Mono',monospace;font-size:.75rem;">No playlists found</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map((p) => {
      const isOpen = p._open || false;
      const pSongs = p.songs.map((sid) => getSongById(sid)).filter(Boolean);

      const songsHTML =
        pSongs.length === 0
          ? `<div class="empty-state">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 19V6l12-3v13M9 19c0 1.1-1.34 2-3 2s-3-.9-3-2 1.34-2 3-2 3 .9 3 2zm12-3c0 1.1-1.34 2-3 2s-3-.9-3-2 1.34-2 3-2 3 .9 3 2zM9 10l12-3"/></svg>
               No songs yet
             </div>`
          : pSongs
              .map(
                (s, i) => `
              <div class="playlist-song-item">
                <span class="playlist-song-num">${i + 1}</span>
                <div class="playlist-song-info">
                  <div class="playlist-song-name">${s.name}</div>
                  <div class="playlist-song-artist">${s.artist}</div>
                </div>
                <button class="remove-song-btn" onclick="removeSongFromPlaylist(${p.id}, ${s.id})" title="Remove">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>`,
              )
              .join("");

      return `
          <div class="playlist-item ${isOpen ? "open" : ""}" id="pitem-${p.id}">
            <div class="playlist-header" onclick="renderPlaylistSong(${p.id})">
              <div class="playlist-icon" style="background:${p.color}">${p.emoji}</div>
              <div class="playlist-meta">
                <div class="playlist-name">${p.name}</div>
                <div class="playlist-count">${pSongs.length} song${pSongs.length !== 1 ? "s" : ""}</div>
              </div>
              <svg class="playlist-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </div>
            <div class="playlist-songs">${songsHTML}</div>
          </div>`;
    })
    .join("");
}

/* ═══════════════════════════════════════════════════
       renderPlaylistSong(playlistId)
       Toggles the playlist open/closed
    ═══════════════════════════════════════════════════ */
function renderPlaylistSong(playlistId) {
  const pl = playlists.find((p) => p.id === playlistId);
  if (!pl) return;
  pl._open = !pl._open;
  renderPlaylists();
}

/* ═══════════════════════════════════════════════════
       createPlaylist()
    ═══════════════════════════════════════════════════ */
function createPlaylist() {
  const input = document.getElementById("new-playlist-name");
  const name = input.value.trim();
  if (!name) {
    showToast("Enter a playlist name!");
    return;
  }

  const emojis = ["🎶", "🌟", "🔥", "💜", "🎧", "🎼", "⚡", "🌙", "🌈", "💎"];
  const colors = ["#7b61ff", "#ff6b35", "#4361ee", "#c8f135", "#ff4d6d", "#0ea5e9", "#f59e0b"];

  playlists.push({
    id: nextPlaylistId++,
    name,
    emoji: emojis[Math.floor(Math.random() * emojis.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
    songs: [],
    _open: false,
  });

  input.value = "";
  renderPlaylists();
  showToast(`Playlist "${name}" created!`);
}

document.getElementById("create-playlist-btn").addEventListener("click", createPlaylist);
document.getElementById("new-playlist-name").addEventListener("keydown", (e) => {
  if (e.key === "Enter") createPlaylist();
});

/* ═══════════════════════════════════════════════════
       addtoPlaylist()
    ═══════════════════════════════════════════════════ */
function addtoPlaylist() {
  if (currentSongId === null) {
    showToast("Play a song first!");
    return;
  }
  const sel = document.getElementById("playlist-select-card");
  const pid = parseInt(sel.value);
  if (!pid) {
    showToast("Select a playlist!");
    return;
  }

  const pl = playlists.find((p) => p.id === pid);
  const song = getSongById(currentSongId);
  if (!pl || !song) return;

  if (pl.songs.includes(currentSongId)) {
    showToast(`Already in "${pl.name}"!`);
    return;
  }

  pl.songs.push(currentSongId);
  renderPlaylists();
  showToast(`"${song.name}" added to "${pl.name}"!`);
}

document.getElementById("add-to-playlist-btn").addEventListener("click", addtoPlaylist);

/* ═══════════════════════════════════════════════════
       removeSongFromPlaylist(playlistId, songId)
    ═══════════════════════════════════════════════════ */
function removeSongFromPlaylist(playlistId, songId) {
  const pl = playlists.find((p) => p.id === playlistId);
  if (!pl) return;
  pl.songs = pl.songs.filter((id) => id !== songId);
  const song = getSongById(songId);
  renderPlaylists();
  showToast(`Removed "${song ? song.name : "song"}" from "${pl.name}"`);
}

/* ═══════════════════════════════════════════════════
       Playlist search
    ═══════════════════════════════════════════════════ */
document.getElementById("playlist-search").addEventListener("input", function () {
  playlistSearchQ = this.value;
  renderPlaylists();
});

/* ═══════════════════════════════════════════════════
       INIT
    ═══════════════════════════════════════════════════ */
showSongs();
renderPlaylists();
