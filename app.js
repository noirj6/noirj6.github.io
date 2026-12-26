const titles = [
  { id: 'kurohana', title: 'Schatten aus Kurohana', subtitle: 'Der rote Schwur', type: 'Anime', genre: 'Fantasy', episode: 'Folge 01', duration: '24 Min.', rating: '9,2', art: 'art-artifact', glyph: '影', rune: 'KUROHANA', description: 'Ein zerbrochenes Siegel. Eine Welt im roten Mondlicht. Und eine Klinge, die sich an alles erinnert.', progress: 16 },
  { id: 'mondmeer', title: 'Das Mondmeer', subtitle: 'Wo die Sterne schlafen', type: 'Manhwa', genre: 'Abenteuer', episode: 'Kapitel 08', duration: '18 Min.', rating: '8,9', art: 'art-river', glyph: '月', rune: 'TSUKI NO UMI', description: 'Eine Kartografin findet auf einer Insel einen Weg, der nur bei Ebbe im Sternenlicht sichtbar wird.' },
  { id: 'rote-fäden', title: 'Rote Fäden', subtitle: 'Eine Begegnung im Schnee', type: 'Anime', genre: 'Romantik', episode: 'Folge 04', duration: '22 Min.', rating: '8,7', art: 'art-rose', glyph: '赤', rune: 'NOIR ITO', description: 'Zwei Fremde folgen denselben roten Fäden durch eine Stadt, die sich jede Nacht verändert.' },
  { id: 'neunte-tor', title: 'Das neunte Tor', subtitle: 'Unter der alten Stadt', type: 'Anime', genre: 'Action', episode: 'Folge 02', duration: '24 Min.', rating: '9,0', art: 'art-ember', glyph: '九', rune: 'GATE 09', description: 'Unter den Straßen erwacht ein Labyrinth, das nur die Mutigsten wieder gehen lässt.' },
  { id: 'wolkenlaeufer', title: 'Wolkenläufer', subtitle: 'Die schwebende Karte', type: 'Manhwa', genre: 'Fantasy', episode: 'Kapitel 12', duration: '16 Min.', rating: '8,8', art: 'art-violet', glyph: '雲', rune: 'SKYBOUND', description: 'Ein junger Bote entdeckt eine Karte zu Städten, die hoch über den Wolken treiben.' },
  { id: 'winterlicht', title: 'Winterlicht', subtitle: 'Das Haus am Ende', type: 'Anime', genre: 'Drama', episode: 'Folge 06', duration: '23 Min.', rating: '8,6', art: 'art-frost', glyph: '雪', rune: 'FUYU', description: 'In einem Haus am Rand des Waldes bewahren Briefe Erinnerungen, die niemand mehr kennt.' },
  { id: 'goldene-stadt', title: 'Die goldene Stadt', subtitle: 'Ein Versprechen aus Staub', type: 'Manhwa', genre: 'Abenteuer', episode: 'Kapitel 03', duration: '17 Min.', rating: '9,1', art: 'art-gold', glyph: '金', rune: 'SUNWARD', description: 'Eine Diebin sucht im Sandmeer nach einer Stadt, die nur in alten Geschichten existiert.' },
  { id: 'sternenfall', title: 'Sternenfall', subtitle: 'Signal aus dem Nichts', type: 'Anime', genre: 'Science-Fiction', episode: 'Folge 01', duration: '25 Min.', rating: '8,9', art: 'art-cosmos', glyph: '星', rune: 'ORBIT ZERO', description: 'Ein vergessenes Signal erreicht die letzte Forschungsstation am Rand des Sonnensystems.' },
  { id: 'gruener-mond', title: 'Der grüne Mond', subtitle: 'Wächter des Hains', type: 'Manhwa', genre: 'Fantasy', episode: 'Kapitel 06', duration: '19 Min.', rating: '8,5', art: 'art-green', glyph: '森', rune: 'MIDORI', description: 'Ein neuer Hüter muss den Wald retten, bevor der nächste Vollmond aufgeht.' },
  { id: 'echo', title: 'Echo der Tiefe', subtitle: 'Die Stimme im See', type: 'Anime', genre: 'Mystery', episode: 'Folge 03', duration: '23 Min.', rating: '8,8', art: 'art-night', glyph: '深', rune: 'ECHO', description: 'Jede Nacht antwortet ein See auf die Fragen, die niemand laut stellen möchte.' },
  { id: 'kirschblut', title: 'Kirschblut', subtitle: 'Jenseits des Gartentors', type: 'Anime', genre: 'Action', episode: 'Folge 05', duration: '24 Min.', rating: '9,0', art: 'art-aura', glyph: '桜', rune: 'BLOOM', description: 'Eine Schwertkämpferin und ein wandernder Heiler stehen vor derselben Entscheidung.' },
  { id: 'aschefalter', title: 'Aschefalter', subtitle: 'Licht in der Ruine', type: 'Manhwa', genre: 'Fantasy', episode: 'Kapitel 09', duration: '18 Min.', rating: '8,7', art: 'art-ember', glyph: '蝶', rune: 'ASHEN WING', description: 'Aus den Ruinen einer alten Welt fliegt ein Falter mit einer Nachricht für die Zukunft.' }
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
let activeGenre = 'Alle';
let uploads = [];
let playerObjectUrl = null;
let toastTimer = null;
let lastFocusedElement = null;

function safeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function getSaved() {
  try { return JSON.parse(localStorage.getItem('akai-saved') || '[]'); }
  catch { return []; }
}
function setSaved(items) {
  try { localStorage.setItem('akai-saved', JSON.stringify(items)); }
  catch { showToast('Deine Liste konnte nicht auf diesem Gerät gespeichert werden.'); }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Dieser Browser unterstützt keinen lokalen Videospeicher.'));
    const request = indexedDB.open('noir-stream-preview', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('episodes')) db.createObjectStore('episodes', { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Der lokale Videospeicher konnte nicht geöffnet werden.'));
  });
}

async function getUploads() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('episodes', 'readonly');
    const req = tx.objectStore('episodes').getAll();
    req.onsuccess = () => resolve((req.result || []).sort((a, b) => b.createdAt - a.createdAt));
    req.onerror = () => reject(req.error || new Error('Uploads konnten nicht gelesen werden.'));
    tx.oncomplete = () => db.close();
  });
}

