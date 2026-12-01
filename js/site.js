/* Comportamiento compartido: tema cinematográfico, portada en video, portafolio y secciones.
   El contenido vive en data/proyectos.js. Todo funciona sin animaciones si algo falla o si se pide reducir movimiento. */
(() => {
  const SITIO = window.SITIO || {};
  const PROYECTOS = (window.PROYECTOS || []).filter(Boolean);
  const reales = PROYECTOS.filter((p) => !p.pendiente);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lleno = (v) => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ROLES = { portada: 'Portada', 'vista general': 'Vista general', exterior: 'Exterior', interior: 'Interior', detalle: 'Detalle', plano: 'Plano' };
  const portadaDe = (p) => (p && ((p.imagenes || []).find((i) => i.rol === 'portada') || (p.imagenes || [])[0])) || null;
  const hoja = (rol) => `<div class="sheet" role="img" aria-label="Imagen pendiente de entrega"><b>Imagen por publicar</b><span>${esc(ROLES[rol] || 'Portada')}</span></div>`;
  const imgTag = (im, { prioridad = false, cls = '', sizes = '' } = {}) => {
    const w = im.ancho || 1600, h = im.alto || 1000;
    return `<img ${cls ? `class="${cls}" ` : ''}src="${esc(im.src)}"${im.srcset ? ` srcset="${esc(im.srcset)}" sizes="${esc(sizes || im.sizes || '100vw')}"` : ''} width="${w}" height="${h}" alt="${esc(im.alt || '')}" decoding="async"${prioridad ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
  };
  const ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
  const NE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';

  window.ARQ = { esc, lleno, pad, ROLES, portadaDe, hoja, imgTag, reduce, finePointer };

  /* ---------- Scroll suave (Lenis): solo con ratón o trackpad y sin "reducir movimiento" ---------- */
  let lenis = null;
  if (typeof window.Lenis === 'function' && !reduce.matches && finePointer.matches) {
    try {
      lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
      const loop = (t) => { lenis.raf(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    } catch (e) { lenis = null; }
  }
  window.ARQ.lenis = lenis;

  const enfocar = (el) => {
    if (!el.matches('a[href], button, input, select, textarea, [tabindex]')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  };
  const irA = (target, hash) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    if (hash && location.hash !== hash) history.pushState(null, '', hash);
    enfocar(target);
  };

  /* ---------- Menú cartel ---------- */
  const menu = document.querySelector('[data-menu]');
  const menuBtn = document.querySelector('[data-menu-open]');
  const cerrarMenu = () => { if (menu && menu.open) menu.close(); };
  if (menu && menuBtn && typeof menu.showModal === 'function') {
    menuBtn.addEventListener('click', () => { if (menu.open) return; menu.showModal(); menuBtn.setAttribute('aria-expanded', 'true'); lenis?.stop(); });
    menu.querySelector('[data-menu-close]')?.addEventListener('click', cerrarMenu);
    menu.addEventListener('click', (e) => { if (e.target === menu) cerrarMenu(); });
    menu.addEventListener('close', () => { menuBtn.setAttribute('aria-expanded', 'false'); lenis?.start(); });
  }

  // Enlaces internos: cierran el menú y llegan con el mismo scroll suave
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href*="#"]'); if (!a) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash.length < 2) return;
    const target = document.getElementById(decodeURIComponent(url.hash.slice(1))); if (!target) return;
    e.preventDefault();
    cerrarMenu();
    irA(target, url.hash);
  });

  /* ---------- Cursor discreto ---------- */
  if (finePointer.matches && !reduce.matches) {
    const cur = document.createElement('div');
    cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span></span>';
    document.body.append(cur);
    let mx = 0, my = 0, cx = 0, cy = 0, vivo = false;
    const SEL = 'a[href], button, [role="button"], label, select, summary';
    const loop = () => { if (!vivo) return; cx += (mx - cx) * 0.22; cy += (my - cy) * 0.22; cur.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`; requestAnimationFrame(loop); };
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!vivo) { cx = mx; cy = my; vivo = true; cur.classList.add('is-on'); requestAnimationFrame(loop); }
      cur.classList.toggle('is-big', !!(e.target.closest && e.target.closest(SEL)));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { vivo = false; cur.classList.remove('is-on'); });
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
  }

  /* ---------- Inclinación discreta en profundidad (solo puntero fino, nunca con movimiento reducido) ---------- */
  window.ARQ.tilt = (el, { target = el, max = 5, onMove, onLeave } = {}) => {
    if (!el || el.dataset.tiltBound) return;
    el.dataset.tiltBound = '1';
    let frame = 0;
    el.addEventListener('pointermove', (e) => {
      if (reduce.matches || !finePointer.matches || e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        target.classList.add('is-tilting');
        target.style.setProperty('--rx', ((0.5 - y) * max).toFixed(2) + 'deg');
        target.style.setProperty('--ry', ((x - 0.5) * max).toFixed(2) + 'deg');
        onMove && onMove(x, y);
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      target.classList.remove('is-tilting');
      target.style.setProperty('--rx', '0deg');
      target.style.setProperty('--ry', '0deg');
      onLeave && onLeave();
    });
  };
  document.querySelectorAll('[data-tilt]').forEach((el) => window.ARQ.tilt(el));

  /* ---------- Títulos: revelado por palabras y efecto de decodificación ---------- */
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const scramble = (el, texto, dur = 900) => {
    if (!el) return;
    if (reduce.matches) { el.textContent = texto; return; }
    const host = el.parentElement, alto = host ? host.offsetHeight : 0;
    if (host && alto) host.style.minHeight = alto + 'px';
    const t0 = performance.now(), n = texto.length;
    const paso = (now) => {
      const k = Math.min(1, (now - t0) / dur), fijos = Math.floor(k * n);
      let s = '';
      for (let i = 0; i < n; i++) { const c = texto[i]; s += i < fijos || /[\s|.,·:;¿?¡!]/.test(c) ? c : CH[(Math.random() * CH.length) | 0]; }
      el.textContent = s;
      if (k < 1) requestAnimationFrame(paso); else if (host) host.style.minHeight = '';
    };
    requestAnimationFrame(paso);
  };
  const partir = (el) => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    // Solo los espacios normales separan palabras: un espacio duro mantiene unidas "Toluca |" o "Edo. Méx."
    el.innerHTML = el.textContent.trim().split(/[ \t\n\r]+/).map((w, i) => `<span class="w" style="--wi:${i}"><span>${esc(w)}</span></span>`).join(' ');
  };
  const prepScramble = (el) => {
    if (el.dataset.text) return;
    const t = el.textContent.trim();
    el.dataset.text = t;
    el.innerHTML = `<span class="visually-hidden">${esc(t)}</span><span class="scr" aria-hidden="true">${esc(t)}</span>`;
  };
  const revelar = (el) => {
    el.classList.add('is-in');
    if (el.matches('[data-scramble]')) scramble(el.querySelector('.scr'), el.dataset.text, 1000);
  };
  const ioRevelar = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { revelar(e.target); ioRevelar.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' })
    : null;
  const observarRevelados = (root = document) => {
    root.querySelectorAll('[data-reveal]:not(.is-in), [data-lines]:not(.is-in), [data-scramble]:not(.is-in)').forEach((el) => {
      if (el.matches('[data-lines]')) partir(el);
      if (el.matches('[data-scramble]')) prepScramble(el);
      if (ioRevelar) ioRevelar.observe(el); else revelar(el);
    });
  };

  /* ---------- Escenas ligadas al scroll: Zona (borroso a nítido) y cierre (wordmark con parallax) ---------- */
  const escenas = [...document.querySelectorAll('[data-scene]')];
  const palabra = document.querySelector('.finale__word');
  if (escenas.length && !reduce.matches) {
    const vivas = new Set();
    const pintar = () => {
      const vh = innerHeight;
      vivas.forEach((el) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--e', clamp((vh - r.top) / vh, 0, 1).toFixed(3));
        el.style.setProperty('--p', clamp((vh - r.top) / (vh + r.height), 0, 1).toFixed(3));
      });
      if (palabra && vivas.has(palabra.closest('[data-scene]'))) {
        const r = palabra.getBoundingClientRect();
        palabra.style.setProperty('--e', clamp((vh - r.top) / Math.max(1, r.height), 0, 1).toFixed(3));
      }
    };
    let rq = 0;
    const pedir = () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(pintar); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? vivas.add(e.target) : vivas.delete(e.target))); pedir(); }, { rootMargin: '10% 0px' });
      escenas.forEach((el) => io.observe(el));
    } else escenas.forEach((el) => vivas.add(el));
    addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
  }

  /* ---------- Portada en video: intro del logotipo y secuencia de tomas de render, en un plano 3D ---------- */
  const heroEl = document.querySelector('[data-hero]');
  const vidA = document.querySelector('[data-hero-video]');
  if (heroEl && vidA) {
    const INTRO_END = 3.6;   // segundos de la intro del logotipo dentro del video principal
    const LOOP_FROM = 4.2;   // al volver al video principal se retoma desde el recorrido
    const FADE_AT = 1.0;     // segundos antes del final en que empieza el fundido a la siguiente toma
    const PREP_AT = 3.0;     // segundos antes del final en que se precarga la siguiente toma
    const V = '?v=3';   // súbelo al reemplazar videos o pósters para que los navegadores no usen la copia guardada
    const POSTER = 'assets/video/portada-poster.jpg' + V;
    const toggle = document.querySelector('[data-video-toggle]');
    const plane = document.querySelector('[data-hero-plane]');
    const shotsEl = document.querySelector('[data-shots]');
    const labelEl = document.querySelector('[data-shot-label]');
    const vertical = matchMedia('(max-width: 48rem) and (orientation: portrait)');
    const webm = !!vidA.canPlayType && vidA.canPlayType('video/webm; codecs="vp9"') === 'probably';
    // 1080p en pantallas grandes; 720p en celular para cuidar datos
    const chico = matchMedia('(max-width: 48rem)').matches ? '-720' : '';
    const PORTADA = `assets/video/portada${chico}.${webm ? 'webm' : 'mp4'}${V}`;

    // Segundo elemento de video para el fundido cruzado entre tomas
    const vidB = vidA.cloneNode(false);
    vidB.removeAttribute('autoplay'); vidB.removeAttribute('poster'); vidB.removeAttribute('data-hero-video');
    vidB.preload = 'none'; vidB.loop = false;
    plane.appendChild(vidB);
    vidA.classList.add('is-active');

    const tomas = (SITIO.tomas || []).filter((t) => t && (t.mp4 || t.webm));
    const seq = [{ main: true, titulo: 'Recorrido' }, ...tomas];
    const urlDe = (t) => {
      if (t.main) return null;
      const v = vertical.matches && (t.mp4Vertical || t.webmVertical);
      if (v) return (webm && t.webmVertical ? t.webmVertical : (t.mp4Vertical || t.webmVertical)) + V;
      return (webm && t.webm ? t.webm : (t.mp4 || t.webm)) + V;
    };
    const posterDe = (t) => { if (t.main) return POSTER; const p = (vertical.matches && t.posterVertical) || t.poster; return p ? p + V : ''; };

    let active = vidA, cur = 0, pausedByUser = false, intro = true, prepared = -1, fading = false;

    // Escala de "contener" (intro completa) a "cubrir" la pantalla, por la proporción de cada video
    const medir = (el) => {
      const w = plane.clientWidth, h = plane.clientHeight;
      const r = el.videoWidth && el.videoHeight ? el.videoWidth / el.videoHeight : 16 / 9;
      const cw = Math.min(w, h * r), ch = cw / r;
      el.style.setProperty('--cover', Math.max(w / cw, h / ch).toFixed(4));
    };
    [vidA, vidB].forEach((el) => el.addEventListener('loadedmetadata', () => medir(el)));
    medir(vidA);
    addEventListener('resize', () => { medir(vidA); medir(vidB); });

    const terminarIntro = () => { intro = false; heroEl.classList.remove('is-intro'); };
    const bloqueado = () => { if (active.paused && !pausedByUser) { active.poster = posterDe(seq[cur]); terminarIntro(); heroEl.classList.add('is-blocked'); } };

    // Rótulo honesto de cada toma y marcas del índice
    const pintar = () => {
      const t = seq[cur];
      if (labelEl) {
        if (t.main) { labelEl.hidden = true; labelEl.textContent = ''; }
        else {
          const nombre = esc(t.titulo || '');
          const tipo = t.conceptual ? 'Render conceptual' : 'Render del proyecto';
          labelEl.innerHTML = t.proyecto ? `${tipo} <a href="proyecto.html?p=${encodeURIComponent(t.proyecto)}">${nombre}</a>` : `${tipo} ${nombre}`;
          labelEl.hidden = false;
        }
      }
      shotsEl?.querySelectorAll('.shot-key').forEach((b, i) => { b.classList.toggle('is-active', i === cur); b.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
    };
    if (shotsEl && seq.length > 1) {
      shotsEl.innerHTML = seq.map((t, i) => `<button class="shot-key" type="button" data-shot="${i}" aria-label="Ver toma ${i + 1}: ${esc(t.titulo || '')}"><span class="shot-key__bar"></span></button>`).join('');
      shotsEl.hidden = false;
      shotsEl.addEventListener('click', (e) => {
        const b = e.target.closest('[data-shot]'); if (!b) return;
        const i = Number(b.dataset.shot); if (i === cur && !active.paused) return;
        pausedByUser = false; heroEl.classList.remove('is-blocked'); terminarIntro();
        ir(i, { play: !reduce.matches });
      });
    }

    const preparar = (i) => {
      const t = seq[i], el = active === vidA ? vidB : vidA;
      if (prepared === i) return el;
      prepared = i;
      el.src = t.main ? PORTADA : urlDe(t);
      el.poster = posterDe(t);
      el.preload = 'auto'; el.load();
      return el;
    };

    // Cambia a la toma i con fundido cruzado y un leve empuje de cámara
    const ir = (i, { play = true } = {}) => {
      if (fading) return;
      const next = preparar(i), prev = active, t = seq[i];
      fading = true;
      const arrancar = () => {
        if (t.main && next.currentTime < LOOP_FROM) next.currentTime = LOOP_FROM;
        const mostrar = () => {
          next.classList.remove('is-push'); void next.offsetWidth;
          if (!reduce.matches) next.classList.add('is-push');
          next.classList.add('is-active'); prev.classList.remove('is-active');
          active = next; cur = i; prepared = -1; pintar(); sync();
          setTimeout(() => { prev.pause(); fading = false; }, 950);
        };
        if (play) next.play().then(mostrar).catch(() => { mostrar(); bloqueado(); });
        else mostrar();
      };
      if (next.readyState >= 1) arrancar(); else next.addEventListener('loadedmetadata', arrancar, { once: true });
    };

    const siguiente = () => (cur + 1) % seq.length;
    const alAvanzar = (el) => {
      if (el !== active || !isFinite(el.duration)) return;
      if (toggle) toggle.style.setProperty('--vp', (el.currentTime / el.duration).toFixed(3));
      shotsEl?.querySelector('.shot-key.is-active')?.style.setProperty('--sp', (el.currentTime / el.duration).toFixed(3));
      if (intro && el.currentTime >= INTRO_END) terminarIntro();
      const resta = el.duration - el.currentTime;
      if (seq.length === 1) { if (resta <= 0.35) el.currentTime = LOOP_FROM; return; }
      if (resta <= PREP_AT) preparar(siguiente());
      if (resta <= FADE_AT && !fading && !pausedByUser) ir(siguiente());
    };
    [vidA, vidB].forEach((el) => {
      el.addEventListener('timeupdate', () => alAvanzar(el));
      el.addEventListener('ended', () => { if (el !== active) return; if (seq.length === 1) { el.currentTime = LOOP_FROM; el.play().catch(() => {}); } else if (!fading) ir(siguiente()); });
      el.addEventListener('play', () => { if (el === active) sync(); });
      el.addEventListener('pause', () => { if (el === active) sync(); });
    });

    if (reduce.matches) {
      // Movimiento reducido: quieto, con imagen fija; se reproduce solo si la persona lo pide
      terminarIntro();
      vidA.removeAttribute('autoplay'); vidA.pause(); vidA.poster = POSTER; pausedByUser = true;
    } else {
      heroEl.classList.add('is-intro');
      vidA.loop = false;
      vidA.play().catch(bloqueado);
      vidA.addEventListener('error', terminarIntro);
      vidA.querySelector('source:last-of-type')?.addEventListener('error', terminarIntro);
      setTimeout(bloqueado, 1600);
      setTimeout(terminarIntro, 5000);
    }

    function sync() {
      const playing = !active.paused;
      if (toggle) { toggle.querySelector('.hero__toggle-label').textContent = playing ? 'Pausar video' : 'Reproducir video'; toggle.setAttribute('aria-pressed', String(!playing)); toggle.classList.toggle('is-paused', !playing); }
    }
    pintar(); sync();
    toggle?.addEventListener('click', () => {
      if (active.paused) { pausedByUser = false; heroEl.classList.remove('is-blocked'); active.play().catch(() => {}); } else { pausedByUser = true; active.pause(); }
      terminarIntro();
    });
    // Se detiene fuera de pantalla para ahorrar batería
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !pausedByUser && !heroEl.classList.contains('is-blocked')) active.play().catch(() => {});
        else if (!e.isIntersecting) active.pause();
      }, { threshold: 0.05 }).observe(heroEl);
    }
    // Puntero: el plano del video y el texto se desplazan en capas distintas
    let raf = 0;
    heroEl.addEventListener('pointermove', (e) => {
      if (reduce.matches || !finePointer.matches || e.pointerType === 'touch') return;
      const r = heroEl.getBoundingClientRect();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        heroEl.classList.add('is-tilting');
        heroEl.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        heroEl.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
    });
    heroEl.addEventListener('pointerleave', () => { heroEl.classList.remove('is-tilting'); heroEl.style.setProperty('--mx', '0'); heroEl.style.setProperty('--my', '0'); });
    // Scroll: el video crece un poco, se inclina y se oscurece
    let rs = 0;
    const onScroll = () => {
      cancelAnimationFrame(rs);
      rs = requestAnimationFrame(() => {
        const k = reduce.matches ? 0 : clamp(scrollY / Math.max(1, heroEl.offsetHeight), 0, 1);
        heroEl.style.setProperty('--hscroll', k.toFixed(3));
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Monograma en capas (Estudio): se ensambla al entrar en pantalla y se separa con el puntero ---------- */
  const plate = document.querySelector('[data-plate]');
  if (plate) {
    let hover = 1, enter = 1, rp = 0;
    const sync = () => {
      plate.style.setProperty('--sep', Math.max(hover, 1 + enter * 3.2).toFixed(3));
      plate.style.setProperty('--scroll', enter.toFixed(3));
    };
    window.ARQ.tilt(plate, {
      target: plate, max: 12,
      onMove: (x, y) => { hover = 1 + 1.6 * Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2 + 0.35); sync(); },
      onLeave: () => { hover = 1; sync(); }
    });
    const onScroll = () => {
      cancelAnimationFrame(rp);
      rp = requestAnimationFrame(() => {
        if (reduce.matches) { enter = 0; sync(); return; }
        const r = plate.getBoundingClientRect(), vh = innerHeight;
        const prog = (vh - r.top) / (vh * 0.5 + r.height * 0.5);   // 0 al asomarse, 1 al centrarse
        enter = clamp(1 - prog, 0, 1);
        sync();
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Estudio, etapas, alcances y datos de contacto ---------- */
  const studio = document.querySelector('[data-studio]');
  if (studio && lleno(SITIO.estudio)) {
    const [primero, ...resto] = SITIO.estudio;
    const ig = (SITIO.redes || []).find((r) => r && /instagram/i.test(r.url || ''));
    studio.innerHTML = `<p class="lead">${esc(primero)}</p>`
      + (SITIO.cita ? `<blockquote class="studio__quote"><p>${esc(SITIO.cita)}</p></blockquote>` : '')
      + resto.map((p) => `<p>${esc(p)}</p>`).join('')
      + (SITIO.firma ? `<p class="studio__sign">${esc(SITIO.firma)}</p>` : '')
      + (ig ? `<p class="studio__more"><a href="${esc(ig.url)}" rel="me noopener" target="_blank">Ver el trabajo diario en Instagram</a></p>` : '');
  }
  const etapas = document.querySelector('[data-etapas]');
  if (etapas && lleno(SITIO.etapas)) {
    etapas.innerHTML = SITIO.etapas.map((e) => `<li><h3>${esc(e.titulo)}</h3>${e.texto ? `<p>${esc(e.texto)}</p>` : ''}</li>`).join('');
    etapas.hidden = false;
  }
  const scope = document.querySelector('[data-scope]');
  if (scope && lleno(SITIO.alcances)) { scope.innerHTML = SITIO.alcances.map((a) => `<li>${esc(a)}</li>`).join(''); scope.hidden = false; }

  // Correo, WhatsApp y otras redes: solo si están en los datos
  const extras = [];
  if (SITIO.correo) extras.push(`<li><a href="mailto:${esc(SITIO.correo)}">${esc(SITIO.correo)}</a></li>`);
  if (SITIO.whatsapp) {
    const n = String(SITIO.whatsapp).replace(/\D/g, '');
    if (n.length >= 10) extras.push(`<li><a href="https://wa.me/${n.length === 10 ? '52' + n : n}" rel="noopener" target="_blank">WhatsApp</a></li>`);
  }
  (SITIO.redes || []).forEach((r) => { if (r && r.url && !/instagram/i.test(r.url)) extras.push(`<li><a href="${esc(r.url)}" rel="me noopener" target="_blank">${esc(r.nombre || r.url)}</a></li>`); });
  if (extras.length) document.querySelectorAll('[data-contact-list]').forEach((ul) => ul.insertAdjacentHTML('beforeend', extras.join('')));

  // Secciones que aparecen al llenarse también entran al menú
  const sumarAlMenu = (id, nombre) => {
    document.querySelectorAll('[data-menu-links]').forEach((ul) => {
      const contacto = ul.querySelector('a[href$="#contacto"]')?.closest('li');
      const li = document.createElement('li');
      li.innerHTML = `<a href="#${id}">${esc(nombre)}</a>`;
      contacto ? ul.insertBefore(li, contacto) : ul.append(li);
    });
  };

  /* ---------- Mapa (solo con dirección) ---------- */
  const mapa = document.querySelector('[data-map]');
  if (mapa && lleno(SITIO.direccion)) {
    const q = encodeURIComponent(SITIO.direccion);
    mapa.innerHTML = `<iframe src="https://www.google.com/maps?q=${q}&output=embed" title="Mapa: ${esc(SITIO.direccion)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`
      + `<p><span>${esc(SITIO.direccion)}</span><a href="https://www.google.com/maps/search/?api=1&query=${q}" rel="noopener" target="_blank">Abrir en Maps</a></p>`;
    mapa.hidden = false;
  }

  /* ---------- Reseñas (solo reales) ---------- */
  const rvSec = document.querySelector('[data-reviews]');
  const resenas = (SITIO.resenas || []).filter((r) => r && r.nombre && r.cita);
  if (rvSec && resenas.length) {
    const tarjeta = (r) => {
      const pie = [r.proyecto, r.anio].filter(lleno).join(' · ');
      return `<figure class="rv"><div class="rv__who"><span class="rv__ini" aria-hidden="true">${esc(String(r.nombre).trim().charAt(0))}</span><span>${esc(r.nombre)}</span></div><blockquote><p>${esc(r.cita)}</p></blockquote>${pie ? `<figcaption>${esc(pie)}</figcaption>` : ''}</figure>`;
    };
    const wrap = rvSec.querySelector('[data-rv-wrap]');
    const mueve = resenas.length >= 4 && !reduce.matches;
    if (mueve) {
      const fila = (xs, rev) => `<div class="rv-row${rev ? ' rv-row--rev' : ''}">${xs.map(tarjeta).join('')}<div class="rv-copy" aria-hidden="true">${xs.map(tarjeta).join('')}</div></div>`;
      wrap.innerHTML = fila(resenas.filter((_, i) => i % 2 === 0), false) + fila(resenas.filter((_, i) => i % 2 === 1), true);
      wrap.classList.add('is-moving');
      const pausa = rvSec.querySelector('[data-rv-pause]');
      if (pausa) {
        pausa.hidden = false;
        pausa.addEventListener('click', () => { const p = wrap.classList.toggle('is-paused'); pausa.setAttribute('aria-pressed', String(p)); pausa.textContent = p ? 'Reanudar reseñas' : 'Pausar reseñas'; });
      }
    } else wrap.innerHTML = `<div class="container"><div class="rv-row">${resenas.map(tarjeta).join('')}</div></div>`;
    rvSec.hidden = false;
    sumarAlMenu('resenas', 'Reseñas');
  }

  /* ---------- Preguntas frecuentes (solo con respuesta del despacho) ---------- */
  const faq = document.querySelector('[data-faq]');
  const preguntas = (SITIO.preguntas || []).filter((q) => q && q.pregunta && q.respuesta);
  if (faq && preguntas.length) {
    const lista = faq.querySelector('[data-faq-list]');
    lista.innerHTML = preguntas.map((q, i) => `<div class="faq__item"><h3><button class="faq__q" type="button" id="faq-q-${i}" aria-expanded="false" aria-controls="faq-a-${i}"><span>${esc(q.pregunta)}</span><span class="faq__icon" aria-hidden="true"></span></button></h3><div class="faq__a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}" inert><div><p>${esc(q.respuesta)}</p></div></div></div>`).join('');
    lista.addEventListener('click', (e) => {
      const b = e.target.closest('.faq__q'); if (!b) return;
      const abrir = b.getAttribute('aria-expanded') !== 'true';
      lista.querySelectorAll('.faq__item').forEach((it) => {
        const on = abrir && it.contains(b);
        it.classList.toggle('is-open', on);
        it.querySelector('.faq__q').setAttribute('aria-expanded', String(on));
        it.querySelector('.faq__a').inert = !on;
      });
    });
    faq.hidden = false;
    sumarAlMenu('preguntas', 'Preguntas');
  }

  /* ---------- Proyectos: grilla, filtros y transición a la página del proyecto ---------- */
  const grid = document.querySelector('[data-index]');
  const filtersEl = document.querySelector('[data-filters]');
  if (grid) {
    const status = document.querySelector('[data-filter-status]');
    grid.innerHTML = PROYECTOS.map((p, i) => {
      const cov = portadaDe(p);
      const extra = [p.ubicacion, p.anio].filter(lleno).join(' · ');
      return `<li data-reveal style="--i:${i % 3}" data-slug="${esc(p.slug)}">
        <a class="pcard" href="proyecto.html?p=${encodeURIComponent(p.slug)}">
          <figure class="pcard__img">${cov ? imgTag(cov, { sizes: '(min-width: 60rem) 30vw, (min-width: 40rem) 50vw, 100vw' }) : hoja('portada')}</figure>
          <span class="pcard__top"><span>${esc(p.pendiente ? 'Por publicar' : (p.tipo || ''))}</span><span class="pcard__num">${pad(i + 1)}</span></span>
          <span class="pcard__bottom"><span class="pcard__name">${esc(p.nombre || 'Proyecto sin nombre')}</span><span class="pcard__more"><span>${esc(extra)}</span><span class="pcard__go">${NE}</span></span></span>
        </a></li>`;
    }).join('');

    // La portada de la tarjeta vuela hacia la página del proyecto (View Transitions entre documentos)
    grid.addEventListener('click', (e) => { const c = e.target.closest('.pcard'); if (c) c.querySelector('.pcard__img').style.viewTransitionName = 'cover'; });
    addEventListener('pageshow', () => grid.querySelectorAll('.pcard__img').forEach((el) => { el.style.viewTransitionName = ''; }));

    // Filtros: solo aparecen si ayudan (cuatro proyectos publicados o más, y al menos dos valores distintos)
    const FACETAS = [['tipo', 'Tipo'], ['ubicacion', 'Ubicación'], ['anio', 'Año']];
    const activos = {};
    const facetas = reales.length >= 4 ? FACETAS.map(([k, label]) => {
      const vals = [...new Set(reales.map((p) => p[k]).filter(lleno).map(String))].sort((a, b) => (k === 'anio' ? b - a : a.localeCompare(b, 'es')));
      return { k, label, vals };
    }).filter((f) => f.vals.length >= 2) : [];

    const aplicar = () => {
      let n = 0;
      grid.querySelectorAll('li[data-slug]').forEach((li) => {
        const p = PROYECTOS.find((x) => x.slug === li.dataset.slug);
        const ok = Object.entries(activos).every(([k, v]) => !v || String(p[k]) === v);
        li.hidden = !ok; if (ok) { n++; li.classList.add('is-in'); }
      });
      let vacio = grid.querySelector('[data-empty]');
      if (!n) {
        if (!vacio) { vacio = document.createElement('li'); vacio.className = 'grid__empty'; vacio.dataset.empty = ''; vacio.innerHTML = '<span>Ningún proyecto coincide con esa combinación.</span><button class="btn btn--secondary" type="button" data-clear><span class="btn__label">Quitar filtros</span></button>'; grid.append(vacio); }
      } else if (vacio) vacio.remove();
      if (status) status.textContent = n === 1 ? '1 proyecto' : `${n} proyectos`;
    };

    if (filtersEl && facetas.length) {
      filtersEl.innerHTML = facetas.map((f) => `<fieldset><legend>${f.label}</legend><div class="chips">` +
        `<button class="chip" type="button" data-k="${f.k}" data-v="" aria-pressed="true">Todos <span class="chip__n">${reales.length}</span></button>` +
        f.vals.map((v) => `<button class="chip" type="button" data-k="${f.k}" data-v="${esc(v)}" aria-pressed="false">${esc(v)} <span class="chip__n">${reales.filter((p) => String(p[f.k]) === v).length}</span></button>`).join('') +
        `</div></fieldset>`).join('');
      filtersEl.hidden = false;
      filtersEl.addEventListener('click', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        activos[b.dataset.k] = b.dataset.v;
        filtersEl.querySelectorAll(`.chip[data-k="${b.dataset.k}"]`).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        aplicar();
      });
    }
    grid.addEventListener('click', (e) => {
      if (!e.target.closest('[data-clear]')) return;
      Object.keys(activos).forEach((k) => { activos[k] = ''; });
      filtersEl?.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === '')));
      aplicar();
      filtersEl?.querySelector('.chip')?.focus();
    });
  }
  // "Ver proyectos de este tipo": aplica el filtro antes de llegar al portafolio
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-apply-k]'); if (!a || !filtersEl) return;
    const chip = filtersEl.querySelector(`.chip[data-k="${a.dataset.applyK}"][data-v="${CSS.escape(a.dataset.applyV)}"]`);
    if (chip) chip.click();
  });

  /* ---------- Servicios: tarjeta con tipos seleccionables y avance automático ---------- */
  const svc = document.querySelector('[data-svc]');
  const tipos = [...new Set(reales.map((p) => p.tipo).filter(lleno))];
  if (svc && tipos.length) {
    const items = tipos.map((tipo) => {
      const ps = reales.filter((p) => p.tipo === tipo);
      const ref = ps.find((p) => portadaDe(p)) || ps[0];
      return { tipo, n: ps.length, ref, img: portadaDe(ref) };
    });
    const lista = svc.querySelector('[data-svc-list]');
    const count = svc.querySelector('[data-svc-count]');
    const imgs = [...svc.querySelectorAll('[data-svc-img]')];
    const btnPausa = svc.querySelector('[data-svc-pause]');
    lista.style.setProperty('--n', items.length);
    lista.innerHTML = items.map((it, i) => `<li class="svc__item">
      <button class="svc__btn" type="button" aria-expanded="false" aria-controls="svc-d-${i}" data-svc-i="${i}"><span class="svc__name"><span class="visually-hidden">${esc(it.tipo)}</span><span class="scr" aria-hidden="true">${esc(it.tipo)}</span></span><span class="svc__n">${it.n === 1 ? '1 proyecto' : it.n + ' proyectos'}</span></button>
      <div class="svc__desc" id="svc-d-${i}" inert><div>${it.ref && it.ref.resumen ? `<p><b>${esc(it.ref.nombre)}.</b> ${esc(it.ref.resumen)}</p>` : ''}<a href="#proyectos" data-apply-k="tipo" data-apply-v="${esc(it.tipo)}">Ver proyectos de este tipo${ARROW}</a></div></div>
      <span class="svc__bar" aria-hidden="true"></span></li>`).join('');
    const lis = [...lista.children];

    let frente = 0;
    const mostrarImg = (im) => {
      if (!im) return;
      const atras = imgs[1 - frente];
      const cambiar = () => { atras.classList.add('is-on'); imgs[frente].classList.remove('is-on'); frente = 1 - frente; };
      if (im.srcset) { atras.srcset = im.srcset; atras.sizes = '100vw'; } else atras.removeAttribute('srcset');
      atras.src = im.src;
      if (atras.decode) atras.decode().then(cambiar, cambiar); else cambiar();
    };

    const DUR = 6000;
    let actual = -1, acc = 0, ultimo = 0, pausado = reduce.matches, sostenido = false, visible = false;
    const ir = (i) => {
      i = (i + items.length) % items.length;
      const primera = actual === -1;
      acc = 0;
      if (i === actual) return;
      actual = i;
      lis.forEach((li, j) => {
        const on = j === i;
        li.classList.toggle('is-active', on);
        li.querySelector('.svc__btn').setAttribute('aria-expanded', String(on));
        li.querySelector('.svc__desc').inert = !on;
        li.style.setProperty('--sp', '0');
      });
      count.innerHTML = `<b>${pad(i + 1)}</b> / ${pad(items.length)}`;
      mostrarImg(items[i].img);
      if (!primera) scramble(lis[i].querySelector('.scr'), items[i].tipo, 600);
    };
    lista.addEventListener('click', (e) => { const b = e.target.closest('[data-svc-i]'); if (b) ir(Number(b.dataset.svcI)); });
    svc.addEventListener('pointerenter', () => { sostenido = true; });
    svc.addEventListener('pointerleave', () => { sostenido = false; });
    svc.addEventListener('focusin', () => { sostenido = true; });
    svc.addEventListener('focusout', (e) => { if (!svc.contains(e.relatedTarget)) sostenido = false; });
    if (btnPausa) {
      if (reduce.matches) btnPausa.hidden = true;
      btnPausa.addEventListener('click', () => {
        pausado = !pausado;
        btnPausa.setAttribute('aria-pressed', String(pausado));
        btnPausa.querySelector('[data-svc-pause-label]').textContent = pausado ? 'Reanudar' : 'Pausar';
      });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.35 }).observe(svc);
    const tick = (now) => {
      const dt = ultimo ? Math.min(100, now - ultimo) : 0; ultimo = now;
      if (!pausado && !sostenido && visible && !document.hidden && items.length > 1) {
        acc += dt;
        lis[actual]?.style.setProperty('--sp', Math.min(1, acc / DUR).toFixed(4));
        if (acc >= DUR) ir(actual + 1);
      }
      requestAnimationFrame(tick);
    };
    svc.hidden = false;
    ir(0);
    if (!reduce.matches) requestAnimationFrame(tick);
  }

  /* ---------- Índice: filas con miniatura que sigue al cursor ---------- */
  const rows = document.querySelector('[data-rows]');
  if (rows && reales.length) {
    const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
    rows.innerHTML = reales.map((p, i) => {
      const meta = [p.tipo, p.ubicacion].filter(lleno).join(' · ');
      let fin = '';
      if (p.estado === 'en proceso' && Number.isFinite(p.avance)) fin = `<span class="row__bar" role="img" aria-label="Avance de obra ${clamp(p.avance, 0, 100)} %"><i style="--av:${clamp(p.avance, 0, 100)}%"></i></span>`;
      else if (lleno(p.anio)) fin = esc(p.anio);
      else if (lleno(p.estado)) fin = esc(cap(p.estado));
      return `<li data-reveal style="--i:${i}" data-slug="${esc(p.slug)}" data-estado="${esc(p.estado || '')}"><a class="row" href="proyecto.html?p=${encodeURIComponent(p.slug)}"><span class="row__num">${pad(i + 1)}</span><span class="row__name">${esc(p.nombre)}</span><span class="row__meta">${esc(meta)}</span><span class="row__end">${fin}</span><span class="row__go" aria-hidden="true">${NE}</span></a></li>`;
    }).join('');

    // Estado de obra: solo si al menos dos proyectos lo tienen y hay dos valores distintos
    const statesEl = document.querySelector('[data-states]');
    const conEstado = reales.filter((p) => lleno(p.estado));
    const estados = [...new Set(conEstado.map((p) => p.estado))];
    if (statesEl && conEstado.length >= 2 && estados.length >= 2) {
      const nombreEstado = (s) => (s === 'en proceso' ? 'En proceso' : s === 'terminado' ? 'Terminados' : cap(s));
      statesEl.innerHTML = [['', 'Todos', reales.length], ...estados.map((s) => [s, nombreEstado(s), conEstado.filter((p) => p.estado === s).length])]
        .map(([v, l, n]) => `<button class="state" type="button" data-v="${esc(v)}" aria-pressed="${v === ''}">${esc(l)} <span class="state__n">(${pad(n)})</span></button>`).join('');
      statesEl.hidden = false;
      statesEl.addEventListener('click', (e) => {
        const b = e.target.closest('.state'); if (!b) return;
        statesEl.querySelectorAll('.state').forEach((s) => s.setAttribute('aria-pressed', String(s === b)));
        rows.querySelectorAll('li').forEach((li) => { li.hidden = !!b.dataset.v && li.dataset.estado !== b.dataset.v; li.classList.add('is-in'); });
      });
    }

    const fol = document.querySelector('[data-follower]');
    if (fol && finePointer.matches && !reduce.matches) {
      const img = fol.querySelector('img');
      let tx = 0, ty = 0, x = 0, y = 0, rot = 0, on = false, raf = 0;
      const mover = () => {
        const nx = x + (tx - x) * 0.12, ny = y + (ty - y) * 0.12;
        rot += (clamp((nx - x) * 0.5, -3, 3) - rot) * 0.15;
        x = nx; y = ny;
        fol.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
        raf = on || Math.abs(tx - x) > 0.5 || Math.abs(ty - y) > 0.5 ? requestAnimationFrame(mover) : 0;
      };
      rows.addEventListener('pointerover', (e) => {
        if (e.pointerType !== 'mouse') return;
        const a = e.target.closest('.row'); if (!a) return;
        const p = reales.find((q) => q.slug === a.parentElement.dataset.slug), c = portadaDe(p);
        if (!c) { fol.classList.remove('is-on'); return; }
        if (img.dataset.src !== c.src) { img.dataset.src = c.src; if (c.srcset) { img.srcset = c.srcset; img.sizes = '22rem'; } img.src = c.src; }
        tx = e.clientX; ty = e.clientY;
        if (!on) { x = tx; y = ty; }
        on = true; fol.classList.add('is-on');
        if (!raf) raf = requestAnimationFrame(mover);
      });
      rows.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; });
      rows.addEventListener('pointerleave', () => { on = false; fol.classList.remove('is-on'); });
      addEventListener('scroll', () => { if (on && !rows.matches(':hover')) { on = false; fol.classList.remove('is-on'); } }, { passive: true });
    }
  }

  /* ---------- Píldora: número y nombre de la sección actual ---------- */
  const pillNum = document.querySelector('[data-pill-num]'), pillName = document.querySelector('[data-pill-name]');
  const secciones = [...document.querySelectorAll('[data-section]')].filter((s) => !s.hidden);
  if (pillNum && pillName && secciones.length && 'IntersectionObserver' in window) {
    let actual = -1;
    const poner = (i) => {
      if (i < 0 || i === actual) return;
      actual = i;
      const sec = secciones[i], nombre = sec.dataset.section;
      pillNum.textContent = pad(i + 1);
      const viejo = pillName.querySelector('.pill__label:not(.is-out)');
      if (!viejo || viejo.textContent !== nombre) {
        if (reduce.matches || !viejo) pillName.innerHTML = `<span class="pill__label">${esc(nombre)}</span>`;
        else {
          viejo.classList.remove('is-in'); viejo.classList.add('is-out');
          const nuevo = document.createElement('span');
          nuevo.className = 'pill__label is-in'; nuevo.textContent = nombre;
          pillName.append(nuevo);
          setTimeout(() => viejo.remove(), 600);
        }
      }
      document.querySelectorAll('[data-menu-links] a').forEach((a) => {
        const h = a.getAttribute('href') || '';
        if (sec.id && h.endsWith('#' + sec.id)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    const io = new IntersectionObserver((es) => {
      const visibles = es.filter((e) => e.isIntersecting);
      if (visibles.length) poner(secciones.indexOf(visibles[visibles.length - 1].target));
    }, { rootMargin: '-48% 0px -51% 0px' });
    secciones.forEach((s) => io.observe(s));
  }

  observarRevelados();
})();
