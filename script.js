/* ============================================================
   TEMA — dark / light
   Lee localStorage para recordar la preferencia.
============================================================ */
const html = document.documentElement;
const themeToggle = document.getElementById('themeToggle');

const savedTheme = localStorage.getItem('portfolio-theme') || 'dark';
html.setAttribute('data-theme', savedTheme);

themeToggle.addEventListener('click', () => {
  const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  html.setAttribute('data-theme', next);
  localStorage.setItem('portfolio-theme', next);
});

/* ============================================================
   NAV — borde al scrollear
============================================================ */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

/* ============================================================
   MENÚ MOBILE
   Funciona con click Y con touch (pointer events unifican ambos)
============================================================ */
const hamburger  = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
const mobileClose = document.getElementById('mobileClose');

function openMenu() {
  mobileMenu.classList.add('open');
  hamburger.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeMenu() {
  mobileMenu.classList.remove('open');
  hamburger.classList.remove('active');
  document.body.style.overflow = '';
}

hamburger.addEventListener('click', () => {
  mobileMenu.classList.contains('open') ? closeMenu() : openMenu();
});
if (mobileClose) mobileClose.addEventListener('click', closeMenu);

document.querySelectorAll('.mobile-link').forEach(link => {
  link.addEventListener('click', closeMenu);
});

/* ============================================================
   SCROLL REVEAL
   IntersectionObserver detecta cuando cada elemento entra
   en el viewport y le agrega .visible.
   La dirección de entrada viene de data-reveal en el HTML.
============================================================ */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
);

// Stagger: delay escalonado para hijos de ciertos contenedores
document.querySelectorAll('.projects__grid, .skills__groups, .about__grid, .hero__content')
  .forEach(container => {
    container.querySelectorAll('.reveal').forEach((child, i) => {
      child.style.transitionDelay = `${i * 0.075}s`;
    });
  });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// El hero se revela al cargar (no al scrollear)
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.hero__content .reveal, .hero__board.reveal').forEach((el, i) => {
    el.style.transitionDelay = `${0.1 + i * 0.12}s`;
    setTimeout(() => el.classList.add('visible'), 80);
  });

  // Inicia el typewriter de la OLED después de que aparece el hero
  setTimeout(typeOLED, 1200);
});

/* ============================================================
   TYPEWRITER EN LA OLED
   Escribe "Hello World!" letra por letra en el <text> del SVG.
   El cursor (#oled-cursor) se mueve a medida que aparece el texto.
   Cuando termina, espera y reinicia el ciclo.
============================================================ */
function typeOLED() {
  const oledText   = document.getElementById('oled-text');
  const oledCursor = document.getElementById('oled-cursor');
  if (!oledText || !oledCursor) return;

  const message  = 'Hello World!';
  const charW    = 7.2; // ancho aprox de cada carácter a font-size 7
  const startX   = 124;
  let   index    = 0;

  oledText.textContent = '';
  oledCursor.setAttribute('x', String(startX));

  function typeChar() {
    if (index < message.length) {
      oledText.textContent += message[index];
      index++;
      // Mueve el cursor al final del texto escrito
      oledCursor.setAttribute('x', String(startX + index * charW));
      setTimeout(typeChar, 100 + Math.random() * 60); // velocidad ligeramente aleatoria
    } else {
      // Texto completo — espera 3s y borra todo para reiniciar
      setTimeout(() => {
        oledText.textContent = '';
        index = 0;
        oledCursor.setAttribute('x', String(startX));
        setTimeout(typeOLED, 400);
      }, 3000);
    }
  }

  typeChar();
}

/* ============================================================
   NÚMEROS ANIMADOS
   Los stats del About cuentan desde 0 hasta su valor real
   cuando entran en pantalla. Usa easeOutExpo para que frene
   suavemente al llegar al número final.
============================================================ */
function animateCount(el) {
  const target   = parseInt(el.getAttribute('data-count'), 10);
  const suffix   = el.getAttribute('data-suffix') || '';
  const duration = 1300;
  const start    = performance.now();

  function step(now) {
    const elapsed  = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
    el.textContent = Math.round(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const countObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.querySelectorAll('[data-count]').forEach(animateCount);
        countObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.4 }
);
const aboutCard = document.querySelector('.about__card-inner');
if (aboutCard) countObserver.observe(aboutCard);

/* ============================================================
   BARRAS DE SKILLS
============================================================ */
const skillObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const bar = entry.target;
        bar.style.setProperty('--skill-width', `${bar.getAttribute('data-level')}%`);
        setTimeout(() => bar.classList.add('animate'), 120);
        skillObserver.unobserve(bar);
      }
    });
  },
  { threshold: 0.5 }
);
document.querySelectorAll('.skill-bar').forEach(bar => skillObserver.observe(bar));

