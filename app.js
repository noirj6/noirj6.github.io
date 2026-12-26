const titles = [
  { id: 'kurohana', title: 'Shadows of Kurohana', subtitle: 'The Crimson Oath', type: 'Anime', genre: 'Fantasy', episode: 'Episode 01', duration: '24 min', rating: '9,2', art: 'art-artifact', glyph: '影', rune: 'KUROHANA', description: 'A shattered seal. A world beneath a crimson moon. And a blade that remembers everything.', progress: 16 },
  { id: 'mondmeer', title: 'The Moon Sea', subtitle: 'Where the Stars Sleep', type: 'Manhwa', genre: 'Adventure', episode: 'Chapter 08', duration: '18 min', rating: '8,9', art: 'art-river', glyph: '月', rune: 'TSUKI NO UMI', description: 'A cartographer finds a path on an island that appears only at low tide in starlight.' },
  { id: 'rote-fäden', title: 'Red Threads', subtitle: 'A Meeting in the Snow', type: 'Anime', genre: 'Romance', episode: 'Episode 04', duration: '22 min', rating: '8,7', art: 'art-rose', glyph: '赤', rune: 'NOIR ITO', description: 'Two strangers follow the same red threads through a city that changes every night.' },
  { id: 'neunte-tor', title: 'The Ninth Gate', subtitle: 'Beneath the Old City', type: 'Anime', genre: 'Action', episode: 'Episode 02', duration: '24 min', rating: '9,0', art: 'art-ember', glyph: '九', rune: 'GATE 09', description: 'Beneath the streets, a labyrinth awakens that only the boldest can leave again.' },
  { id: 'wolkenlaeufer', title: 'Cloudrunners', subtitle: 'The Floating Map', type: 'Manhwa', genre: 'Fantasy', episode: 'Chapter 12', duration: '16 min', rating: '8,8', art: 'art-violet', glyph: '雲', rune: 'SKYBOUND', description: 'A young courier discovers a map to cities drifting high above the clouds.' },
  { id: 'winterlicht', title: 'Winterlight', subtitle: 'The House at the Edge', type: 'Anime', genre: 'Drama', episode: 'Episode 06', duration: '23 min', rating: '8,6', art: 'art-frost', glyph: '雪', rune: 'FUYU', description: 'In a house at the edge of the forest, letters keep memories no one knows anymore.' },
  { id: 'goldene-stadt', title: 'The Golden City', subtitle: 'A Promise of Dust', type: 'Manhwa', genre: 'Adventure', episode: 'Chapter 03', duration: '17 min', rating: '9,1', art: 'art-gold', glyph: '金', rune: 'SUNWARD', description: 'A thief searches the sea of sand for a city that exists only in old stories.' },
  { id: 'sternenfall', title: 'Stardrop', subtitle: 'Signal from Nowhere', type: 'Anime', genre: 'Sci-Fi', episode: 'Episode 01', duration: '25 min', rating: '8,9', art: 'art-cosmos', glyph: '星', rune: 'ORBIT ZERO', description: 'A forgotten signal reaches the last research station at the edge of the solar system.' },
  { id: 'gruener-mond', title: 'The Green Moon', subtitle: 'Guardian of the Grove', type: 'Manhwa', genre: 'Fantasy', episode: 'Chapter 06', duration: '19 min', rating: '8,5', art: 'art-green', glyph: '森', rune: 'MIDORI', description: 'A new guardian must save the forest before the next full moon rises.' },
  { id: 'echo', title: 'Echo of the Deep', subtitle: 'The Voice in the Lake', type: 'Anime', genre: 'Mystery', episode: 'Episode 03', duration: '23 min', rating: '8,8', art: 'art-night', glyph: '深', rune: 'ECHO', description: 'Every night, a lake answers the questions no one dares to ask out loud.' },
  { id: 'kirschblut', title: 'Cherryblood', subtitle: 'Beyond the Garden Gate', type: 'Anime', genre: 'Action', episode: 'Episode 05', duration: '24 min', rating: '9,0', art: 'art-aura', glyph: '桜', rune: 'BLOOM', description: 'A swordswoman and a wandering healer face the same decision.' },
  { id: 'aschefalter', title: 'Ashen Wings', subtitle: 'Light in the Ruins', type: 'Manhwa', genre: 'Fantasy', episode: 'Chapter 09', duration: '18 min', rating: '8,7', art: 'art-ember', glyph: '蝶', rune: 'ASHEN WING', description: 'From the ruins of an old world, a butterfly carries a message for the future.' }
];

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

let view = 'discover';
let activeGenre = 'All';
let uploads = [];
let playerObjectUrl = null;
let toastTimer = null;
let lastFocusedElement = null;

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
  if (view === 'saved') {
    const saved = new Set(getSaved());
    list = list.filter(item => saved.has(item.id));
  }
  if (activeGenre !== 'All') list = list.filter(item => item.genre === activeGenre);
  const query = searchInput.value.trim().toLocaleLowerCase('en');
  if (query) list = list.filter(item => [item.title, item.subtitle, item.genre, item.type, item.description, item.episode].join(' ').toLocaleLowerCase('en').includes(query));
  return list;
}

function refreshSectionHeading() {
  const headings = {
    discover: ['FICTIONAL SAMPLE STORIES', 'Your next chapter'],
    anime: ['ANIME FOR YOUR NEXT BINGE', 'Discover anime'],
    manhwa: ['MANHWA IN MOTION', 'Manhwa stories'],
    saved: ['YOUR PERSONAL COLLECTION', 'My List']
  };
  const [eyebrow, title] = headings[view] || headings.discover;
  sectionEyebrow.textContent = eyebrow;
  sectionTitle.innerHTML = `${safeText(title)}<span class="red-period">.</span>`;
}

