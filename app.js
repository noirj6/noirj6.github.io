// Local preview build: the library starts empty. Uploads are stored
// only in this browser (IndexedDB) and are not public. Real creator-only
// publishing is being connected separately and is not part of this release.
const titles = [];

const grid = document.getElementById('catalogGrid');
const emptyState = document.getElementById('emptyState');
const resultCount = document.getElementById('resultCount');
const sectionTitle = document.getElementById('sectionTitle');
const sectionEyebrow = document.getElementById('sectionEyebrow');
const searchInput = document.getElementById('searchInput');
const studioModal = document.getElementById('studioModal');
const playerModal = document.getElementById('playerModal');
const videoPlayer = document.getElementById('videoPlayer');
const playerPlaceholder = document.getElementById('playerPlaceholder');
const toast = document.getElementById('toast');
const uploadForm = document.getElementById('uploadForm');
const videoFileInput = document.getElementById('videoFile');
const uploadLabel = document.getElementById('uploadLabel');
const dropZone = document.getElementById('dropZone');
const heroTrack = document.getElementById('heroTrack');
const heroDots = document.getElementById('heroDots');
const heroPrev = document.getElementById('heroPrev');
const heroNext = document.getElementById('heroNext');
const episodePreview = document.getElementById('episodePreview');
const uploadProgress = document.getElementById('uploadProgress');
const backendStatus = document.getElementById('backendStatus');
const footerNote = document.getElementById('footerNote');

let view = 'discover';
let activeGenre = 'All';
let uploads = [];
let playerObjectUrl = null;
let toastTimer = null;
let lastFocusedElement = null;
let heroIndex = 0;
let heroSignature = null;
let sortMode = 'newest';
let currentPlayingId = null;
let countedCurrentPlay = false;
let lastProgressSave = 0;
let autoTimer = null;
let autoInterval = null;