/* ============================================================
   EFECTO 3D TILT + GLOW EN CARDS
   Mouse: usa mousemove / mouseleave
   Touch: usa touchmove / touchend
   Ambos calculan la posición relativa dentro de la card
   y aplican rotateX/Y + --mouse-x / --mouse-y para el glow.
============================================================ */
function getRelativePos(e, rect) {
  // Normaliza tanto eventos de mouse como de touch
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return {
    relX: (clientX - rect.left) / rect.width  - 0.5,
    relY: (clientY - rect.top)  / rect.height - 0.5,
    mouseX: clientX - rect.left,
    mouseY: clientY - rect.top,
  };
}

function applyTilt(e) {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const { relX, relY, mouseX, mouseY } = getRelativePos(e, rect);
  const MAX = 7;
  card.style.transform = `perspective(800px) rotateX(${relY * -MAX}deg) rotateY(${relX * MAX}deg) translateZ(4px)`;
  card.style.setProperty('--mouse-x', `${mouseX}px`);
  card.style.setProperty('--mouse-y', `${mouseY}px`);
}

function resetTilt(e) {
  e.currentTarget.style.transform = '';
}

document.querySelectorAll('.project-card, .about__card-inner').forEach(card => {
  // Mouse
  card.addEventListener('mousemove',  applyTilt);
  card.addEventListener('mouseleave', resetTilt);
  // Touch
  card.addEventListener('touchmove',  applyTilt, { passive: true });
  card.addEventListener('touchend',   resetTilt);
});

/* ============================================================
   FORMULARIO
============================================================ */
const form        = document.getElementById('contactForm');
const formSuccess = document.getElementById('formSuccess');

const fields = {
  name: {
    input: document.getElementById('name'),
    error: document.getElementById('nameError'),
    validate: v => {
      if (!v.trim()) return 'El nombre es requerido.';
      if (v.trim().length < 2) return 'Mínimo 2 caracteres.';
      return null;
    }
  },
  email: {
    input: document.getElementById('email'),
    error: document.getElementById('emailError'),
    validate: v => {
      if (!v.trim()) return 'El email es requerido.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Email inválido.';
      return null;
    }
  },
  message: {
    input: document.getElementById('message'),
    error: document.getElementById('messageError'),
    validate: v => {
      if (!v.trim()) return 'El mensaje es requerido.';
      if (v.trim().length < 10) return 'Mínimo 10 caracteres.';
      return null;
    }
  }
};

Object.values(fields).forEach(({ input, error, validate }) => {
  input.addEventListener('blur', () => {
    const err = validate(input.value);
    error.textContent = err || '';
    input.classList.toggle('error', !!err);
  });
  input.addEventListener('input', () => {
    if (input.classList.contains('error') && !validate(input.value)) {
      error.textContent = '';
      input.classList.remove('error');
    }
  });
});

form.addEventListener('submit', e => {
  e.preventDefault();
  let valid = true;
  Object.values(fields).forEach(({ input, error, validate }) => {
    const err = validate(input.value);
    error.textContent = err || '';
    input.classList.toggle('error', !!err);
    if (err) valid = false;
  });
  if (!valid) return;

  const btn = form.querySelector('button[type="submit"]');
  btn.textContent = 'Enviando...';
  btn.disabled = true;

  setTimeout(() => {
    form.querySelectorAll('input, textarea').forEach(el => el.value = '');
    btn.textContent = 'Enviar mensaje';
    btn.disabled = false;
    formSuccess.classList.add('visible');
    setTimeout(() => formSuccess.classList.remove('visible'), 5000);
  }, 1200);
});

/* ============================================================
   AÑO EN EL FOOTER
============================================================ */
document.getElementById('footerYear').textContent = new Date().getFullYear();

 /* ============================================================
  CV — STATIC PREVIEW / LIGHTBOX
============================================================ */
const cvZoomBtn = document.getElementById('cvZoomBtn');
const cvPreviewImg = document.getElementById('cvPreviewImg');

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');

const lightboxClose = document.getElementById('lightboxClose');
const lightboxBackdrop = document.getElementById('lightboxBackdrop');


function openLightbox() {

  // Copia la imagen del preview al modal
  lightboxImg.src = cvPreviewImg.src;

  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
}


function closeLightbox() {

  lightbox.classList.remove('open');
  document.body.style.overflow = '';

}


// Eventos
cvZoomBtn?.addEventListener(
  'click',
  openLightbox
);

lightboxClose?.addEventListener(
  'click',
  closeLightbox
);

lightboxBackdrop?.addEventListener(
  'click',
  closeLightbox
);


// ESC
document.addEventListener('keydown', e => {

  if (e.key === 'Escape') {
    closeLightbox();
  }

});