async function saveUpload(episode) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('episodes', 'readwrite');
    tx.objectStore('episodes').put(episode);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const error = tx.error; db.close(); reject(error || new Error('Der Browser-Speicher konnte die Datei nicht sichern.')); };
    tx.onabort = () => { const error = tx.error; db.close(); reject(error || new Error('Speichern abgebrochen.')); };
  });
}

async function deleteUploadFromDb(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('episodes', 'readwrite');
    tx.objectStore('episodes').delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const error = tx.error; db.close(); reject(error || new Error('Der Upload konnte nicht entfernt werden.')); };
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
  if (activeGenre !== 'Alle') list = list.filter(item => item.genre === activeGenre);
  const query = searchInput.value.trim().toLocaleLowerCase('de');
  if (query) list = list.filter(item => [item.title, item.subtitle, item.genre, item.type, item.description, item.episode].join(' ').toLocaleLowerCase('de').includes(query));
  return list;
}

function refreshSectionHeading() {
  const headings = {
    discover: ['FIKTIVE BEISPIELGESCHICHTEN', 'Dein nächstes Kapitel'],
    anime: ['ANIME FÜR DEINEN NÄCHSTEN BINGE', 'Anime entdecken'],
    manhwa: ['MANHWA IN BEWEGUNG', 'Manhwa Stories'],
    saved: ['DEINE PERSÖNLICHE SAMMLUNG', 'Meine Liste']
  };
  const [eyebrow, title] = headings[view] || headings.discover;
  sectionEyebrow.textContent = eyebrow;
  sectionTitle.innerHTML = `${safeText(title)}<span class="red-period">.</span>`;
}

