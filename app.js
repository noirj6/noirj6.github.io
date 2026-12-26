// The library starts empty. Only episodes added on this device are shown.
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

let view = 'discover';
let activeGenre = 'All';
let uploads = [];
let playerObjectUrl = null;
let toastTimer = null;
let lastFocusedElement = null;
let heroIndex = 0;
let heroSignature = null;

function episodeNumber(item) {
  const match = String(item?.episode || '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}
function formatEpisode(number) { return `Episode ${String(number).padStart(2, '0')}`; }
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

function makeCard(item) {
  const isSaved = getSaved().includes(item.id);
  const local = item.local === true;
  const artClass = local ? 'art-city' : (item.art || 'art-hero');
  const topLabel = local ? 'LOCAL' : item.type;
  const chapter = item.series ? `${item.series} · ${item.episode || 'Episode'}` : (item.episode || 'Your episode');
  const posStyle = item.backgroundPosition ? ` style="background-position:${safeText(item.backgroundPosition)}"` : '';
  const posterStyle = item.thumbnail ? ` style="--poster-bg:url('${safeText(item.thumbnail)}');background-position:center"` : posStyle;
  return `<article class="poster-card" data-item-id="${safeText(item.id)}">
    <div class="poster-wrap">
      <button class="poster-art ${artClass}"${posterStyle} type="button" data-play="${safeText(item.id)}" aria-label="${local ? 'Play local upload: ' : 'Open preview: '}${safeText(item.title)}">
        <span class="poster-wash"></span>
        <span class="poster-topline"><span class="poster-type ${local ? 'poster-local' : ''}">${safeText(topLabel)}</span></span>
        <span class="poster-bottom"><span class="poster-chapter">${safeText(chapter || item.episode || '')}</span><span class="poster-title">${safeText(item.title)}</span><span class="poster-subtitle">${safeText(item.genre || 'Story')}</span></span>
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
    const finish = (value = '', duration = 0) => { if (!done) { done = true; URL.revokeObjectURL(url); resolve({ thumbnail: value, duration: formatRuntime(duration) }); } };
    const timer = setTimeout(() => finish(''), 6000);
    video.muted = true; video.playsInline = true; video.preload = 'metadata';
    video.addEventListener('loadedmetadata', () => {
      const target = Number.isFinite(video.duration) && video.duration > 1 ? Math.min(2, video.duration * 0.15) : 0;
      video.currentTime = target;
    });
    video.addEventListener('seeked', () => {
      try {
        const canvas = document.createElement('canvas');
        const width = 640; const height = Math.max(120, Math.round(640 * (video.videoHeight || 360) / (video.videoWidth || 640)));
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').drawImage(video, 0, 0, width, height);
        clearTimeout(timer);
        finish(canvas.toDataURL('image/jpeg', 0.72), video.duration);
      } catch { clearTimeout(timer); finish(''); }
    });
    video.addEventListener('error', () => { clearTimeout(timer); finish(''); });
    video.src = url;
  });
}

function heroSlide(item, index) {
  const isNewest = index === 0;
  const kicker = isNewest ? 'Latest upload' : 'Latest uploads';
  const meta = [item.series ? `${item.series} · ${item.episode || 'Episode'}` : (item.episode || ''), item.type, item.genre, item.duration && item.duration !== 'Your video' ? item.duration : ''].filter(Boolean).join(' · ');
  const desc = String(item.description || '').trim() || 'Your newest story, ready to play.';
  return `<article class="hero-slide" data-hero-id="${safeText(item.id)}">
    <img class="hero-slide-media" src="${safeText(item.thumbnail || 'assets/hero-mountains.jpg')}" alt="">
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
        <span class="hero-slide-title">Your newest video lands here.</span>
        <p class="hero-slide-desc">Upload your first episode and it appears here automatically — newest first, ready to swipe through.</p>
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
  requestAnimationFrame(() => heroTrack.scrollTo({ left: heroIndex * heroTrack.clientWidth, behavior: 'auto' }));
}

function goToHeroSlide(index) {
  const count = uploads.length;
  if (!count || !heroTrack) return;
  heroIndex = Math.max(0, Math.min(index, count - 1));
  heroTrack.scrollTo({ left: heroIndex * heroTrack.clientWidth, behavior: 'smooth' });
  heroDots.querySelectorAll('.hero-dot').forEach((dot, i) => dot.classList.toggle('is-active', i === heroIndex));
}

if (heroTrack) {
  heroTrack.addEventListener('scroll', () => {
    const index = Math.round(heroTrack.scrollLeft / Math.max(1, heroTrack.clientWidth));
    if (index !== heroIndex) {
      heroIndex = index;
      heroDots.querySelectorAll('.hero-dot').forEach((dot, i) => dot.classList.toggle('is-active', i === index));
    }
  }, { passive: true });
}
if (heroPrev) heroPrev.addEventListener('click', () => goToHeroSlide(heroIndex - 1));
if (heroNext) heroNext.addEventListener('click', () => goToHeroSlide(heroIndex + 1));

function render() {
  refreshSectionHeading();
  renderHero();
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

function openStudio() {
  if (!playerModal.hidden) closePlayer();
  setModalOpen(studioModal, true);
}
function closeStudio() { setModalOpen(studioModal, false); }
function closePlayer() {
  videoPlayer.pause();
  videoPlayer.removeAttribute('src');
  videoPlayer.load();
  videoPlayer.hidden = true;
  playerPlaceholder.hidden = false;
  if (playerObjectUrl) URL.revokeObjectURL(playerObjectUrl);
  playerObjectUrl = null;
  document.getElementById('deleteUpload').hidden = true;
  setModalOpen(playerModal, false);
}

function openPlayer(id) {
  const item = allItems().find(entry => entry.id === id);
  if (!item) return;
  document.getElementById('playerTitle').textContent = item.title;
  document.getElementById('placeholderTitle').textContent = item.title;
  document.getElementById('playerDescription').textContent = item.description || `${item.episode || 'Your episode'} · ${item.genre || 'Story'}`;
  document.getElementById('playerMeta').textContent = item.local ? 'YOUR UPLOAD · LOCAL PREVIEW' : 'NOIR ORIGINAL · DESIGN PREVIEW';
  if (item.local && item.file instanceof Blob) {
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
    aiResult.innerHTML = `For “${safeText(text)}”, NOIR suggests <strong>${safeText(pick.title)}</strong> — ${safeText(pick.description)} <button class="button button--primary" type="button" data-play="${safeText(pick.id)}">Open preview</button>`;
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
  const submit = uploadForm.querySelector('[type="submit"]');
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

uploadForm.addEventListener('reset', () => { uploadLabel.textContent = 'Drop a video here or choose a file'; requestAnimationFrame(updateEpisodePreview); });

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
  const deleteButton = event.target.closest('[data-delete-upload]');
  if (deleteButton) {
    const id = deleteButton.dataset.deleteUpload;
    const item = uploads.find(entry => entry.id === id);
    if (!item) return;
    if (!window.confirm(`Delete "${item.title}" from this browser? This cannot be undone.`)) return;
    try {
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

refreshUploads();
updateEpisodePreview();