function makeCard(item) {
  const isSaved = getSaved().includes(item.id);
  const local = item.local === true;
  const artClass = local ? 'art-ember' : (item.art || 'art-violet');
  const topLabel = local ? 'LOCAL' : item.type;
  const chapter = local ? (item.episode || 'Your episode') : item.subtitle;
  const progress = item.progress ? `<div class="progress-rail" aria-label="${item.progress} % watched"><i style="width:${Number(item.progress)}%"></i></div>` : '';
  return `<article class="poster-card" data-item-id="${safeText(item.id)}">
    <div class="poster-wrap">
      <button class="poster-art ${artClass}" type="button" data-play="${safeText(item.id)}" aria-label="${local ? 'Play local upload: ' : 'Open preview: '}${safeText(item.title)}">
        <span class="poster-wash"></span>
        <span class="poster-topline"><span class="poster-type ${local ? 'poster-local' : ''}">${safeText(topLabel)}</span><span class="poster-rune" aria-hidden="true">${safeText(item.rune || 'NOIR')}</span></span>
        <span class="poster-ornament" aria-hidden="true"><span class="poster-glyph">${safeText(item.glyph || '映')}</span></span>
        <span class="poster-bottom"><span class="poster-chapter">${safeText(chapter || item.episode || '')}</span><span class="poster-title">${safeText(item.title)}</span><span class="poster-subtitle">${safeText(item.genre || 'Story')}</span></span>
      </button>
      <button class="favorite-button ${isSaved ? 'is-saved' : ''}" type="button" data-save="${safeText(item.id)}" aria-label="${isSaved ? 'Remove from My List' : 'Add to My List'}: ${safeText(item.title)}" aria-pressed="${isSaved}">${isSaved ? '♥' : '♡'}</button>
    </div>
    <div class="poster-info"><strong>${safeText(item.type || 'Anime')}</strong><span>${safeText(item.duration || item.episode || 'New story')}</span><span class="poster-rating">★ ${safeText(item.rating || '—')}</span></div>
    ${progress}
  </article>`;
}

function render() {
  refreshSectionHeading();
  const list = visibleItems();
  grid.innerHTML = list.map(makeCard).join('');
  const count = list.length;
  resultCount.textContent = `${count} ${count === 1 ? 'story' : 'stories'}`;
  emptyState.hidden = count !== 0;
  grid.hidden = count === 0;
  document.querySelectorAll('.nav-link').forEach(button => button.classList.toggle('is-active', button.dataset.view === view));
  const saved = getSaved();
  const heroSaved = saved.includes('kurohana');
  const heroButton = document.getElementById('heroSave');
  heroButton.setAttribute('aria-pressed', String(heroSaved));
  heroButton.innerHTML = `<span class="plus-icon" aria-hidden="true">${heroSaved ? '✓' : '+'}</span><span>${heroSaved ? 'On your list' : 'My List'}</span>`;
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
  const episode = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    type: String(form.get('type') || 'Anime'),
    genre: String(form.get('genre') || 'Fantasy'),
    episode: String(form.get('episode') || 'Your episode').trim(),
    description: String(form.get('description') || '').trim() || 'Your own story from your Creator Studio.',
    duration: 'Your video',
    rating: '—',
    createdAt: Date.now(),
    local: true,
    file
  };
  const submit = uploadForm.querySelector('[type="submit"]');
  submit.disabled = true;
  submit.innerHTML = 'Saving locally…';
  try {
    await saveUpload(episode);
    uploads.unshift(episode);
    uploadForm.reset();
    uploadLabel.textContent = 'Drop a video here or choose a file';
    closeStudio();
    view = 'discover';
    activeGenre = 'All';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'All'));
    render();
    showToast('Episode added to your local preview. Tap its card to play it.');
  } catch (error) {
    showToast(error?.name === 'QuotaExceededError' ? 'Local browser storage is full. Remove old files or use a smaller video.' : 'Saving failed: ' + error.message);
  } finally {
    submit.disabled = false;
    submit.innerHTML = '<span class="play-triangle" aria-hidden="true"></span> Add to local library';
  }
});

uploadForm.addEventListener('reset', () => { uploadLabel.textContent = 'Drop a video here or choose a file'; });

document.addEventListener('click', async event => {
  const openButton = event.target.closest('[data-open-studio]');
  if (openButton) return openStudio();
  const closeStudioButton = event.target.closest('[data-close-modal]');
  if (closeStudioButton) return closeStudio();
  const closePlayerButton = event.target.closest('[data-close-player]');
  if (closePlayerButton) return closePlayer();
  const playButton = event.target.closest('[data-play]');
  if (playButton) return openPlayer(playButton.dataset.play);
  const saveButton = event.target.closest('[data-save]');
  if (saveButton) return toggleSave(saveButton.dataset.save);
  const deleteButton = event.target.closest('[data-delete-upload]');
  if (deleteButton) {
    const id = deleteButton.dataset.deleteUpload;
    const item = uploads.find(entry => entry.id === id);
    if (!item) return;
    try {
      await deleteUploadFromDb(id);
      uploads = uploads.filter(entry => entry.id !== id);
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
    return;
  }
  if (event.target.closest('#heroSave')) return toggleSave('kurohana');
  if (event.target.closest('#clearFilters')) {
    searchInput.value = '';
    activeGenre = 'All';
    view = 'discover';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'All'));
    render();
  }
});

searchInput.addEventListener('input', render);
document.getElementById('scrollLeft').addEventListener('click', () => grid.scrollBy({ left: -640, behavior: 'smooth' }));
document.getElementById('scrollRight').addEventListener('click', () => grid.scrollBy({ left: 640, behavior: 'smooth' }));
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