function makeCard(item) {
  const isSaved = getSaved().includes(item.id);
  const local = item.local === true;
  const artClass = local ? 'art-ember' : (item.art || 'art-violet');
  const topLabel = local ? 'LOKAL' : item.type;
  const chapter = local ? (item.episode || 'Eigene Episode') : item.subtitle;
  const progress = item.progress ? `<div class="progress-rail" aria-label="${item.progress} Prozent angesehen"><i style="width:${Number(item.progress)}%"></i></div>` : '';
  return `<article class="poster-card" data-item-id="${safeText(item.id)}">
    <div class="poster-wrap">
      <button class="poster-art ${artClass}" type="button" data-play="${safeText(item.id)}" aria-label="${local ? 'Lokalen Upload abspielen: ' : 'Vorschau öffnen: '}${safeText(item.title)}">
        <span class="poster-wash"></span>
        <span class="poster-topline"><span class="poster-type ${local ? 'poster-local' : ''}">${safeText(topLabel)}</span><span class="poster-rune" aria-hidden="true">${safeText(item.rune || 'NOIR')}</span></span>
        <span class="poster-ornament" aria-hidden="true"><span class="poster-glyph">${safeText(item.glyph || '映')}</span></span>
        <span class="poster-bottom"><span class="poster-chapter">${safeText(chapter || item.episode || '')}</span><span class="poster-title">${safeText(item.title)}</span><span class="poster-subtitle">${safeText(item.genre || 'Story')}</span></span>
      </button>
      <button class="favorite-button ${isSaved ? 'is-saved' : ''}" type="button" data-save="${safeText(item.id)}" aria-label="${isSaved ? 'Aus Meine Liste entfernen' : 'Zu Meine Liste hinzufügen'}: ${safeText(item.title)}" aria-pressed="${isSaved}">${isSaved ? '♥' : '♡'}</button>
    </div>
    <div class="poster-info"><strong>${safeText(item.type || 'Anime')}</strong><span>${safeText(item.duration || item.episode || 'Neue Story')}</span><span class="poster-rating">★ ${safeText(item.rating || '—')}</span></div>
    ${progress}
  </article>`;
}

function render() {
  refreshSectionHeading();
  const list = visibleItems();
  grid.innerHTML = list.map(makeCard).join('');
  const count = list.length;
  resultCount.textContent = `${count} ${count === 1 ? 'Geschichte' : 'Geschichten'}`;
  emptyState.hidden = count !== 0;
  grid.hidden = count === 0;
  document.querySelectorAll('.nav-link').forEach(button => button.classList.toggle('is-active', button.dataset.view === view));
  const saved = getSaved();
  const heroSaved = saved.includes('kurohana');
  const heroButton = document.getElementById('heroSave');
  heroButton.setAttribute('aria-pressed', String(heroSaved));
  heroButton.innerHTML = `<span class="plus-icon" aria-hidden="true">${heroSaved ? '✓' : '+'}</span><span>${heroSaved ? 'Auf deiner Liste' : 'Meine Liste'}</span>`;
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
  document.getElementById('playerDescription').textContent = item.description || `${item.episode || 'Eigene Episode'} · ${item.genre || 'Story'}`;
  document.getElementById('playerMeta').textContent = item.local ? 'DEIN UPLOAD · LOKALE VORSCHAU' : 'NOIR ORIGINAL · DESIGN-VORSCHAU';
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
  showToast(index >= 0 ? `„${item?.title || 'Titel'}“ aus Meine Liste entfernt.` : `„${item?.title || 'Titel'}“ zu Meine Liste hinzugefügt.`);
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
    if (!sessionStorage.getItem('akai-storage-notice')) {
      showToast('Lokaler Videospeicher nicht verfügbar: ' + error.message);
      sessionStorage.setItem('akai-storage-notice', '1');
    }
  }
  render();
}

