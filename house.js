// Maqueta isométrica. Todo se dibuja con puntos 3D (x, y, z) proyectados a 2D.
(() => {
  const svg = document.getElementById('iso');
  const NS = 'http://www.w3.org/2000/svg';
  const S = 25, CX = 238, CY = 150;
  const pt = (x, y, z = 0) => [CX + (x - y) * 0.866 * S, CY + (x + y) * 0.5 * S - z * S];
  const str = pts => pts.map(p => pt(...p).map(n => n.toFixed(1)).join(',')).join(' ');

  const add = (tag, attrs, parent = svg) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.appendChild(el);
    return el;
  };
  const poly = (pts, cls, parent) => add('polygon', { points: str(pts), class: cls }, parent);

  // Caja: solo se ven la tapa y las dos caras que miran al frente
  const box = (x, y, z, w, d, h, cls, parent) => {
    const g = add('g', { class: cls }, parent);
    poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], 'f-left', g);
    poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], 'f-right', g);
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], 'f-top', g);
    return g;
  };

  const defs = add('defs', {});
  const grad = add('radialGradient', { id: 'glow' }, defs);
  add('stop', { offset: '0', 'stop-color': '#ffc23d', 'stop-opacity': '.85' }, grad);
  add('stop', { offset: '1', 'stop-color': '#ffc23d', 'stop-opacity': '0' }, grad);

  const W = 10, D = 8, H = 5;
  box(-.3, -.3, -.6, W + .3, D + .3, .6, 'slab');
  // Paredes del fondo
  box(-.3, 0, 0, .3, D, H, 'wall');
  box(-.3, -.3, 0, W + .3, .3, H, 'wall');
  // Ventanas
  poly([[0, 1.2, 1.7], [0, 3.2, 1.7], [0, 3.2, 3.7], [0, 1.2, 3.7]], 'window w-cuarto');
  poly([[0, 5, 1.7], [0, 7, 1.7], [0, 7, 3.7], [0, 5, 3.7]], 'window w-living');
  // Hueco de la puerta
  const DX = 6.6, DW = 2, DH = 3.7;
  poly([[DX, 0, 0], [DX + DW, 0, 0], [DX + DW, 0, DH], [DX, 0, DH]], 'hole');

  // Luz en el piso
  const glow = (name, x, y) => {
    const [cx, cy] = pt(x, y);
    add('ellipse', { cx, cy, rx: 100, ry: 58, fill: 'url(#glow)', class: `glow g-${name}` });
  };
  glow('cuarto', 2.2, 2); glow('living', 3, 6);

  // Cables desde la ESP32
  const wire = (name, pts) => add('polyline', { points: str(pts), class: `wire c-${name}` });
  wire('puerta', [[8.4, 5.9], [8.4, .5], [8.6, .1]]);
  wire('cuarto', [[7.8, 6.2], [4.8, 6.2], [4.8, 1], [.8, 1]]);
  wire('living', [[7.8, 6.8], [1.2, 6.8]]);

  // Puerta con servo: gira sobre su bisagra
  const door = add('g', { class: 'door hit', 'data-key': 'puerta' });
  const leaf = poly([[0, 0, 0]], 'leaf', door);
  const knob = add('circle', { r: 3.5, class: 'knob' }, door);
  let angle = 0, target = 0, frame;
  const drawDoor = () => {
    const ex = DX + DW * Math.cos(angle), ey = DW * Math.sin(angle);
    leaf.setAttribute('points', str([[DX, 0, 0], [ex, ey, 0], [ex, ey, DH], [DX, 0, DH]]));
    const [kx, ky] = pt(DX + (ex - DX) * .82, ey * .82, 1.8);
    knob.setAttribute('cx', kx); knob.setAttribute('cy', ky);
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const swing = () => {
    angle += still ? target - angle : (target - angle) * .12;
    drawDoor();
    if (Math.abs(target - angle) > .005) frame = requestAnimationFrame(swing);
  };
  drawDoor();

  // Muebles (de atrás hacia adelante)
  box(.3, .4, 0, 3.4, 2.5, .7, 'bed');
  box(.4, .6, .7, .8, 2.1, .3, 'pillow');
  box(4.3, .1, 0, .2, 3.6, 2, 'divider');
  box(.3, 4.7, 0, 1, 2.8, 1.7, 'sofa');
  box(1.3, 4.7, 0, 1, 2.8, .8, 'sofa');
  box(3.6, 5.2, 0, 1.5, 1.5, .75, 'table');

  // Lámparas
  const lamp = (name, x, y, z) => {
    const g = add('g', { class: `lamp l-${name} hit`, 'data-key': name });
    box(x, y, z, .12, .12, 1.7, 'pole', g);
    box(x - .35, y - .35, z + 1.7, .8, .8, .7, 'shade', g);
  };
  lamp('cuarto', .6, 3.5, 0);
  lamp('living', .7, 7.2, 0);

  // Placa ESP32
  box(7.7, 5.7, 0, 1.6, 1.4, .25, 'esp');
  box(8, 6, .25, .7, .7, .15, 'chip');
  const [lx, ly] = pt(9, 6.9, .3);
  add('circle', { cx: lx, cy: ly, r: 3, class: 'led' });
  const [tx, ty] = pt(9.4, 7.8);
  add('text', { x: tx, y: ty, class: 'tag', 'text-anchor': 'middle' }).textContent = 'ESP32';

  // Estado
  const buttons = [...document.querySelectorAll('.switches button')];
  const status = document.getElementById('status');
  const state = { living: false, cuarto: false, puerta: false };

  const toggle = key => {
    state[key] = !state[key];
    svg.classList.toggle(`on-${key}`, state[key]);
    buttons.find(b => b.dataset.key === key).setAttribute('aria-checked', state[key]);
    if (key === 'puerta') {
      target = state.puerta ? 1.65 : 0;
      cancelAnimationFrame(frame);
      swing();
    }
    const lights = ['living', 'cuarto'].filter(k => state[k]);
    status.textContent = `${lights.length ? 'Luz en ' + lights.join(' y ') : 'Luces apagadas'}, puerta ${state.puerta ? 'abierta' : 'cerrada'}.`;
  };
  buttons.forEach(b => b.addEventListener('click', () => toggle(b.dataset.key)));
  svg.querySelectorAll('.hit').forEach(el => el.addEventListener('click', () => toggle(el.dataset.key)));
})();
