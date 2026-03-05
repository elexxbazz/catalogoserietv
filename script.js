// inizializzazione robusta di tvCatalog
const saved = JSON.parse(localStorage.getItem("tvCatalog")) || {};
const catalog = {
  inVisione:       saved.inVisione        || [],
  daVedere:        saved.daVedere         || [],
  viste:           saved.viste            || [],
  inAggiornamento: saved.inAggiornamento || []
};

function saveCatalog() {
  localStorage.setItem("tvCatalog", JSON.stringify(catalog));
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById(pageId).classList.add("active");
}

// restituisce id univoco sequenziale
function getNextId() {
  let max = 0;
  Object.values(catalog).forEach(arr => {
    arr.forEach(s => { if (s.id > max) max = s.id; });
  });
  return max + 1;
}

// formatta YYYY-MM-DD → DD/MM/YYYY
function formatDate(dStr) {
  const d = new Date(dStr);
  const pad = n => n < 10 ? "0"+n : n;
  return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}`;
}

/* ==========================
   IN VISIONE
========================== */
const inVisioneList    = document.getElementById("inVisioneList");
const addInVisioneForm = document.getElementById("addInVisioneForm");

function renderInVisione() {
  inVisioneList.innerHTML = "";
  catalog.inVisione.forEach((s,i) => {
    const pct  = Math.floor((s.ultimoEpisodio/s.totaleEpisodi)*100);
    const img  = s.poster ? `<img src="${s.poster}">` : "";
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <p class="item-id">ID: ${s.id}</p>
      ${img}
      <h3>${s.title}</h3>
      <p>Stagione: ${s.stagioneAttuale}/${s.totaleStagioni}</p>
      <p>Episodio: ${s.ultimoEpisodio}/${s.totaleEpisodi}</p>
      <p>Piattaforma: ${s.piattaforma}</p>
      <div class="progress-bar">
        <div class="progress" style="width:${pct}%"></div>
        <span class="percent-text">${pct}%</span>
      </div>
      <div class="action-buttons">
        <button onclick="editSerie(${i})">✏️ Modifica</button>
        <button onclick="removeInVisione(${i})">❌ Elimina</button>
        <button onclick="moveToViste(${i})">✅ Conclusa</button>
      </div>
    `;
    inVisioneList.appendChild(card);
  });
  renderMoodboard();
}