/* ============================================================
   CANVAS — PARTÍCULAS
   Más densas, más visibles, con atracción al touch/mouse.
   Touch: usa el primer punto de contacto como "mouse".
   
   ESTRUCTURA DEL LOOP:
   init()  → crea canvas + partículas
   draw()  → loop de 60fps:
              1. clearRect
              2. Por cada partícula: física + dibujo
              3. Conexiones entre partículas cercanas
              4. requestAnimationFrame (se llama a sí misma)
============================================================ */
(function () {
  const canvas = document.getElementById('bgCanvas');
  const ctx    = canvas.getContext('2d');

  let W, H, particles;
  const pointer = { x: -9999, y: -9999 }; // posición del mouse o touch

  // Mouse
  window.addEventListener('mousemove', e => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    pointer.x = -9999;
    pointer.y = -9999;
  });

  // Touch — usamos el primer punto de contacto
  window.addEventListener('touchmove', e => {
    if (e.touches.length > 0) {
      pointer.x = e.touches[0].clientX;
      pointer.y = e.touches[0].clientY;
    }
  }, { passive: true });

  window.addEventListener('touchend', () => {
    // Fade out gradual — no cortamos de golpe
    setTimeout(() => { pointer.x = -9999; pointer.y = -9999; }, 500);
  }, { passive: true });

  // Color del acento según tema activo
  function getAccentRGB() {
    return html.getAttribute('data-theme') === 'light' ? '224,184,78' : '212,168,67';
  }

  function createParticle() {
    return {
      x:  Math.random() * W,
      y:  Math.random() * H,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      radius:    Math.random() * 2.2 + 0.7,
      baseAlpha: Math.random() * 0.55 + 0.18, // más visibles que antes
      pulse:     Math.random() * Math.PI * 2,
    };
  }

  function init() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    // 1 partícula cada ~6000px² — más densas que antes (era ~8000)
    const count = Math.min(Math.floor((W * H) / 6000), 220);
    particles = Array.from({ length: count }, createParticle);
  }

  // Constantes de física
  const CONN_DIST     = 150;
  const CONN_DIST2    = CONN_DIST * CONN_DIST;
  const PTR_RADIUS    = 240;              // radio de atracción del pointer
  const PTR_RADIUS2   = PTR_RADIUS * PTR_RADIUS;
  const ATTRACT       = 0.016;           // fuerza de atracción
  const MAX_SPEED     = 2.2;
  const DAMPING       = 0.965;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const accent = getAccentRGB();

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      // Efecto de respiración — alpha oscila suavemente
      p.pulse += 0.015;
      const breathe = Math.sin(p.pulse) * 0.09;

      // Atracción hacia el pointer (mouse o touch)
      const dx = pointer.x - p.x;
      const dy = pointer.y - p.y;
      const d2 = dx * dx + dy * dy;

      if (d2 < PTR_RADIUS2 && d2 > 1) {
        const d  = Math.sqrt(d2);
        const s  = (1 - d / PTR_RADIUS) * ATTRACT;
        p.vx += (dx / d) * s;
        p.vy += (dy / d) * s;
      }

      // Límite de velocidad
      const spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
      if (spd > MAX_SPEED) { p.vx = (p.vx / spd) * MAX_SPEED; p.vy = (p.vy / spd) * MAX_SPEED; }

      // Amortiguación
      p.vx *= DAMPING;
      p.vy *= DAMPING;

      // Movimiento
      p.x += p.vx;
      p.y += p.vy;

      // Wrap de bordes
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;

      // Alpha y glow según proximidad al pointer
      const prox  = d2 < PTR_RADIUS2 ? 1 - Math.sqrt(d2) / PTR_RADIUS : 0;
      const alpha = Math.min(1, p.baseAlpha + breathe + prox * 0.65);

      if (prox > 0.2) {
        ctx.shadowColor = `rgba(${accent},${prox * 0.55})`;
        ctx.shadowBlur  = 9;
      } else {
        ctx.shadowBlur = 0;
      }

      // Dibujar punto
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + prox * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${accent},${alpha})`;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Conexiones con partículas cercanas
      for (let j = i + 1; j < particles.length; j++) {
        const q   = particles[j];
        const cdx = p.x - q.x;
        const cdy = p.y - q.y;
        const cd2 = cdx * cdx + cdy * cdy;

        if (cd2 < CONN_DIST2) {
          const lineAlpha = (1 - Math.sqrt(cd2) / CONN_DIST) * 0.26; // más visibles
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(${accent},${lineAlpha})`;
          ctx.lineWidth   = 0.9;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    particles.forEach(p => {
      if (p.x > W) p.x = Math.random() * W;
      if (p.y > H) p.y = Math.random() * H;
    });
  }, { passive: true });

  init();
  draw();
})();