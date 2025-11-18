// ---------- Aide & stockage local ----------
// Clef utilisée dans localStorage pour persister la bibliothèque
const STORAGE_KEY = "songlib_v1";

// Petit sélecteur DOM : `$(selector)` retourne le premier élément correspondant
const $ = (s, el = document) => el.querySelector(s);

// Générateur d'ID unique : utilise crypto.randomUUID si disponible
const uid = () => (crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));

// Charger la bibliothèque depuis localStorage (retourne toujours un tableau)
function loadLib() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch (err) {
    return [];
  }
}

// Sauvegarder la bibliothèque dans localStorage
function saveLib(lib) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(lib));
}

// État en mémoire de la bibliothèque (chargée au démarrage)
let LIB = loadLib();

// ---------- Modèle / utilitaires ----------
// Normaliser une chaîne de tags séparés par des virgules en tableau propre
function normTags(v) {
  if (!v) return [];
  return String(v)
    .split(",")
    .map(t => t.trim())
    .filter(Boolean);
}

// Échapper du texte pour l'insérer en HTML (prévenir l'injection)
function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// ---------- CRUD ----------
// ---------- CRUD (création / lecture / mise à jour / suppression) ----------
function createSong({ title, originalKey, chordpro = "", tags = [] }) {
  const now = Date.now();
  const song = {
    id: uid(),
    title: title.trim(),
    originalKey: originalKey.trim(),
    chordpro,
    tags: normTags(tags),
    createdAt: now,
    updatedAt: now,
  };

  LIB.push(song);
  saveLib(LIB);
  return song;
}

function readSong(id) {
  return LIB.find(s => s.id === id) || null;
}

function updateSong(id, patch) {
  const i = LIB.findIndex(s => s.id === id);
  if (i === -1) return null;

  LIB[i] = {
    ...LIB[i],
    ...patch,
    tags: patch.tags ? normTags(patch.tags) : LIB[i].tags,
    updatedAt: Date.now(),
  };

  saveLib(LIB);
  return LIB[i];
}

function deleteSong(id) {
  LIB = LIB.filter(s => s.id !== id);
  saveLib(LIB);
}

// ---------- UI ----------
// ---------- Références DOM ----------
const elForm   = $("#songForm");
const elId     = $("#songId");
const elTitle  = $("#title");
const elKey    = $("#originalKey");
const elTags   = $("#tags");
const elText   = $("#chordpro");
const elSubmit = $("#submitBtn");
const elReset  = $("#resetBtn");
const elSeed   = $("#seedBtn");
const elClear  = $("#clearBtn");
const elList   = $("#library");
const elEmpty  = $("#emptyState");

function renderList() {
  elList.innerHTML = "";
  if (!LIB.length) {
    elEmpty.hidden = false;
    return;
  }
  elEmpty.hidden = true;

  const sorted = [...LIB].sort((a, b) => b.updatedAt - a.updatedAt);

  for (const s of sorted) {
    const li = document.createElement("li");
    li.className = "item";
    const date = new Date(s.updatedAt).toLocaleString();

    // Bloc de contenu du chant (si texte ChordPro présent)
    const contentBlock = s.chordpro && s.chordpro.trim()
      ? (`<details>
           <summary>Voir le contenu</summary>
           <pre class="lyrics">${esc(s.chordpro)}</pre>
         </details>`)
      : `<p class="meta">Aucun contenu saisi.</p>`;

    li.innerHTML = `
      <div><strong>${esc(s.title)}</strong></div>
      <div class="meta">
        Orig: <b>${esc(s.originalKey)}</b>
        ${s.tags?.length ? ` · Tags: ${s.tags.map(esc).join(", ")}` : ""}
        · Modifié: ${date}
      </div>
      <div class="actions">
        <button data-act="edit" data-id="${s.id}">✏️ Éditer</button>
        <button data-act="del" data-id="${s.id}" class="danger">🗑️ Supprimer</button>
      </div>
      ${contentBlock}
    `;

    elList.appendChild(li);
  }
}


function resetForm(){
  elForm.reset();
  elId.value = "";
  elSubmit.textContent = "Enregistrer";
  $("#formTitle").textContent = "Ajouter / Éditer un chant";
  elTitle.focus();
}

function fillForm(song){
  elId.value = song.id;
  elTitle.value = song.title;
  elKey.value = song.originalKey;
  elText.value = song.chordpro || "";
  elTags.value = (song.tags || []).join(", ");
  elSubmit.textContent = "Mettre à jour";
  $("#formTitle").textContent = "Éditer un chant";
  elTitle.focus();
}

// ---------- Events ----------
elForm.addEventListener("submit", (e)=>{
  e.preventDefault();
  const payload = {
    title: elTitle.value,
    originalKey: elKey.value,
    chordpro: elText.value,
    tags: elTags.value,
  };

  if (!payload.title.trim() || !payload.originalKey.trim()) {
    alert("Titre et tonalité d’origine requis.");
    return;
  }

  const id = elId.value;
  if (id) {
    updateSong(id, {
      title: payload.title.trim(),
      originalKey: payload.originalKey.trim(),
      chordpro: payload.chordpro,
      tags: payload.tags,
    });
  } else {
    createSong(payload);
  }

  renderList();
  resetForm();
});

elReset.addEventListener("click", resetForm);

elList.addEventListener("click", (e)=>{
  const btn = e.target.closest("button");
  if (!btn) return;

  const { id, act } = btn.dataset;

  if (act === "edit") {
    const s = readSong(id);
    if (s) fillForm(s);
  }

  if (act === "del") {
    const s = readSong(id);
    if (!s) return;
    if (confirm(`Supprimer « ${s.title} » ?`)) {
      deleteSong(id);
      renderList();
      if (elId.value === id) resetForm();
    }
  }
});

elSeed.addEventListener("click", ()=>{
  const samples = [
    { title:"Chant 1", originalKey:"C",  chordpro:"{title: Chant 1}\n{key:C}\n[C]Exemple...", tags:"demo" },
    { title:"Chant 2", originalKey:"G",  chordpro:"{title: Chant 2}\n{key:G}\n[G]Texte..." },
    { title:"Chant 3", originalKey:"F",  chordpro:"{title: Chant 3}\n{key:F}\n[F]..." },
  ];
  for(const s of samples) createSong(s);
  renderList();
});

elClear.addEventListener("click", ()=>{
  if(!LIB.length) return;
  if(confirm("Tout effacer ?")){ LIB = []; saveLib(LIB); renderList(); resetForm(); }
});

// Init
renderList();
// UX: Enter sur le titre pour créer vite quand on n’édite pas
elTitle.addEventListener("keydown", e => {
  if (e.key === "Enter" && !elId.value) elForm.requestSubmit();
});