function renderMoodboard() {
  const mb = document.getElementById("moodboard");
  mb.innerHTML = "";
  catalog.inVisione.forEach(s => {
    const pct = Math.floor((s.ultimoEpisodio/s.totaleEpisodi)*100);
    const img = s.poster ? `<img src="${s.poster}">` : "";
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <p class="item-id">ID: ${s.id}</p>
      ${img}
      <h4>${s.title}</h4>
      <div class="progress-bar">
        <div class="progress" style="width:${pct}%"></div>
        <span class="percent-text">${pct}%</span>
      </div>
    `;
    mb.appendChild(card);
  });
}

addInVisioneForm.addEventListener("submit", e => {
  e.preventDefault();
  const t = document.getElementById("title").value.trim();
  const sa = +document.getElementById("stagione").value;
  const ts = +document.getElementById("totaleStagioni").value;
  const ue = +document.getElementById("episodio").value;
  const te = +document.getElementById("totaleEpisodi").value;
  const p  = document.getElementById("piattaforma").value.trim();
  const inp = document.getElementById("poster");
  let poster = null;

  function salva() {
    const ex = catalog.inVisione.find(x=>x.title.toLowerCase()===t.toLowerCase());
    if (ex) {
      Object.assign(ex, {
        stagioneAttuale: sa,
        totaleStagioni: ts,
        ultimoEpisodio: ue,
        totaleEpisodi: te,
        piattaforma: p
      });
      if (poster) ex.poster = poster;
    } else {
      catalog.inVisione.push({
        id: getNextId(), title: t, stagioneAttuale: sa,
        totaleStagioni: ts, ultimoEpisodio: ue,
        totaleEpisodi: te, piattaforma: p, poster
      });
    }
    saveCatalog(); renderInVisione(); addInVisioneForm.reset();
  }

  if (inp.files[0]) {
    const reader = new FileReader();
    reader.onload = ev => { poster = ev.target.result; salva(); };
    reader.readAsDataURL(inp.files[0]);
  } else salva();
});

function editSerie(i) {
  const s = catalog.inVisione[i];
  document.getElementById("title").value           = s.title;
  document.getElementById("stagione").value        = s.stagioneAttuale;
  document.getElementById("totaleStagioni").value  = s.totaleStagioni;
  document.getElementById("episodio").value        = s.ultimoEpisodio;
  document.getElementById("totaleEpisodi").value   = s.totaleEpisodi;
  document.getElementById("piattaforma").value     = s.piattaforma;
}

function removeInVisione(i) {
  catalog.inVisione.splice(i,1);
  saveCatalog(); renderInVisione();
}

function moveToViste(i) {
  const s = catalog.inVisione.splice(i,1)[0];
  catalog.viste.push({
    id: s.id,
    title: s.title,
    piattaforma: s.piattaforma,
    stagioni: s.totaleStagioni,
    liked: false
  });
  saveCatalog(); renderInVisione(); renderViste();
}

/* ==========================
   DA VEDERE
========================== */
const daList   = document.getElementById("daVedereList");
const daForm   = document.getElementById("addDaVedereForm");
const daSearch = document.getElementById("daVedereSearch");
const daSort   = document.getElementById("daVedereSort");

daSearch.addEventListener("input", renderDaVedere);
daSort.addEventListener("change", renderDaVedere);

function renderDaVedere() {
  daList.innerHTML = "";
  let arr = catalog.daVedere.map((s,i)=>({s,i}));
  const q = daSearch.value.trim().toLowerCase();
  if (q) arr = arr.filter(e => e.s.title.toLowerCase().includes(q));
  const [f,o] = daSort.value.split("-");
  arr.sort((a,b) => {
    let A = f==="data"? a.s.data
          :f==="id"? a.s.id
          :f==="title"? a.s.title.toLowerCase()
          :a.s.piattaforma.toLowerCase();
    let B = f==="data"? b.s.data
          :f==="id"? b.s.id
          :f==="title"? b.s.title.toLowerCase()
          :b.s.piattaforma.toLowerCase();
    if (A<B) return o==="asc"? -1:1;
    if (A>B) return o==="asc"? 1:-1;
    return 0;
  });

  arr.forEach(({s,i})=>{
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="info">
        <div class="item-id">ID: ${s.id}</div>
        <div class="serie-title">${s.title}</div>
        <div class="serie-details">${formatDate(s.data)} | ${s.piattaforma} | ${s.stagioni} stagioni</div>
      </div>
      <div class="action-buttons">
        <button onclick="editDaVedere(${i})">✏️</button>
        <button onclick="removeDaVedere(${i})">❌</button>
        <button onclick="moveToInVisione(${i})">➡️</button>
      </div>
    `;
    daList.appendChild(li);
  });
}

daForm.addEventListener("submit", e=>{
  e.preventDefault();
  const t = document.getElementById("daVedereTitle").value.trim();
  const p = document.getElementById("daVederePiattaforma").value.trim();
  const d = document.getElementById("daVedereData").value;
  const st= +document.getElementById("daVedereStagioni").value;
  const ex= catalog.daVedere.find(x=>x.title.toLowerCase()===t.toLowerCase());
  if (ex) Object.assign(ex, { piattaforma: p, data: d, stagioni: st });
  else catalog.daVedere.push({ id: getNextId(), title: t, piattaforma: p, data: d, stagioni: st });
  saveCatalog(); renderDaVedere(); daForm.reset();
});

function editDaVedere(i) {
  const s = catalog.daVedere[i];
  document.getElementById("daVedereTitle").value = s.title;
  document.getElementById("daVederePiattaforma").value = s.piattaforma;
  document.getElementById("daVedereData").value = s.data;
  document.getElementById("daVedereStagioni").value = s.stagioni;
}

function removeDaVedere(i) {
  catalog.daVedere.splice(i,1);
  saveCatalog(); renderDaVedere();
}

function moveToInVisione(i) {
  const s = catalog.daVedere.splice(i,1)[0];
  catalog.inVisione.push({
    id: s.id, title: s.title, stagioneAttuale: 1,
    totaleStagioni: s.stagioni, ultimoEpisodio: 0,
    totaleEpisodi: 0, piattaforma: s.piattaforma, posterior: null
  });
  saveCatalog(); renderDaVedere(); renderInVisione(); showPage("inVisione");
}

function pickRandomSerie() {
  if (!catalog.daVedere.length) return alert("Nessuna serie in ‘Da vedere’");
  const rnd = Math.floor(Math.random()*catalog.daVedere.length);
  alert(`Hai pescato: ${catalog.daVedere[rnd].title}`);
  moveToInVisione(rnd);
}

/* ==========================
   VISTE
========================== */
const vList   = document.getElementById("visteList");
const vForm   = document.getElementById("addVisteForm");
const vSearch = document.getElementById("visteSearch");

