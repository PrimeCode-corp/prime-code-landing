// "Almita" de la landing: una esfera de luz que nace en el cabello de la modelo y viaja
// por la página con el scroll. Marcado en src/components/ui/HiloRecorrido.astro.
//
// Tramo actual (Hero → Nosotros):
//   1. Fusión: al empezar a bajar, la página no se desplaza (Header y Hero quedan fijos en el
//      "escenario" de index.astro) y el scroll solo reúne las luces del cabello visibles en el espacio
//      oscuro entre la oreja y "Sistemas hechos a medida", hasta formar la esfera (el Hero escucha
//      `hilo:fusion` con el progreso 0–1 y el punto de reunión en coordenadas de la foto). La esfera
//      nace con la primera luz que llega y termina de formarse con la última (`hilo:reunido`).
//      Recién entonces el scroll desplaza la página.
//   2. Con el Hero todavía fijo, baja por la zona oscura entre el cuello de la modelo y la tarjeta
//      "Confían en nosotros" y cruza el borde inferior del Hero. Recién entonces la página se desplaza.
//   3. Entra a Nosotros cruzando por el medio del párrafo.
//   4. Se "sienta" sobre la línea de "Conoce más".
//
// · La ruta es una curva suave por las anclas (data-hilo="…"), medidas en coordenadas del documento
//   sin transformaciones (offsetTop/offsetLeft). Se recalcula al cambiar el tamaño y al cargar
//   fuentes e imágenes.
// · Un timeline con ScrollTrigger (scrub) avanza la esfera: cada punto se alcanza con el scroll en el
//   que queda a la altura `foco` de la pantalla. Si el usuario sube, la esfera retrocede.
// · Solo escritorio (≥ 1024px) por ahora. Con prefers-reduced-motion no se muestra.

// ── Ajustes ─────────────────────────────────────────────────────────────────
const AJUSTES = {
  hiloInicio: 'hilo-21', //  ruta de hilos-cabello.svg de referencia para el punto de reunión (su final)
  reunion: 0.55, //          punto de reunión: fracción del camino entre ese final y "a medida"
  anchoFoto: 1252, //        ancho del viewBox de hilos-cabello.svg
  radioCuerpo: 11, //        radio del cuerpo de la esfera (px); debe coincidir con HiloRecorrido.astro
  foco: 0.6, //              altura de la pantalla a la que viaja la esfera (0 arriba, 1 abajo)
  scrollMinimo: 0.35, //     px de scroll mínimos por px de recorrido
  cruce: 0.85, //            fracción del tramo de bajada (Hero fijo) en que el fantasma cruza el borde del Hero
  scrub: 1.6, //             inercia: segundos que tarda la esfera en alcanzar al scroll
  giroCola: 0.08, //         rapidez con que el rabito gira al cambiar de dirección (0–1 por cuadro)
  escritorio: 1024, //       desde este ancho se muestra la esfera
  espera: 200, //            ms de espera antes de recalcular tras un cambio de tamaño
};
type Punto = { x: number; y: number };
type Caja = { x: number; y: number; w: number; h: number; r: number; b: number; cx: number; cy: number };

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Caja de un elemento en coordenadas del documento, sin transformaciones CSS. */
function caja(el: Element): Caja {
  const base = el as HTMLElement;
  let x = 0;
  let y = 0;
  let e: HTMLElement | null = base;
  while (e) {
    x += e.offsetLeft;
    y += e.offsetTop;
    const padre = e.offsetParent as HTMLElement | null;
    if (padre) {
      x += padre.clientLeft;
      y += padre.clientTop;
    }
    e = padre;
  }
  const w = base.offsetWidth;
  const h = base.offsetHeight;
  return { x, y, w, h, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2 };
}

const ancla = (nombre: string) => document.querySelector<HTMLElement>(`[data-hilo="${nombre}"]`);
const todos = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];

/**
 * Curva suave que pasa por los puntos: Catmull-Rom centrípeta (no se pasa de largo en las curvas ni
 * forma lazos) convertida a Bézier cúbica.
 */
