const API = '/api/carros';
let todosCarros = [];
let modoEdicao = null;

// paletas por card
const PALETAS = [
  { bg: '#0d1117', acc: '#e63946' },
  { bg: '#0f1320', acc: '#f4a261' },
  { bg: '#110d17', acc: '#a8dadc' },
  { bg: '#0d1711', acc: '#2a9d8f' },
  { bg: '#17110d', acc: '#e9c46a' },
];

function paleta(id) { return PALETAS[(id - 1) % PALETAS.length]; }

function svgCarro(p) {
  return `<svg viewBox="0 0 200 80" xmlns="http://www.w3.org/2000/svg">
    <rect width="200" height="80" fill="${p.bg}"/>
    <ellipse cx="100" cy="54" rx="68" ry="7" fill="${p.acc}22"/>
    <rect x="28" y="38" width="144" height="22" rx="5" fill="${p.acc}cc"/>
    <path d="M50 38 Q65 16 90 14 L110 14 Q135 16 150 38 Z" fill="${p.acc}"/>
    <rect x="28" y="52" width="14" height="6" rx="3" fill="#ffffff33"/>
    <rect x="158" y="52" width="14" height="6" rx="3" fill="#ffffff33"/>
    <circle cx="55"  cy="63" r="10" fill="#111" stroke="${p.acc}" stroke-width="2.5"/>
    <circle cx="55"  cy="63" r="4"  fill="#222"/>
    <circle cx="145" cy="63" r="10" fill="#111" stroke="${p.acc}" stroke-width="2.5"/>
    <circle cx="145" cy="63" r="4"  fill="#222"/>
    <rect x="90"  y="17" width="20" height="14" rx="2" fill="#aaddff44"/>
    <rect x="62"  y="20" width="24" height="14" rx="2" fill="#aaddff33"/>
    <rect x="114" y="20" width="24" height="14" rx="2" fill="#aaddff33"/>
    <rect x="28"  y="55" width="12" height="4"  rx="2" fill="${p.acc}88"/>
    <rect x="160" y="55" width="12" height="4"  rx="2" fill="#ff000088"/>
  </svg>`;
}

// grid
function renderGrid(lista) {
  const el = document.getElementById('cat-content');
  document.getElementById('cat-count').textContent = lista.length + ' carros';

  if (!lista.length) {
    el.innerHTML = '<p class="cat-empty">Nenhum carro encontrado.</p>';
    return;
  }

  el.innerHTML = `<div class="cat-grid">${lista.map(cardHTML).join('')}</div>`;
}

function cardHTML(c) {
  const p = paleta(c.id);
  const thumb = c.imagem
    ? `<img class="car-img" src="${c.imagem}" alt="${c.marca} ${c.modelo}" onclick="verImagem(${c.id})" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
    + `<div class="car-svg-wrap" style="display:none">${svgCarro(p)}</div>`
    : `<div class="car-svg-wrap">${svgCarro(p)}</div>`;

  return `
  <div class="car-card" id="card-${c.id}">
    <div class="car-thumb">
      ${thumb}
      <div class="car-badge-id">#${c.id}</div>
      <button class="car-foto-btn" onclick="escolherFoto(event, ${c.id})">📷 Trocar foto</button>
      <input type="file" accept="image/*" class="file-troca" id="troca-${c.id}" onchange="enviarFoto(this, ${c.id})">
    </div>
    <div class="car-body">
      <div class="car-marca">${c.marca}</div>
      <div class="car-modelo">${c.modelo}</div>
      <div class="car-stats">
        <div class="stat-item">
          <div class="stat-label">Ano</div>
          <div class="stat-value">${c.ano}</div>
        </div>
        <div class="stat-item">
          <div class="stat-label">Potência</div>
          <div class="stat-value">${c.potencia_cv}<span class="stat-unit">cv</span></div>
        </div>
      </div>
      <div class="car-acoes">
        <button class="btn-editar"  onclick="abrirEdicao(${c.id})">✏️ Editar</button>
        <button class="btn-deletar" onclick="deletar(${c.id})">🗑️ Deletar</button>
      </div>
    </div>
  </div>`;
}

// carregar api
async function carregar() {
  document.getElementById('cat-content').innerHTML = '<p class="cat-loading">Carregando...</p>';
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    todosCarros = await res.json();
    filtrar();
  } catch (e) {
    document.getElementById('cat-content').innerHTML =
      `<p class="cat-error">❌ Não foi possível conectar à API.<br><small>Confirme que o Flask está rodando em http://localhost:5000</small></p>`;
  }
}

// filtro
function filtrar() {
  const q    = document.getElementById('search-input').value.toLowerCase();
  const sort = document.getElementById('sort-sel').value;

  let lista = todosCarros.filter(c =>
    c.marca.toLowerCase().includes(q) || c.modelo.toLowerCase().includes(q)
  );

  const ord = {
    ano_desc: (a,b) => b.ano - a.ano,
    ano_asc:  (a,b) => a.ano - b.ano,
    cv_desc:  (a,b) => b.potencia_cv - a.potencia_cv,
    cv_asc:   (a,b) => a.potencia_cv - b.potencia_cv,
    marca:    (a,b) => a.marca.localeCompare(b.marca),
    id:       (a,b) => a.id - b.id,
  };
  lista.sort(ord[sort] || ord.id);
  renderGrid(lista);
}