vSearch.addEventListener("input", renderViste);

function renderViste() {
  vList.innerHTML = "";
  let arr = catalog.viste.map((s,i)=>({s,i}));
  const q = vSearch.value.trim().toLowerCase();
  if(q) arr = arr.filter(e => e.s.title.toLowerCase().includes(q));
  arr.forEach(({s,i})=>{
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="info">
        <div class="item-id">ID: ${s.id}</div>
        <div class="serie-title">${s.title}</div>
        <div class="serie-details">${s.piattaforma} | ${s.stagioni} stagioni</div>
      </div>
      <div class="action-buttons">
        <button onclick="editViste(${i})">✏️</button>
        <button onclick="removeViste(${i})">❌</button>
        <button onclick="moveToAggiornamento(${i})">🔄 Aggiorna</button>
        <span class="star ${s.liked? 'filled':''}" onclick="toggleLikeViste(${i})">&#9733;</span>
      </div>
    `;
    vList.appendChild(li);
  });
}

vForm.addEventListener("submit", e=>{
  e.preventDefault();
  const t = document.getElementById("visteTitle").value.trim();
  const p = document.getElementById("vistePiattaforma").value.trim();
  const st= +document.getElementById("visteStagioni").value;
  const ex= catalog.viste.find(x=>x.title.toLowerCase()===t.toLowerCase());
  if (ex) Object.assign(ex, { piattaforma: p, stagioni: st });
  else catalog.viste.push({ id: getNextId(), title: t, piattaforma: p, stagioni: st, liked: false });
  saveCatalog(); renderViste(); vForm.reset();
});

function editViste(i) {
  const s = catalog.viste[i];
  document.getElementById("visteTitle").value = s.title;
  document.getElementById("vistePiattaforma").value = s.piattaforma;
  document.getElementById("visteStagioni").value = s.stagioni;
}

function removeViste(i) {
  catalog.viste.splice(i,1);
  saveCatalog(); renderViste();
}

function toggleLikeViste(i) {
  catalog.viste[i].liked = !catalog.viste[i].liked;
  saveCatalog(); renderViste();
}

function moveToAggiornamento(i) {
  const s = catalog.viste.splice(i,1)[0];
  catalog.inAggiornamento.push({
    id: s.id, title: s.title, piattaforma: s.piattaforma, stagioni: s.stagioni
  });
  saveCatalog(); renderViste(); renderAggiornamento();
}

/* ==========================
   IN AGGIORNAMENTO
========================== */
const aggList = document.getElementById("inAggiornamentoList");

function renderAggiornamento() {
  aggList.innerHTML = "";
  catalog.inAggiornamento.forEach((s,i)=>{
    const li = document.createElement("li");
    li.innerHTML = `
      <div class="info">
        <div class="item-id">ID: ${s.id}</div>
        <div class="serie-title">${s.title}</div>
        <div class="serie-details">${s.piattaforma} | ${s.stagioni} stagioni</div>
      </div>
      <div class="action-buttons">
        <button onclick="editAgg(${i})">✏️ Modifica</button>
        <button onclick="moveBackToVisione(${i})">➡️ In visione</button>
      </div>
    `;
    aggList.appendChild(li);
  });
}

function editAgg(i) {
  const s = catalog.inAggiornamento[i];
  showPage("inVisione");
  document.getElementById("title").value       = s.title;
  document.getElementById("piattaforma").value = s.piattaforma;
  document.getElementById("stagione").value    = 1;
  document.getElementById("totaleStagioni").value = s.stagioni;
  document.getElementById("episodio").value       = 0;
  document.getElementById("totaleEpisodi").value  = 0;
}

function moveBackToVisione(i) {
  const s = catalog.inAggiornamento.splice(i,1)[0];
  catalog.inVisione.push({
    id: s.id, title: s.title, stagioneAttuale: 1,
    totaleStagioni: s.stagioni, ultimoEpisodio: 0,
    totaleEpisodi: 0, piattaforma: s.piattaforma, poster: null
  });
  saveCatalog(); renderAggiornamento(); renderInVisione(); showPage("inVisione");
}

/* INIT */
renderInVisione();
renderDaVedere();
renderViste();
renderAggiornamento();

/* ==========================
   NOTE PERSONALI IN AGGIORNAMENTO
========================== */
const aggNote = document.getElementById("aggNote");
aggNote.value = localStorage.getItem("aggNote") || "";
aggNote.addEventListener("input", () => {
  localStorage.setItem("aggNote", aggNote.value);
});