function rutaSuave(pts: Punto[]) {
  const limpios = pts.filter((p, i) => i === 0 || Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 0.5);
  const q = [limpios[0], ...limpios, limpios[limpios.length - 1]];
  const dist = (a: Punto, b: Punto) => Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y)); // alfa = 0.5
  const control = (a: Punto, b: Punto, c: Punto, da: number, db: number) =>
    da < 1e-6
      ? b
      : {
          x: (da * da * c.x - db * db * a.x + (2 * da * da + 3 * da * db + db * db) * b.x) / (3 * da * (da + db)),
          y: (da * da * c.y - db * db * a.y + (2 * da * da + 3 * da * db + db * db) * b.y) / (3 * da * (da + db)),
        };
  let d = `M${limpios[0].x} ${limpios[0].y}`;
  for (let i = 1; i < q.length - 2; i++) {
    const [p0, p1, p2, p3] = [q[i - 1], q[i], q[i + 1], q[i + 2]];
    const [d1, d2, d3] = [dist(p0, p1), dist(p1, p2), dist(p2, p3)];
    const c1 = control(p0, p1, p2, d1, d2);
    const c2 = control(p3, p2, p1, d3, d2);
    d += ` C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`;
  }
  return d;
}

/** Caja de un elemento relativa a un ancestro posicionado (sin transformaciones). */
function cajaEn(el: Element, raiz: HTMLElement): Caja {
  const base = el as HTMLElement;
  let x = 0;
  let y = 0;
  let e: HTMLElement | null = base;
  while (e && e !== raiz) {
    x += e.offsetLeft;
    y += e.offsetTop;
    e = e.offsetParent as HTMLElement | null;
  }
  const w = base.offsetWidth;
  const h = base.offsetHeight;
  return { x, y, w, h, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2 };
}

const mover = (k: Caja, dy: number): Caja => ({ ...k, y: k.y + dy, b: k.b + dy, cy: k.cy + dy });

/**
 * Puntos del tramo Hero → "Conoce más". Null si falta alguna ancla.
 * `soltado`: posición vertical del Hero en el documento cuando termina la fusión y se suelta.
 */
function recorrido(soltado: number) {
  const hero = document.getElementById('inicio');
  const retrato = ancla('hero-retrato');
  const hiloCabello = retrato?.querySelector<SVGPathElement>(`#${AJUSTES.hiloInicio}`);
  const confian = ancla('hero-confian');
  const titulo = ancla('hero-titulo');
  const parrafo = ancla('nosotros-parrafo');
  const conoce = ancla('nosotros-conoce');
  if (!hero || !retrato || !hiloCabello || !confian || !titulo || !parrafo || !conoce) return null;

  // Lo del Hero se mide relativo a él y se ubica donde queda al soltarse (está fijo durante la fusión).
  const enHero = (el: Element) => mover(cajaEn(el, hero), soltado);

  // 1. Reunión: en el espacio oscuro entre el final del hilo de referencia (detrás de la oreja) y el
  //    texto "Sistemas hechos a medida", a la altura del lóbulo.
  const foto = enHero(retrato);
  const escala = foto.w / AJUSTES.anchoFoto;
  const pc = hiloCabello.getPointAtLength(hiloCabello.getTotalLength());
  const oreja = { x: foto.x + pc.x * escala, y: foto.y + pc.y * escala };
  // Borde izquierdo de la última línea ("a medida"), relativo al bloque: no le afectan las animaciones.
  // Se mide desde el último <br> hasta el final (la línea puede tener letras de neón en <span>).
  const saltos = titulo.querySelectorAll('br');
  let xTexto = enHero(titulo).x;
  if (saltos.length) {
    const rango = document.createRange();
    rango.setStartAfter(saltos[saltos.length - 1]);
    rango.setEnd(titulo, titulo.childNodes.length);
    xTexto += rango.getBoundingClientRect().left - titulo.getBoundingClientRect().left;
  }
  const nacimiento = { x: oreja.x + (xTexto - oreja.x) * AJUSTES.reunion, y: oreja.y };
  const enFoto = { x: (nacimiento.x - foto.x) / escala, y: (nacimiento.y - foto.y) / escala };

  // 2. Baja casi recta, inclinándose a la derecha, y sale del Hero a la izquierda de "Confían en nosotros".
  const h = { b: soltado + hero.offsetHeight };
  const c = enHero(confian);
  const haciaTarjeta = (f: number) => nacimiento.x + (c.x - nacimiento.x) * f;

  // 3. Por el medio del párrafo.  4. Sentada sobre la línea de "Conoce más".
  const p = caja(parrafo);
  const xParrafo = p.x + p.w * 0.6;
  const linea = caja(conoce);
  const sentada = { x: linea.cx, y: linea.cy - AJUSTES.radioCuerpo };

  return {
    puntos: [
      nacimiento,
      { x: haciaTarjeta(0.42), y: nacimiento.y + (h.b - nacimiento.y) * 0.45 },
      { x: haciaTarjeta(0.6), y: h.b },
      { x: xParrafo, y: p.cy },
      { x: linea.cx + (xParrafo - linea.cx) * 0.25, y: (p.b + linea.y) / 2 },
      sentada,
    ] as Punto[],
    salidaHero: 2, // índice del punto en el borde inferior del Hero
    reunionEnFoto: enFoto,
  };
}