function selectedFile() { return videoFileInput.files && videoFileInput.files[0]; }
videoFileInput.addEventListener('change', () => {
  const file = selectedFile();
  uploadLabel.textContent = file ? `Ausgewählt: ${file.name}` : 'Video hier ablegen oder Datei auswählen';
});

['dragenter', 'dragover'].forEach(name => dropZone.addEventListener(name, event => { event.preventDefault(); dropZone.classList.add('is-dragging'); }));
['dragleave', 'drop'].forEach(name => dropZone.addEventListener(name, event => { event.preventDefault(); dropZone.classList.remove('is-dragging'); }));
dropZone.addEventListener('drop', event => {
  const file = [...(event.dataTransfer?.files || [])].find(entry => entry.type.startsWith('video/'));
  if (!file) return showToast('Bitte wähle eine Videodatei aus.');
  try {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    videoFileInput.files = transfer.files;
    uploadLabel.textContent = `Ausgewählt: ${file.name}`;
  } catch {
    showToast('Nutze bitte „Datei auswählen“, um dieses Video hinzuzufügen.');
  }
});

uploadForm.addEventListener('submit', async event => {
  event.preventDefault();
  const file = selectedFile();
  if (!file || !file.type.startsWith('video/')) return showToast('Bitte wähle eine gültige Videodatei aus.');
  const form = new FormData(uploadForm);
  const title = String(form.get('title') || '').trim();
  if (!title) return showToast('Gib deiner Episode einen Titel.');
  const episode = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    type: String(form.get('type') || 'Anime'),
    genre: String(form.get('genre') || 'Fantasy'),
    episode: String(form.get('episode') || 'Eigene Episode').trim(),
    description: String(form.get('description') || '').trim() || 'Eigene Geschichte aus deinem Creator Studio.',
    duration: 'Dein Video',
    rating: '—',
    createdAt: Date.now(),
    local: true,
    file
  };
  const submit = uploadForm.querySelector('[type="submit"]');
  submit.disabled = true;
  submit.innerHTML = 'Wird lokal gespeichert …';
  try {
    await saveUpload(episode);
    uploads.unshift(episode);
    uploadForm.reset();
    uploadLabel.textContent = 'Video hier ablegen oder Datei auswählen';
    closeStudio();
    view = 'discover';
    activeGenre = 'Alle';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'Alle'));
    render();
    showToast('Episode ist in deiner lokalen Vorschau. Wähle die Karte zum Abspielen.');
  } catch (error) {
    showToast(error?.name === 'QuotaExceededError' ? 'Der lokale Browser-Speicher ist voll. Entferne alte Dateien oder nutze ein kleineres Video.' : 'Speichern fehlgeschlagen: ' + error.message);
  } finally {
    submit.disabled = false;
    submit.innerHTML = '<span class="play-triangle" aria-hidden="true"></span> Zur lokalen Bibliothek hinzufügen';
  }
});

uploadForm.addEventListener('reset', () => { uploadLabel.textContent = 'Video hier ablegen oder Datei auswählen'; });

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
      showToast(`„${item.title}“ wurde aus diesem Browser entfernt.`);
    } catch (error) { showToast('Löschen fehlgeschlagen: ' + error.message); }
    return;
  }
  const filterButton = event.target.closest('[data-genre]');
  if (filterButton) return setGenre(filterButton.dataset.genre);
  const navButton = event.target.closest('[data-view]');
  if (navButton) {
    view = navButton.dataset.view;
    activeGenre = 'Alle';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'Alle'));
    render();
    return;
  }
  if (event.target.closest('#heroSave')) return toggleSave('kurohana');
  if (event.target.closest('#clearFilters')) {
    searchInput.value = '';
    activeGenre = 'Alle';
    view = 'discover';
    document.querySelectorAll('.filter-chip').forEach(chip => chip.classList.toggle('is-active', chip.dataset.genre === 'Alle'));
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