function episodeNumber(item) {
  const match = String(item?.episode || '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}
function formatEpisode(number) { return `Episode ${String(number).padStart(2, '0')}`; }
function seriesKey(value) { return String(value || '').trim().toLocaleLowerCase('en'); }
function nextEpisodeNumber(series, excludeId = '') {
  const key = String(series || '').trim().toLocaleLowerCase('en');
  if (!key) return 1;
  const numbers = uploads.filter(item => item.id !== excludeId && String(item.series || '').trim().toLocaleLowerCase('en') === key).map(episodeNumber).filter(Boolean);
  return numbers.length ? Math.max(...numbers) + 1 : 1;
}
function formatRuntime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600); const minutes = Math.floor((total % 3600) / 60); const secs = total % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}` : `${minutes}:${String(secs).padStart(2, '0')}`;
}

function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function getSaved() {
  try { return JSON.parse(localStorage.getItem('noir-saved') || '[]'); }
  catch { return []; }
}
function setSaved(items) {
  try { localStorage.setItem('noir-saved', JSON.stringify(items)); }
  catch { showToast('Your list could not be saved on this device.'); }
}

const PROGRESS_KEY = 'noir-progress';
const PLAYS_KEY = 'noir-plays';
function getProgressMap() { try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}'); } catch { return {}; } }
function getProgressItem(id) {
  const entry = getProgressMap()[id];
  if (!entry || !entry.d || entry.t < 2) return null;
  const pct = entry.t / entry.d;
  return pct > 0.95 ? null : { t: entry.t, d: entry.d, pct };
}
function saveProgress(id, t, d) {
  if (!id || !Number.isFinite(d) || d <= 0) return;
  const map = getProgressMap();
  if (t / d > 0.95) delete map[id]; else map[id] = { t: Math.round(t), d: Math.round(d), updated: Date.now() };
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(map)); } catch {}
}
function getPlays() { try { return JSON.parse(localStorage.getItem(PLAYS_KEY) || '{}'); } catch { return {}; } }
function bumpPlays(id) {
  const map = getPlays(); map[id] = (map[id] || 0) + 1;
  try { localStorage.setItem(PLAYS_KEY, JSON.stringify(map)); } catch {}
}
function itemMediaUrl(item) {
  if (!item) return '';
  if (item.videoUrl) return item.videoUrl;
  if (item.local && item.file instanceof Blob) {
    if (!item._objectUrl) item._objectUrl = URL.createObjectURL(item.file);
    return item._objectUrl;
  }
  return '';
}
function nextEpisodeFor(id) {
  const item = allItems().find(entry => entry.id === id);
  if (!item) return null;
  const key = seriesKey(item.series);
  if (key) {
    const siblings = allItems().filter(entry => seriesKey(entry.series) === key).sort((a, b) => episodeNumber(a) - episodeNumber(b));
    const idx = siblings.findIndex(entry => entry.id === id);
    if (idx >= 0 && idx < siblings.length - 1) return siblings[idx + 1];
    if (idx >= 0) return null;
  }
  const idx = uploads.findIndex(entry => entry.id === id);
  return idx >= 0 && idx < uploads.length - 1 ? uploads[idx + 1] : null;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('This browser does not support local video storage.'));
    const request = indexedDB.open('noir-stream-preview', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('episodes')) db.createObjectStore('episodes', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Local video storage could not be opened.'));
  });
}

async function getUploads() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('episodes', 'readonly');
    const req = tx.objectStore('episodes').getAll();
    req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error || new Error('Uploads could not be read.'));
    tx.oncomplete = () => db.close();
  });
}

async function saveUpload(episode) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('episodes', 'readwrite');
    tx.objectStore('episodes').put(episode);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const error = tx.error; db.close(); reject(error || new Error('Browser storage could not save the file.')); };
    tx.onabort = () => { const error = tx.error; db.close(); reject(error || new Error('Saving was cancelled.')); };
  });
}

async function deleteUploadFromDb(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('episodes', 'readwrite');
    tx.objectStore('episodes').delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const error = tx.error; db.close(); reject(error || new Error('The upload could not be removed.')); };
  });
}

function allItems() { return [...uploads, ...titles]; }
function visibleItems() {
  let list = allItems();
  if (view === 'anime') list = list.filter(item => item.type === 'Anime' || item.type === 'Film');
  if (view === 'manhwa') list = list.filter(item => item.type === 'Manhwa');
  if (view === 'series') list = list.filter(item => String(item.series || '').trim());
  if (view === 'saved') {
    const saved = new Set(getSaved());
    list = list.filter(item => saved.has(item.id));
  }
  if (activeGenre !== 'All') list = list.filter(item => item.genre === activeGenre);
  const query = searchInput.value.trim().toLocaleLowerCase('en');
  if (query) list = list.filter(item => [item.title, item.subtitle, item.genre, item.type, item.description, item.episode, item.series].join(' ').toLocaleLowerCase('en').includes(query));
  if (sortMode === 'az') list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
  else if (sortMode === 'episode') list.sort((a, b) => String(a.series || '').localeCompare(String(b.series || '')) || (episodeNumber(a) - episodeNumber(b)) || String(a.title || '').localeCompare(String(b.title || '')));
  else list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return list;
}

function refreshSectionHeading() {
  const headings = {
    discover: ['YOUR LIBRARY', 'Your next chapter'],
    anime: ['ANIME FOR YOUR NEXT BINGE', 'Discover anime'],
    manhwa: ['MANHWA IN MOTION', 'Manhwa stories'],
    series: ['YOUR COLLECTIONS', 'Series'],
    saved: ['YOUR PERSONAL COLLECTION', 'My List']
  };
  const [eyebrow, title] = headings[view] || headings.discover;
  sectionEyebrow.textContent = eyebrow;
  sectionTitle.innerHTML = `${safeText(title)}<span class="red-period">.</span>`;
}

function makeCard(item, index = 0) {
  const isSaved = getSaved().includes(item.id);
  const local = item.local === true;
  const artClass = item.thumbnail ? '' : (item.art || 'art-hero');
  const topLabel = local ? 'LOCAL' : item.type;
  const chapter = item.series ? `${item.series} · ${item.episode || 'Episode'}` : (item.episode || 'Your episode');
  const posStyle = item.backgroundPosition ? ` style="background-position:${safeText(item.backgroundPosition)}"` : '';
  const posterStyle = item.thumbnail ? ` style="--poster-bg:url('${safeText(item.thumbnail)}');background-position:center"` : posStyle;
  const prog = getProgressItem(item.id);
  const progPct = prog ? Math.round(prog.pct * 100) : 0;
  const mediaUrl = item.videoUrl || '';
  const previewTag = item.videoUrl
    ? `<video class="poster-preview" muted loop playsinline preload="none" data-preview src="${safeText(item.videoUrl)}"></video>`
    : ((item.local && item.file instanceof Blob) ? `<video class="poster-preview" muted loop playsinline preload="none" data-preview></video>` : '');
  return `<article class="poster-card" data-item-id="${safeText(item.id)}" style="--d:${Math.min(Number(index) * 45, 360)}ms">
    <div class="poster-wrap">
      <button class="poster-art ${artClass}"${posterStyle} type="button" data-play="${safeText(item.id)}" aria-label="${local ? 'Play local upload: ' : 'Play: '}${safeText(item.title)}">
        <span class="poster-wash"></span>
        <span class="poster-topline"><span class="poster-type ${local ? 'poster-local' : ''}">${safeText(topLabel)}</span></span>
        ${previewTag}
        <span class="poster-bottom"><span class="poster-chapter">${safeText(chapter || item.episode || '')}</span><span class="poster-title">${safeText(item.title)}</span><span class="poster-subtitle">${safeText(item.genre || 'Story')}</span>${prog ? `<span class="progress-rail poster-progress"><i style="width:${progPct}%"></i></span>` : ''}</span>
      </button>
      <button class="favorite-button ${isSaved ? 'is-saved' : ''}" type="button" data-save="${safeText(item.id)}" aria-label="${isSaved ? 'Remove from My List' : 'Add to My List'}: ${safeText(item.title)}" aria-pressed="${isSaved}">${isSaved ? '♥' : '♡'}</button>
    </div>
    <div class="poster-info"><strong>${safeText(item.type || 'Anime')}</strong><span>${safeText(item.episode || 'New episode')}${item.duration && item.duration !== 'Your video' ? ` · ${safeText(item.duration)}` : ''}</span></div>
  </article>`;
}

function captureVideoThumbnail(file) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    let done = false;
    const finish = (value = '', duration = 0) => { if (!done) { done = true; clearTimeout(timer); URL.revokeObjectURL(url); resolve({ thumbnail: value, duration: formatRuntime(duration) }); } };
    const grab = () => {
      try {
        if (!video.videoWidth) return false;
        const canvas = document.createElement('canvas');
        const width = 640; const height = Math.max(120, Math.round(640 * (video.videoHeight || 360) / (video.videoWidth || 640)));
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').drawImage(video, 0, 0, width, height);
        finish(canvas.toDataURL('image/jpeg', 0.72), video.duration);
        return true;
      } catch { return false; }
    };
    const timer = setTimeout(() => { if (!grab()) finish(''); }, 2500);
    video.muted = true; video.playsInline = true; video.preload = 'metadata';
    video.addEventListener('loadedmetadata', () => {
      const target = Number.isFinite(video.duration) && video.duration > 1 ? Math.min(2, video.duration * 0.15) : 0;
      if (target > 0) { try { video.currentTime = target; } catch { if (!grab()) finish(''); } }
      else setTimeout(() => { if (!grab()) finish('', video.duration); }, 500);
    });
    video.addEventListener('seeked', grab);
    video.addEventListener('error', () => finish(''));
    video.src = url;
  });
}

function heroSlide(item, index) {
  const isNewest = index === 0;
  const kicker = isNewest ? 'Latest upload' : 'Latest uploads';
  const meta = [item.series ? `${item.series} · ${item.episode || 'Episode'}` : (item.episode || ''), item.type, item.genre, item.duration && item.duration !== 'Your video' ? item.duration : ''].filter(Boolean).join(' · ');
  const desc = String(item.description || '').trim() || 'Your newest story, ready to play.';
  const mediaUrl = itemMediaUrl(item);
  const mediaTag = mediaUrl
    ? `<video class="hero-slide-media" data-hero-video muted loop playsinline preload="metadata" src="${safeText(mediaUrl)}"></video>`
    : `<img class="hero-slide-media" src="${safeText(item.thumbnail || 'assets/hero-mountains.jpg')}" alt="">`;
  return `<article class="hero-slide" data-hero-id="${safeText(item.id)}">
    ${mediaTag}
    <div class="hero-slide-copy">
      <span class="hero-slide-kicker"><b>●</b> ${safeText(kicker)}</span>
      <span class="hero-slide-title">${safeText(item.title)}</span>
      <p class="hero-slide-desc">${safeText(desc)}</p>
      <span class="hero-slide-meta">${safeText(meta)}</span>
      <div class="hero-slide-actions"><button class="button button--primary hero-play" type="button" data-play="${safeText(item.id)}">▶ Play</button></div>
    </div>
  </article>`;
}

function renderHero() {
  if (!heroTrack) return;
  const latest = uploads;
  const signature = latest.map(item => item.id).join('|');
  if (signature === heroSignature) return;
  heroIndex = 0;
  heroSignature = signature;
  if (!latest.length) {
    heroTrack.innerHTML = `<article class="hero-slide">
      <img class="hero-slide-media" src="assets/hero-mountains.jpg" alt="">
      <div class="hero-slide-copy">
        <span class="hero-slide-kicker"><b>●</b> Latest uploads</span>
        <span class="hero-slide-title">A new story is coming.</span>
        <p class="hero-slide-desc">The latest episodes will appear here, ready to swipe through.</p>
        <div class="hero-slide-actions"><button class="button button--primary hero-play" type="button" data-open-studio>Upload your first episode</button></div>
      </div>
    </article>`;
    heroDots.innerHTML = '';
    if (heroPrev) heroPrev.disabled = true;
    if (heroNext) heroNext.disabled = true;
    return;
  }
  heroTrack.innerHTML = latest.map(heroSlide).join('');
  heroDots.innerHTML = latest.map((item, i) => `<button class="hero-dot ${i === heroIndex ? 'is-active' : ''}" type="button" data-hero-dot="${i}" aria-label="Show ${safeText(item.title)}"></button>`).join('');
  if (heroPrev) heroPrev.disabled = latest.length < 2;
  if (heroNext) heroNext.disabled = latest.length < 2;
  requestAnimationFrame(() => { heroTrack.scrollTo({ left: heroIndex * heroTrack.clientWidth, behavior: 'auto' }); updateHeroPlayback(); });
}

function updateHeroPlayback() {
  if (!heroTrack) return;
  heroTrack.querySelectorAll('.hero-slide').forEach((slide, i) => {
    const video = slide.querySelector('video[data-hero-video]');
    if (!video) return;
    if (i === heroIndex) video.play().catch(() => {});
    else video.pause();
  });
}

function goToHeroSlide(index) {
  const count = uploads.length;
  if (!count || !heroTrack) return;
  heroIndex = Math.max(0, Math.min(index, count - 1));
  heroTrack.scrollTo({ left: heroIndex * heroTrack.clientWidth, behavior: 'smooth' });
  heroDots.querySelectorAll('.hero-dot').forEach((dot, i) => dot.classList.toggle('is-active', i === heroIndex));
  setTimeout(updateHeroPlayback, 450);
}

let heroScrollTimer = null;
if (heroTrack) {
  heroTrack.addEventListener('scroll', () => {
    const index = Math.round(heroTrack.scrollLeft / Math.max(1, heroTrack.clientWidth));
    if (index !== heroIndex) {
      heroIndex = index;
      heroDots.querySelectorAll('.hero-dot').forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    }
    clearTimeout(heroScrollTimer);
    heroScrollTimer = setTimeout(updateHeroPlayback, 180);
  }, { passive: true });
}
if (heroPrev) heroPrev.addEventListener('click', () => goToHeroSlide(heroIndex - 1));
if (heroNext) heroNext.addEventListener('click', () => goToHeroSlide(heroIndex + 1));

function renderContinue() {
  const sec = document.getElementById('continueSection');
  const row = document.getElementById('continueRow');
  if (!sec || !row) return;
  const map = getProgressMap();
  const items = Object.entries(map)
    .filter(([, entry]) => entry && entry.d && entry.t >= 2 && entry.t / entry.d <= 0.95)
    .sort((a, b) => (b[1].updated || 0) - (a[1].updated || 0))
    .map(([id]) => allItems().find(item => item.id === id))
    .filter(Boolean);
  sec.hidden = !items.length;
  if (items.length) row.innerHTML = items.map((item, i) => makeCard(item, i)).join('');
}

function renderTop10() {
  const sec = document.getElementById('topSection');
  const row = document.getElementById('topRow');
  if (!sec || !row) return;
  const plays = getPlays();
  const items = [...uploads]
    .filter(item => (plays[item.id] || 0) > 0)
    .sort((a, b) => ((plays[b.id] || 0) - (plays[a.id] || 0)) || ((b.createdAt || 0) - (a.createdAt || 0)))
    .slice(0, 10);
  sec.hidden = items.length === 0;
  if (items.length) row.innerHTML = items.map((item, i) => `<div class="top-card"><span class="top-rank" aria-hidden="true">${i + 1}</span>${makeCard(item, i)}</div>`).join('');
}

function renderStats() {
  if (!backendStatus) return;
  if (!uploads.length) { backendStatus.textContent = 'Local preview · Uploads stay on this device'; return; }
  const seriesCount = new Set(uploads.map(item => String(item.series || '').trim().toLocaleLowerCase('en')).filter(Boolean)).size;
  backendStatus.textContent = `${uploads.length} ${uploads.length === 1 ? 'episode' : 'episodes'}${seriesCount ? ` · ${seriesCount} ${seriesCount === 1 ? 'series' : 'series'}` : ''} · ${'Preview · on this device'}`;
}

function render() {
  refreshSectionHeading();
  renderHero();
  renderContinue();
  renderTop10();
  renderStats();
  const list = visibleItems();
  if (view === 'series') {
    const groups = new Map();
    for (const item of list) {
      const name = item.series.trim();
      const key = name.toLocaleLowerCase('en');
      if (!groups.has(key)) groups.set(key, { name, items: [] });
      groups.get(key).items.push(item);
    }
    grid.classList.add('catalog-grid--series');
    const episodeOrder = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
    grid.innerHTML = [...groups.values()].map(group => `<section class="series-group"><h3>${safeText(group.name)} <span class="series-count">${group.items.length} ${group.items.length === 1 ? 'episode' : 'episodes'}</span></h3><div class="series-row">${group.items.sort((a, b) => (episodeNumber(a) - episodeNumber(b)) || episodeOrder.compare(a.episode || '', b.episode || '')).map(makeCard).join('')}</div></section>`).join('');
  } else {
    grid.classList.remove('catalog-grid--series');
    grid.innerHTML = list.map(makeCard).join('');
  }
  const count = list.length;
  resultCount.textContent = `${count} ${count === 1 ? 'story' : 'stories'}`;
  emptyState.hidden = count !== 0;
  grid.hidden = count === 0;
  document.querySelectorAll('.nav-link').forEach(button => button.classList.toggle('is-active', button.dataset.view === view));
  const emptyTitle = document.getElementById('emptyTitle');
  const emptyCopy = document.getElementById('emptyCopy');
  if (!uploads.length) {
    emptyTitle.textContent = 'Your library is waiting';
    emptyCopy.textContent = 'Add an episode in Creator Studio to start your collection in this browser.';
  } else if (view === 'series' && !searchInput.value && activeGenre === 'All') {
    emptyTitle.textContent = 'No series yet';
    emptyCopy.textContent = 'Add a series name when uploading an episode to group your stories here.';
  } else if (view === 'saved' && !searchInput.value && activeGenre === 'All') {
    emptyTitle.textContent = 'Your list is empty';
    emptyCopy.textContent = 'Save a story from your library to see it here.';
  } else {
    emptyTitle.textContent = 'No stories found';
    emptyCopy.textContent = 'Try another search or category.';
  }
  document.getElementById('clearFilters').hidden = !uploads.length;

}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3300);
}

function setModalOpen(modal, open) {
  if (open) {
    lastFocusedElement = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const dialog = modal.querySelector('[role="dialog"]');
    requestAnimationFrame(() => dialog.focus());
  } else {
    modal.hidden = true;
    if (studioModal.hidden && playerModal.hidden) document.body.style.overflow = '';
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') lastFocusedElement.focus();
  }
}

function updateBackendStatus() {}
function updateStudioAccess() {}

function openStudio() {
  if (!playerModal.hidden) closePlayer();
  updateStudioAccess();
  setModalOpen(studioModal, true);
}
function closeStudio() { setModalOpen(studioModal, false); }
function stopAutoAdvance() {
  if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
  if (autoInterval) { clearInterval(autoInterval); autoInterval = null; }
  const box = document.getElementById('autoAdvance');
  if (box) box.hidden = true;
}
function startAutoAdvance(item) {
  stopAutoAdvance();
  const box = document.getElementById('autoAdvance');
  const text = document.getElementById('autoAdvanceText');
  if (!box || !text || !item) return;
  let seconds = 6;
  box.hidden = false;
  text.textContent = `Up next: ${item.title} — playing in ${seconds}s`;
  autoInterval = setInterval(() => {
    seconds -= 1;
    if (seconds <= 0) { stopAutoAdvance(); openPlayer(item.id); return; }
    text.textContent = `Up next: ${item.title} — playing in ${seconds}s`;
  }, 1000);
}
function closePlayer() {
  stopAutoAdvance();
  if (currentPlayingId && videoPlayer.duration) saveProgress(currentPlayingId, videoPlayer.currentTime, videoPlayer.duration);
  currentPlayingId = null;
  const card = document.querySelector('.player-modal');
  if (card) card.classList.remove('player-modal--theatre');
  const theatre = document.getElementById('theatreToggle');
  if (theatre) theatre.textContent = 'Theatre mode';
  videoPlayer.onloadedmetadata = null;
  videoPlayer.pause();
  videoPlayer.removeAttribute('src');
  videoPlayer.load();
  videoPlayer.hidden = true;
  playerPlaceholder.hidden = false;
  if (playerObjectUrl) URL.revokeObjectURL(playerObjectUrl);
  playerObjectUrl = null;
  document.getElementById('deleteUpload').hidden = true;
  setModalOpen(playerModal, false);
  render();
}

function renderUpNext(item) {
  const wrap = document.getElementById('upNextList');
  const section = document.getElementById('upNextSection');
  const titleEl = document.getElementById('upNextTitle');
  if (!wrap || !section) return;
  let list = [];
  if (seriesKey(item.series)) list = allItems().filter(entry => seriesKey(entry.series) === seriesKey(item.series) && entry.id !== item.id).sort((a, b) => episodeNumber(a) - episodeNumber(b));
  if (!list.length) list = uploads.filter(entry => entry.id !== item.id).slice(0, 6);
  if (titleEl) titleEl.textContent = item.series ? `More from ${item.series}` : 'Up next on NOIR';
  section.hidden = !list.length;
  wrap.innerHTML = list.map(entry => `<button class="up-next-item" type="button" data-play="${safeText(entry.id)}"><span class="up-next-thumb"${entry.thumbnail ? ` style="background-image:url('${safeText(entry.thumbnail)}')"` : ''}></span><span class="up-next-copy"><strong>${safeText(entry.title)}</strong><small>${safeText(entry.series ? `${entry.series} · ${entry.episode || ''}` : (entry.episode || entry.genre || ''))}</small></span><span class="up-next-play" aria-hidden="true">▶</span></button>`).join('');
  const next = nextEpisodeFor(item.id);
  const nextBtn = document.getElementById('nextEpisodeBtn');
  if (nextBtn) { nextBtn.hidden = !next; if (next) nextBtn.dataset.play = next.id; }
}

function openPlayer(id) {
  const item = allItems().find(entry => entry.id === id);
  if (!item) return;
  stopAutoAdvance();
  if (currentPlayingId && currentPlayingId !== id && videoPlayer.duration) saveProgress(currentPlayingId, videoPlayer.currentTime, videoPlayer.duration);
  if (playerObjectUrl) { URL.revokeObjectURL(playerObjectUrl); playerObjectUrl = null; }
  currentPlayingId = id;
  countedCurrentPlay = false;
  renderUpNext(item);
  document.getElementById('playerTitle').textContent = item.title;
  document.getElementById('placeholderTitle').textContent = item.title;
  document.getElementById('playerDescription').textContent = item.description || `${item.episode || 'Your episode'} · ${item.genre || 'Story'}`;
  document.getElementById('playerMeta').textContent = item.local ? 'YOUR UPLOAD \u00b7 LOCAL PREVIEW' : (item.series ? `${item.series} \u00b7 ${item.episode || 'Episode'}` : 'NOIR \u00b7 Published episode');
  const restorePoint = getProgressItem(id);
  videoPlayer.onloadedmetadata = () => {
    if (restorePoint && videoPlayer.duration) { try { videoPlayer.currentTime = restorePoint.t; } catch {} }
  };
  if (item.videoUrl) {
    playerPlaceholder.hidden = true;
    videoPlayer.hidden = false;
    videoPlayer.removeAttribute('data-local');
    videoPlayer.src = item.videoUrl;
    const deleteButton = document.getElementById('deleteUpload');
    deleteButton.hidden = true;
    deleteButton.dataset.deleteUpload = item.id;
  } else if (item.local && item.file instanceof Blob) {
    playerPlaceholder.hidden = true;
    videoPlayer.hidden = false;
    playerObjectUrl = URL.createObjectURL(item.file);
    videoPlayer.src = playerObjectUrl;
    document.getElementById('deleteUpload').hidden = false;
    document.getElementById('deleteUpload').dataset.deleteUpload = item.id;
  } else {
    videoPlayer.pause();
    videoPlayer.removeAttribute('src');
    videoPlayer.load();
    videoPlayer.hidden = true;
    playerPlaceholder.hidden = false;
    document.getElementById('deleteUpload').hidden = true;
  }
  setModalOpen(playerModal, true);
  if (!videoPlayer.hidden) videoPlayer.play().catch(() => showToast('Press play to start this episode.'));
}

function toggleSave(id) {
  const saved = getSaved();
  const index = saved.indexOf(id);
  if (index >= 0) saved.splice(index, 1);
  else saved.push(id);
  setSaved(saved);
  render();
  const item = allItems().find(entry => entry.id === id);
  showToast(index >= 0 ? `"${item?.title || 'this title'}" removed from My List.` : `"${item?.title || 'this title'}" added to My List.`);
}

function setGenre(genre) {
  activeGenre = genre;
  document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === genre));
  render();
}

/* NOIR AI mood finder — local, rule-based preview (no server AI yet). */
const aiForm = document.getElementById('aiForm');
const aiInput = document.getElementById('aiInput');
const aiResult = document.getElementById('aiResult');

function moodWords(text) {
  return String(text || '').toLocaleLowerCase('en').split(/[^a-z0-9]+/).filter(word => word.length > 2);
}

function recommendForMood(text) {
  const words = moodWords(text);
  if (!words.length) return null;
  let best = null;
  let bestScore = 0;
  for (const item of allItems()) {
    const haystack = [item.title, item.subtitle, item.genre, item.type, item.description, item.series, item.mood || ''].join(' ').toLocaleLowerCase('en');
    let score = 0;
    for (const word of words) {
      if (haystack.includes(word)) score += 2;
      else if (word.length >= 5 && haystack.includes(word.slice(0, 5))) score += 1;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  return bestScore > 0 ? best : null;
}

if (aiForm) {
  aiForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = aiInput.value.trim();
    const pick = recommendForMood(text);
    if (!text) {
      aiResult.textContent = 'Tell NOIR how you feel — for example “rainy night, lost city” — and it will pick a story for you.';
      return;
    }
    if (!uploads.length) {
      aiResult.textContent = 'Add an episode in Creator Studio first; the mood finder searches your local library.';
      return;
    }
    if (!pick) {
      aiResult.innerHTML = `No close match on this shelf yet. Try words like <strong>winter</strong>, <strong>ocean</strong>, <strong>desert</strong> or <strong>dark fantasy</strong>.`;
      return;
    }
    aiResult.innerHTML = `For “${safeText(text)}”, NOIR suggests <strong>${safeText(pick.title)}</strong> — ${safeText(pick.description)} <button class="button button--primary" type="button" data-play="${safeText(pick.id)}">Play episode</button>`;
  });
}

async function refreshUploads() {
  try {
    uploads = await getUploads();
  } catch (error) {
    uploads = [];
    if (!sessionStorage.getItem('noir-storage-notice')) {
      showToast('Local video storage unavailable: ' + error.message);
      sessionStorage.setItem('noir-storage-notice', '1');
    }
  }
  render();
}

function selectedFile() { return videoFileInput.files && videoFileInput.files[0]; }

function updateEpisodePreview() {
  if (!episodePreview) return;
  const form = new FormData(uploadForm);
  const series = String(form.get('series') || '').trim();
  const entered = Number(form.get('episodeNumber'));
  if (Number.isInteger(entered) && entered > 0) {
    episodePreview.textContent = `This will be saved as ${formatEpisode(entered)}${series ? ` in “${series}”` : ''}.`;
  } else if (series) {
    episodePreview.textContent = `Next episode in “${series}”: ${formatEpisode(nextEpisodeNumber(series))}.`;
  } else {
    episodePreview.textContent = 'Add a series name and NOIR will choose the next episode number automatically.';
  }
}
uploadForm.addEventListener('input', updateEpisodePreview);
uploadForm.addEventListener('change', updateEpisodePreview);

videoFileInput.addEventListener('change', () => {
  const file = selectedFile();
  uploadLabel.textContent = file ? `Selected: ${file.name}` : 'Drop a video here or choose a file';
});

['dragenter', 'dragover'].forEach(name => dropZone.addEventListener(name, event => { event.preventDefault(); dropZone.classList.add('is-dragging'); }));
['dragleave', 'drop'].forEach(name => dropZone.addEventListener(name, event => { event.preventDefault(); dropZone.classList.remove('is-dragging'); }));
dropZone.addEventListener('drop', event => {
  const file = [...(event.dataTransfer?.files || [])].find(entry => entry.type.startsWith('video/'));
  if (!file) return showToast('Please choose a video file.');
  try {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    videoFileInput.files = transfer.files;
    uploadLabel.textContent = `Selected: ${file.name}`;
  } catch {
    showToast('Please use "choose a file" to add this video.');
  }
});

uploadForm.addEventListener('submit', async event => {
  event.preventDefault();
  const file = selectedFile();
  if (!file || !file.type.startsWith('video/')) return showToast('Please choose a valid video file.');
  const form = new FormData(uploadForm);
  const title = String(form.get('title') || '').trim();
  if (!title) return showToast('Give your episode a title.');
  const series = String(form.get('series') || '').trim();
  const enteredNumber = Number(form.get('episodeNumber'));
  const chosenNumber = Number.isInteger(enteredNumber) && enteredNumber > 0 ? enteredNumber : nextEpisodeNumber(series);
  const duplicate = series && uploads.some(item => String(item.series || '').trim().toLocaleLowerCase('en') === series.toLocaleLowerCase('en') && episodeNumber(item) === chosenNumber);
  if (duplicate) return showToast(`${formatEpisode(chosenNumber)} already exists in “${series}”. Choose another number.`);
  const submit = uploadForm.querySelector('[type="submit"]');
  const setProgress = message => { if (uploadProgress) uploadProgress.textContent = message; };

    const episode = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      type: String(form.get('type') || 'Anime'),
      genre: String(form.get('genre') || 'Fantasy'),
      episode: series || enteredNumber > 0 ? formatEpisode(chosenNumber) : 'Your episode',
      series,
      description: String(form.get('description') || '').trim() || 'Your own story from your Creator Studio.',
      duration: 'Your video',
      createdAt: Date.now(),
      local: true,
      thumbnail: '',
      file
    };
    submit.disabled = true;
    submit.innerHTML = 'Saving locally…';
    try {
      const prepared = await captureVideoThumbnail(file);
      episode.thumbnail = prepared.thumbnail;
      episode.duration = prepared.duration || 'Your video';
      await saveUpload(episode);
      uploads.unshift(episode);
      uploadForm.reset();
      uploadLabel.textContent = 'Drop a video here or choose a file';
      updateEpisodePreview();
      closeStudio();
      view = 'discover';
      activeGenre = 'All';
      document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'All'));
      render();
      showToast(series ? `${formatEpisode(chosenNumber)} added to “${series}” — now your latest upload.` : 'Episode added — it is now your latest upload at the top.');
      document.getElementById('heroCarousel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (error) {
      showToast(error?.name === 'QuotaExceededError' ? 'Local browser storage is full. Remove old files or use a smaller video.' : 'Saving failed: ' + error.message);
    } finally {
      submit.disabled = false;
      submit.textContent = 'Add to local library';
    }
});

uploadForm.addEventListener('reset', () => { uploadLabel.textContent = 'Drop a video here or choose a file'; if (uploadProgress) uploadProgress.textContent = ''; requestAnimationFrame(updateEpisodePreview); });

document.addEventListener('click', async event => {
  const openButton = event.target.closest('[data-open-studio]');
  if (openButton) return openStudio();
  const closeStudioButton = event.target.closest('[data-close-modal]');
  if (closeStudioButton) return closeStudio();
  const closePlayerButton = event.target.closest('[data-close-player]');
  if (closePlayerButton) return closePlayer();
  const playButton = event.target.closest('[data-play]');
  if (playButton) return openPlayer(playButton.dataset.play);
  const heroDot = event.target.closest('[data-hero-dot]');
  if (heroDot) return goToHeroSlide(Number(heroDot.dataset.heroDot));
  const saveButton = event.target.closest('[data-save]');
  if (saveButton) return toggleSave(saveButton.dataset.save);
  const moodChip = event.target.closest('[data-mood]');
  if (moodChip) {
    aiInput.value = moodChip.dataset.mood;
    if (aiForm) aiForm.requestSubmit();
    return;
  }
  if (event.target.closest('#cancelAutoplay')) { stopAutoAdvance(); return; }
  if (event.target.closest('#theatreToggle')) {
    const card = document.querySelector('.player-modal');
    const btn = document.getElementById('theatreToggle');
    const on = card.classList.toggle('player-modal--theatre');
    if (btn) btn.textContent = on ? 'Exit theatre' : 'Theatre mode';
    return;
  }
  if (event.target.closest('#clearContinue')) {
    try { localStorage.removeItem(PROGRESS_KEY); } catch {}
    render();
    showToast('Continue watching cleared.');
    return;
  }
  const deleteButton = event.target.closest('[data-delete-upload]');
  if (deleteButton) {
    const id = deleteButton.dataset.deleteUpload;
    const item = uploads.find(entry => entry.id === id);
    if (!item) return;
    if (!window.confirm(`Delete "${item.title}" from this browser? This cannot be undone.`)) return;
    try {
      if (item._objectUrl) { URL.revokeObjectURL(item._objectUrl); item._objectUrl = null; }
      await deleteUploadFromDb(id);
      uploads = uploads.filter(entry => entry.id !== id);
      setSaved(getSaved().filter(savedId => savedId !== id));
      closePlayer();
      render();
      showToast(`"${item.title}" was removed from this browser.`);
    } catch (error) { showToast('Deleting failed: ' + error.message); }
    return;
  }
  const filterButton = event.target.closest('[data-genre]');
  if (filterButton) return setGenre(filterButton.dataset.genre);
  const navButton = event.target.closest('[data-view]');
  if (navButton) {
    view = navButton.dataset.view;
    activeGenre = 'All';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'All'));
    render();
    document.getElementById('library').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (event.target.closest('#clearFilters')) {
    searchInput.value = '';
    activeGenre = 'All';
    view = 'discover';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'All'));
    render();
  }
});

searchInput.addEventListener('input', render);
function scrollShelf(amount) {
  const shelf = view === 'series' ? grid.querySelector('.series-row') : grid;
  if (shelf) shelf.scrollBy({ left: amount, behavior: 'smooth' });
}
document.getElementById('scrollLeft').addEventListener('click', () => scrollShelf(-640));
document.getElementById('scrollRight').addEventListener('click', () => scrollShelf(640));
document.getElementById('openStudio').addEventListener('click', openStudio);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!studioModal.hidden) closeStudio();
    else if (!playerModal.hidden) closePlayer();
  }
  if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    searchInput.focus();
  }
});

videoPlayer.addEventListener('playing', () => {
  if (currentPlayingId && !countedCurrentPlay) { bumpPlays(currentPlayingId); countedCurrentPlay = true; }
});
videoPlayer.addEventListener('timeupdate', () => {
  if (!currentPlayingId) return;
  const now = Date.now();
  if (now - lastProgressSave > 2000) {
    lastProgressSave = now;
    saveProgress(currentPlayingId, videoPlayer.currentTime, videoPlayer.duration);
  }
});
videoPlayer.addEventListener('ended', () => {
  if (!currentPlayingId) return;
  saveProgress(currentPlayingId, videoPlayer.duration, videoPlayer.duration);
  const next = nextEpisodeFor(currentPlayingId);
  if (next) startAutoAdvance(next);
  else render();
});

/* Hover previews on posters (desktop pointers only). */
let previewTimer = null;
let previewVideoEl = null;
document.addEventListener('mouseover', event => {
  const art = event.target.closest('.poster-art[data-play]');
  if (!art) return;
  const vid = art.querySelector('[data-preview]');
  if (!vid || previewVideoEl === vid) return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    const item = allItems().find(entry => entry.id === art.dataset.play);
    const url = itemMediaUrl(item);
    if (!url) return;
    if (vid.dataset.src !== url) { vid.src = url; vid.dataset.src = url; }
    try { vid.currentTime = 0; } catch {}
    vid.play().catch(() => {});
    previewVideoEl = vid;
  }, 550);
});
document.addEventListener('mouseout', event => {
  const art = event.target.closest('.poster-art[data-play]');
  if (!art) return;
  if (event.relatedTarget && art.contains(event.relatedTarget)) return;
  clearTimeout(previewTimer);
  const vid = art.querySelector('[data-preview]');
  if (vid) { vid.pause(); if (previewVideoEl === vid) previewVideoEl = null; }
});

/* Scroll polish: shrinking glass header, reveal-on-scroll, back-to-top. */
const topbarEl = document.querySelector('.topbar');
const backTopBtn = document.getElementById('backTop');
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (topbarEl) topbarEl.classList.toggle('is-scrolled', y > 24);
  if (backTopBtn) backTopBtn.hidden = y < 700;
}, { passive: true });
if (backTopBtn) backTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js-reveal');
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); revealObserver.unobserve(entry.target); } });
  }, { threshold: 0.08 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-revealed'));
}

/* Subtle hero parallax (fine pointers only). */
const heroEl = document.querySelector('.hero');
if (heroEl && window.matchMedia('(pointer: fine)').matches) {
  heroEl.addEventListener('mousemove', event => {
    const rect = heroEl.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * -12;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * -8;
    heroEl.style.setProperty('--hx', `${x.toFixed(1)}px`);
    heroEl.style.setProperty('--hy', `${y.toFixed(1)}px`);
  });
}

const sortSelect = document.getElementById('sortSelect');
if (sortSelect) sortSelect.addEventListener('change', () => { sortMode = sortSelect.value; render(); });

window.addEventListener('beforeunload', () => uploads.forEach(item => { if (item._objectUrl) URL.revokeObjectURL(item._objectUrl); }));
refreshUploads();
updateEpisodePreview();
