const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Texto grande
$('#size').addEventListener('click', e => {
  e.currentTarget.setAttribute('aria-pressed', document.documentElement.classList.toggle('big'));
});

// Aparecer al scrollear
const seen = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
}), { threshold: .12 });
$$('.reveal').forEach(el => seen.observe(el));

// Barra de progreso y fondo que se mueve
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.documentElement.style.setProperty('--p', max ? scrollY / max : 0);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Pestañas de cada proyecto
$$('.stage .tabs button').forEach(btn => btn.addEventListener('click', () => {
  const stage = btn.closest('.stage');
  stage.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', b === btn));
  stage.querySelectorAll('.view').forEach(v => v.hidden = v.id !== btn.dataset.view);
}));

// ───── Cara de Pixie ─────
const { renderFace, WIDTH, HEIGHT } = window.PixieFace;
const look = { x: 0, y: 0 };

function makeFace(canvas) {
  const ctx = canvas.getContext('2d');
  let mood = {}, until = 0;
  const draw = () => {
    const now = performance.now();
    const blink = !calm && now % 4200 < 150;
    const bits = renderFace({
      lookX: look.x, lookY: look.y,
      ...(blink ? { openL: 0, openR: 0 } : {}),
      ...(now < until ? mood : {})
    });
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = '#9fd3ff';
    bits.forEach((on, i) => on && ctx.fillRect(i % WIDTH, Math.floor(i / WIDTH), 1, 1));
  };
  draw();
  setInterval(draw, 90);
  return (m, ms = 1800) => { mood = m; until = performance.now() + ms; draw(); };
}

addEventListener('pointermove', e => {
  look.x = (e.clientX / innerWidth) * 2 - 1;
  look.y = (e.clientY / innerHeight) * 2 - 1;
}, { passive: true });

const bigFace = makeFace($('#pixieBig'));
const smallFace = makeFace($('#face canvas'));

// Demo de Pixie
const answers = {
  hora: () => [`Son las ${new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}.`, { mouth: 'smile' }],
  agua: () => ['Anotado. En un rato te aviso.', { eyes: 'happy', mouth: 'smile' }],
  app: () => ['Abriendo la calculadora…', { eyes: 'wide', mouth: 'o' }],
  mimo: () => ['Gracias, vos también.', { eyes: 'heart', mouth: 'smile' }]
};
$$('[data-ask]').forEach(b => b.addEventListener('click', () => {
  const [text, mood] = answers[b.dataset.ask]();
  $('#pixieSay').textContent = text;
  bigFace(mood, 2600);
}));

// Pixie flotante: comenta la sección que estás mirando
const buddy = $('#buddy'), bubble = $('#bubble');
let timer;
const say = (text, mood = { eyes: 'happy', mouth: 'smile' }) => {
  bubble.textContent = text;
  bubble.classList.add('show');
  smallFace(mood);
  clearTimeout(timer);
  timer = setTimeout(() => bubble.classList.remove('show'), 3500);
};
const lines = {
  proyectos: 'Cada proyecto tiene links para comprobarlo.',
  metodo: 'Así trabajamos.',
  perfil: 'Este es Lauta.',
  contacto: 'Podés copiar su mail con un toque.'
};
const said = new Set();
const where = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  const id = e.target.id;
  if (lines[id] && !said.has(id)) { said.add(id); say(lines[id]); }
  $$('nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + id));
}), { rootMargin: '-45% 0px -50% 0px' });
['inicio', 'proyectos', 'metodo', 'perfil', 'contacto'].forEach(id => where.observe(document.getElementById(id)));
// En la portada Pixie espera a que empieces a bajar
addEventListener('scroll', () => buddy.classList.toggle('away', scrollY < 200), { passive: true });
buddy.classList.toggle('away', scrollY < 200);

$('#face').addEventListener('click', () => say('Hola. Probame en la sección Proyectos.'));
$('#hideBuddy').addEventListener('click', () => buddy.remove());

// ───── Demo de Barra ─────
const menu = ['2x Hamburguesa, 1x Papas', '1x Pizza muzzarella', '3x Empanada, 2x Gaseosa', '1x Milanesa napolitana', '2x Café con leche'];
let order = 0;
const cols = $$('[data-col]');
function addOrder(col = 0) {
  const li = document.createElement('li'), b = document.createElement('button');
  b.type = 'button';
  const num = ++order;
  b.innerHTML = `<strong>Pedido ${num}</strong>${menu[(num - 1) % menu.length]}`;
  b.addEventListener('click', () => {
    const next = Number(li.parentElement.dataset.col) + 1;
    if (next < cols.length) cols[next].prepend(li);
    else li.remove();
  });
  li.append(b);
  cols[col].append(li);
  while (cols[col].children.length > 3) cols[col].firstElementChild.remove();
}
addOrder(2); addOrder(1); addOrder(0); addOrder(0);
$('#newOrder').addEventListener('click', () => addOrder(0));

// ───── Demo del escáner ─────
const hosts = [['192.168.0.1', 'router', true], ['192.168.0.12', 'pc-escritorio', true], ['192.168.0.23', 'Desconocido', false], ['192.168.0.34', 'notebook', true], ['192.168.0.50', 'esp32', true]];
$('#scan').addEventListener('click', e => {
  const btn = e.currentTarget, body = $('#hosts'), bar = $('#scanBar');
  btn.disabled = true; $('#csv').disabled = true;
  body.innerHTML = ''; bar.style.width = '0';
  hosts.forEach(([ip, name, up], i) => setTimeout(() => {
    body.insertAdjacentHTML('beforeend', `<tr><td>${ip}</td><td>${name}</td><td class="${up ? 'up' : 'down'}">${up ? 'Activo' : 'Inactivo'}</td></tr>`);
    bar.style.width = `${(i + 1) / hosts.length * 100}%`;
    if (i === hosts.length - 1) { btn.disabled = false; $('#csv').disabled = false; }
  }, 350 * (i + 1)));
});
$('#csv').addEventListener('click', () => {
  const text = 'ip,equipo,estado\n' + hosts.map(([ip, n, up]) => `${ip},${n},${up ? 'activo' : 'inactivo'}`).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = 'escaneo-ejemplo.csv';
  a.click();
});


// Copiar el mail: usa el portapapeles y, si el navegador lo bloquea, selecciona el texto
$('#copy').addEventListener('click', async () => {
  const text = $('#mailText');
  const mail = text.textContent;
  const out = $('#copied');
  let ok = false;
  try { await navigator.clipboard.writeText(mail); ok = true; } catch {}
  if (!ok) {
    const r = document.createRange(); r.selectNodeContents(text);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    try { ok = document.execCommand('copy'); } catch {}
  }
  out.textContent = ok ? `Copiado: ${mail}` : 'No pude copiarlo solo: ya quedó seleccionado, copialo con Ctrl+C.';
});

// Escribirme: en compu abre Gmail en una pestaña nueva (mailto no hace nada sin app de correo);
// en celu deja mailto, que abre la app de mail.
const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || matchMedia('(pointer: coarse)').matches;
if (!mobile) {
  const gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=lautaro.palomboet36@gmail.com&su=' + encodeURIComponent('Contacto desde tu portafolio');
  $$('a[href^="mailto:"]').forEach(a => { a.href = gmail; a.target = '_blank'; a.rel = 'noopener'; });
}