// formulario
function abrirModal(carro = null) {
  modoEdicao = null;
  document.getElementById('modal-titulo').textContent = 'Novo carro';
  document.getElementById('btn-confirm-txt').textContent = 'Adicionar';
  ['f-marca','f-modelo','f-ano','f-cv'].forEach(id => document.getElementById(id).value = '');
  resetPreview();

  if (carro) {
    modoEdicao = carro.id;
    document.getElementById('modal-titulo').textContent = `Editar: ${carro.marca} ${carro.modelo}`;
    document.getElementById('btn-confirm-txt').textContent = 'Salvar';
    document.getElementById('f-marca').value  = carro.marca;
    document.getElementById('f-modelo').value = carro.modelo;
    document.getElementById('f-ano').value    = carro.ano;
    document.getElementById('f-cv').value     = carro.potencia_cv;
  }

  document.getElementById('modal-bg').classList.add('open');
}

function abrirEdicao(id) {
  const c = todosCarros.find(c => c.id === id);
  if (c) abrirModal(c);
}

function fecharModal() {
  document.getElementById('modal-bg').classList.remove('open');
  resetPreview();
}

function resetPreview() {
  document.getElementById('upload-placeholder').style.display = 'flex';
  const prev = document.getElementById('img-preview');
  prev.style.display = 'none'; prev.src = '';
  document.getElementById('f-imagem').value = '';
}

function previewImagem(input) {
  if (!input.files[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('upload-placeholder').style.display = 'none';
    const prev = document.getElementById('img-preview');
    prev.src = e.target.result; prev.style.display = 'block';
  };
  reader.readAsDataURL(input.files[0]);
}

// criar/editar
async function salvarCarro() {
  const marca  = document.getElementById('f-marca').value.trim();
  const modelo = document.getElementById('f-modelo').value.trim();
  const ano    = document.getElementById('f-ano').value;
  const cv     = document.getElementById('f-cv').value;
  const img    = document.getElementById('f-imagem').files[0];

  if (!marca || !modelo || !ano || !cv) { toast('Preencha todos os campos.', true); return; }

  try {
    let res;

    if (modoEdicao) {
      res = await fetch(`${API}/${modoEdicao}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ marca, modelo, ano: Number(ano), potencia_cv: Number(cv) })
      });
    } else {
      const fd = new FormData();
      fd.append('marca', marca); fd.append('modelo', modelo);
      fd.append('ano', ano); fd.append('potencia_cv', cv);
      if (img) fd.append('imagem', img);
      res = await fetch(API, { method: 'POST', body: fd });
    }

    const data = await res.json();
    if (!res.ok) { toast(data.erro || 'Erro ao salvar.', true); return; }

    if (modoEdicao && img) {
      const fd2 = new FormData();
      fd2.append('imagem', img);
      await fetch(`${API}/${modoEdicao}/imagem`, { method: 'POST', body: fd2 });
    }

    toast(modoEdicao ? 'Carro atualizado!' : `${marca} ${modelo} adicionado!`);
    fecharModal();
    await carregar();
  } catch { toast('Erro ao conectar à API.', true); }
}

// deletar
async function deletar(id) {
  const c = todosCarros.find(c => c.id === id);
  if (!confirm(`Deletar ${c?.marca} ${c?.modelo}?`)) return;
  try {
    const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) { toast(data.erro || 'Erro ao deletar.', true); return; }
    toast('Carro deletado.');
    await carregar();
  } catch { toast('Erro ao conectar à API.', true); }
}

// trocar foto
function escolherFoto(e, id) {
  e.stopPropagation();
  document.getElementById(`troca-${id}`).click();
}

async function enviarFoto(input, id) {
  if (!input.files[0]) return;
  const fd = new FormData();
  fd.append('imagem', input.files[0]);
  try {
    const res = await fetch(`${API}/${id}/imagem`, { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) { toast(data.erro || 'Erro ao enviar foto.', true); return; }
    toast('Foto atualizada!');
    // Atualiza só o card na lista sem recarregar tudo
    const idx = todosCarros.findIndex(c => c.id === id);
    if (idx !== -1) todosCarros[idx].imagem = data.imagem;
    filtrar();
  } catch { toast('Erro ao conectar à API.', true); }
}

// vizualizar imagem
function verImagem(id) {
  const c = todosCarros.find(c => c.id === id);
  if (!c?.imagem) return;
  document.getElementById('modal-img-full').src = c.imagem;
  document.getElementById('modal-img-info').textContent = `${c.marca} ${c.modelo} — ${c.ano} — ${c.potencia_cv} cv`;
  document.getElementById('modal-img-bg').classList.add('open');
}

function fecharImagem() {
  document.getElementById('modal-img-bg').classList.remove('open');
}

// toast
function toast(msg, erro = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast' + (erro ? ' erro' : '') + ' show';
  setTimeout(() => el.classList.remove('show'), 3200);
}

//init
carregar();
EOF