async function iniciar() {
  const svg = document.querySelector<SVGSVGElement>('[data-hilo-svg]');
  const capaEstela = svg?.querySelector<SVGGElement>('[data-hilo-estela]');
  const chispa = svg?.querySelector<SVGGElement>('[data-hilo-chispa]');
  const nucleo = svg?.querySelector<SVGGElement>('[data-hilo-nucleo]');
  const rabito = svg?.querySelector<SVGGElement>('[data-hilo-cola]');
  const escenario = document.querySelector<HTMLElement>('[data-hilo-escenario]');
  const escena = document.querySelector<HTMLElement>('[data-hilo-escena]');
  if (!svg || !capaEstela || !chispa || !nucleo || !rabito || !escenario || !escena) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  gsap.registerPlugin(ScrollTrigger);

  // Cuánto de la esfera ya se formó (lo informa el Hero a medida que llegan las luces del cabello).
  let reunido = 0;
  window.addEventListener('hilo:reunido', (e) => (reunido = (e as CustomEvent<number>).detail));

  let ultimaFusion = -1;
  let reunion = { x: 0, y: 0 };
  const avisarFusion = (progreso: number) => {
    const valor = Math.round(progreso * 1000) / 1000;
    if (valor === ultimaFusion) return;
    ultimaFusion = valor;
    window.dispatchEvent(new CustomEvent('hilo:fusion', { detail: { progreso: valor, punto: reunion } }));
  };

  let disparador: { kill(): void } | null = null;
  let timeline: gsap.core.Timeline | null = null;
  let alCuadro: (() => void) | null = null;
  let yaConstruida = false;

  function construir() {
    disparador?.kill();
    timeline?.kill();
    if (alCuadro) gsap.ticker.remove(alCuadro);
    capaEstela!.replaceChildren();
    svg!.setAttribute('width', '0');
    svg!.setAttribute('height', '0');

    // El escenario fijo del Hero (y su espacio de scroll) solo existe con la esfera activa.
    const activa = window.innerWidth >= AJUSTES.escritorio;
    // Con el Hero fijo, la página se ve "arriba" aunque el scroll esté más abajo: al recargar, el
    // navegador volvería a esa posición y las luces ya estarían fundidas. Se empieza siempre desde arriba
    // (salvo que la dirección apunte a una sección, como #contacto).
    if (activa && 'scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
      if (!yaConstruida && !location.hash) window.scrollTo(0, 0);
    }
    yaConstruida = true;
    if (activa) document.documentElement.dataset.hiloFusion = 'si';
    else delete document.documentElement.dataset.hiloFusion;
    // Scroll con el Hero fijo: primero la fusión y luego la bajada del fantasma hasta salir del Hero.
    const scrollFusion = activa ? (document.querySelector<HTMLElement>('[data-hilo-espacio-fusion]')?.offsetHeight ?? 0) : 0;
    const scrollFijo = activa ? escenario!.offsetHeight - escena!.offsetHeight : 0;
    const scrollBajada = scrollFijo - scrollFusion;
    const soltado = caja(escenario!).y + scrollFijo;
    const datos = activa ? recorrido(soltado) : null;
    if (!datos) {
      delete document.documentElement.dataset.hiloFusion;
      svg!.classList.add('hidden');
      avisarFusion(0);
      return;
    }
    svg!.classList.remove('hidden');
    reunion = datos.reunionEnFoto;

    const vh = window.innerHeight;
    const altoDoc = document.documentElement.scrollHeight;
    svg!.setAttribute('width', String(document.documentElement.clientWidth));
    svg!.setAttribute('height', String(altoDoc));

    // Ruta y muestras a lo largo de ella.
    const ruta = document.createElementNS(SVG_NS, 'path');
    ruta.setAttribute('d', rutaSuave(datos.puntos));
    ruta.setAttribute('class', 'fill-none stroke-none');
    capaEstela!.append(ruta);
    const total = ruta.getTotalLength();
    const muestras: (Punto & { L: number })[] = [];
    for (let L = 0; L < total; L += 4) {
      const p = ruta.getPointAtLength(L);
      muestras.push({ x: p.x, y: p.y, L });
    }
    const ultimo = ruta.getPointAtLength(total);
    muestras.push({ x: ultimo.x, y: ultimo.y, L: total });

    // Largo de la ruta en cada punto (búsqueda hacia adelante).
    const largos: number[] = [];
    let desde = 0;
    for (const p of datos.puntos) {
      let mejor = desde;
      let dist = Infinity;
      for (let i = desde; i < muestras.length; i++) {
        const dd = Math.hypot(muestras[i].x - p.x, muestras[i].y - p.y);
        if (dd < dist) {
          dist = dd;
          mejor = i;
        }
        if (dd > dist + 400) break;
      }
      largos.push(muestras[mejor].L);
      desde = mejor;
    }
    largos[0] = 0;
    largos[largos.length - 1] = total;

    // Tiempo (px de scroll) en que la esfera llega a cada punto; antes, la fusión.
    const maxScroll = Math.max(1, altoDoc - vh);
    // Dentro del Hero (fijo) el tiempo se reparte en la bajada según la distancia; el borde se cruza en
    // `cruce` y el resto del recorrido sigue al scroll normal, una vez que la página se suelta.
    const borde = datos.salidaHero;
    const tiempos: number[] = [scrollFusion];
    for (let i = 1; i < datos.puntos.length; i++) {
      if (i <= borde) {
        tiempos.push(scrollFusion + scrollBajada * AJUSTES.cruce * (largos[i] / largos[borde]));
        continue;
      }
      const minimo = tiempos[i - 1] + (largos[i] - largos[i - 1]) * AJUSTES.scrollMinimo;
      tiempos.push(Math.max(minimo, scrollFijo + 1, datos.puntos[i].y - vh * AJUSTES.foco));
    }
    // Si el recorrido no cabe en el scroll disponible, se comprime lo que viene después del Hero.
    const ultimo2 = tiempos[tiempos.length - 1];
    const ajuste = ultimo2 > maxScroll ? (maxScroll - scrollFijo) / (ultimo2 - scrollFijo) : 1;
    for (let i = borde + 1; i < tiempos.length; i++) tiempos[i] = scrollFijo + (tiempos[i] - scrollFijo) * ajuste;
    const duracion = tiempos[tiempos.length - 1];

    // Color según el fondo: crema sobre zonas oscuras, vino-claro sobre crema.
    // El Hero se toma donde queda al soltarse (durante la fusión está fijo).
    const oscuras = todos('[data-hilo-oscuro]').map((el) =>
      el.id === 'inicio' ? mover(cajaEn(el, el), soltado) : caja(el),
    );
    const esOscuro = (p: Punto) => oscuras.some((k) => p.x >= k.x && p.x <= k.r && p.y >= k.y && p.y <= k.b);

    // Timeline: fusión y luego la posición de la esfera en la ruta, tramo a tramo.
    const avance = { L: 0 };
    const tl = gsap.timeline({ paused: true });
    for (let i = 0; i < largos.length - 1; i++) {
      tl.fromTo(
        avance,
        { L: largos[i] },
        { L: largos[i + 1], duration: Math.max(0.001, tiempos[i + 1] - tiempos[i]), ease: 'none', immediateRender: false },
        tiempos[i],
      );
    }
    timeline = tl;
    disparador = ScrollTrigger.create({ start: 0, end: duracion, scrub: AJUSTES.scrub, animation: tl });

    // En cada cuadro: posición, color, fusión y rabito.
    const estado = { previo: -1, velocidad: 0, sentido: 1, cola: 0, colaVisible: 0 };
    alCuadro = () => {
      const L = avance.L;
      const delta = estado.previo < 0 ? 0 : L - estado.previo;
      estado.previo = L;
      if (Math.abs(delta) > 0.01) estado.sentido = Math.sign(delta);
      estado.velocidad = estado.velocidad * 0.88 + Math.abs(delta) * 0.12;

      const p = ruta.getPointAtLength(L);
      // Mientras el Hero está fijo (fusión y bajada), la esfera se dibuja respecto al Hero fijo.
      const scroll = window.scrollY;
      const fijo = Math.min(0, scroll - scrollFijo);
      chispa!.setAttribute('transform', `translate(${p.x} ${p.y + fijo})`);
      svg!.dataset.tono = esOscuro(p) ? 'oscuro' : 'claro';
      const sentada = L >= total - 1;
      svg!.dataset.sentado = sentada ? 'si' : 'no';

      // Fusión (sigue al scroll real, sin inercia): la esfera crece y las luces se reúnen en ella.
      const progreso = scrollFusion > 0 ? Math.min(1, Math.max(0, scroll / scrollFusion)) : 1;
      // La esfera nace con la primera luz que llega y termina de formarse con la última.
      avisarFusion(progreso);
      const formada = progreso >= 1 ? 1 : reunido;
      nucleo!.setAttribute('transform', `scale(${0.15 + 0.85 * formada})`);
      nucleo!.setAttribute('opacity', String(Math.min(1, formada * 2.5)));

      // Rabito: solo aparece en movimiento, crece con la velocidad y apunta al lado contrario del avance.
      // Quieta (o durante la fusión) se recoge conservando su última dirección.
      const fuerzaCola = progreso < 1 || sentada ? 0 : Math.min(1, Math.max(0, (estado.velocidad - 0.3) / 1.5));
      if (fuerzaCola > 0) {
        const q = ruta.getPointAtLength(Math.max(0, Math.min(total, L + estado.sentido * 12)));
        const objetivoCola = (Math.atan2(-(q.y - p.y), -(q.x - p.x)) * 180) / Math.PI - 90;
        const diferencia = ((((objetivoCola - estado.cola) % 360) + 540) % 360) - 180;
        estado.cola += diferencia * (estado.colaVisible < 0.05 ? 1 : AJUSTES.giroCola);
      }
      estado.colaVisible += (fuerzaCola - estado.colaVisible) * 0.15;
      const f = estado.colaVisible;
      rabito!.setAttribute('opacity', String(Math.min(1, f * 1.5)));
      rabito!.setAttribute('transform', `rotate(${estado.cola}) scale(${0.6 + 0.4 * f} ${f})`);
    };
    gsap.ticker.add(alCuadro);
    alCuadro();
    ScrollTrigger.refresh();
    svg!.dataset.listo = 'si';
  }

  let espera = 0;
  const reconstruir = () => {
    window.clearTimeout(espera);
    espera = window.setTimeout(construir, AJUSTES.espera);
  };

  construir();
  window.addEventListener('resize', reconstruir);
  window.addEventListener('load', reconstruir);
  document.fonts?.ready.then(reconstruir);
  new ResizeObserver(reconstruir).observe(document.body);
}

iniciar();
