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
//   3. Entra a Nosotros mientras la sección sube. Cuando Nosotros llena la pantalla queda fija (el
//      "escenario" de Nosotros en index.astro) y el scroll solo mueve a la esfera:
//      a. Cruza el párrafo en diagonal, de arriba a la derecha hacia abajo a la izquierda, más lento.
//         El párrafo se parte en dos para dejarle un camino: en cada línea, las palabras a la izquierda
//         de la ruta se quedan quietas y las demás se corren a la derecha. Cada línea se abre cuando la
//         esfera se le acerca y se vuelve a juntar cuando ya pasó.
//      b. Baja y rebota sobre "Conoce más": al tocarlo se aplasta un instante y el enlace toma su
//         aspecto de hover (data-hilo-rebote=si) y lo conserva: se rellena de celeste, como "Cotizar" del Hero.
//      c. Sube en curva hacia la derecha hasta el botón celeste de la tarjeta.
//      d. Con el scroll que sigue, la vista se acerca a las dos tarjetas (en la tarjeta oscura, la
//         primera frase sube y la segunda aparece debajo) y, a la vez, la esfera se
//         fracciona en varias luces con estela (como las del cabello en el Hero) que viajan, repartidas en
//         tres rutas que rodean las tarjetas sin pisarlas (por la izquierda y abajo; por arriba y bajando
//         entre las dos; por arriba y la derecha), hasta un nuevo punto de reunión debajo de la tarjeta vino, donde la
//         esfera se vuelve a formar a medida que llegan. Todo ligado al scroll, ida y vuelta.
//      Recién entonces la página vuelve a desplazarse.
//
// · La ruta es una curva suave por las anclas (data-hilo="…"), medidas en coordenadas del documento
//   sin transformaciones (offsetTop/offsetLeft). Se recalcula al cambiar el tamaño y al cargar
//   fuentes e imágenes.
// · Un timeline con ScrollTrigger (scrub) avanza la esfera según el scroll. Si el usuario sube, la
//   esfera retrocede.
// · Solo escritorio (≥ 1024px) por ahora. Con prefers-reduced-motion no se muestra.

// ── Ajustes ─────────────────────────────────────────────────────────────────
const AJUSTES = {
  hiloInicio: 'hilo-21', //  ruta de hilos-cabello.svg de referencia para el punto de reunión (su final)
  reunion: 0.55, //          punto de reunión: fracción del camino entre ese final y "a medida"
  anchoFoto: 1252, //        ancho del viewBox de hilos-cabello.svg
  radioCuerpo: 11, //        radio del cuerpo de la esfera (px); debe coincidir con HiloRecorrido.astro
  cruce: 0.85, //            fracción del tramo de bajada (Hero fijo) en que el fantasma cruza el borde del Hero
  scrub: 1.6, //             inercia: segundos que tarda la esfera en alcanzar al scroll
  camino: 38, //             espacio libre que el párrafo deja a cada lado de la ruta de la esfera (px, en horizontal)
  caminoApretar: 0.4, //     fracción de cada espacio entre palabras que puede cerrarse para absorber el corrimiento (0 = todo lo que se corre se corre igual)
  llegada: 0.12, //          fracción de pantalla antes de que Nosotros quede fija en que la esfera llega a la primera línea
  lento: 3, //               cuántas veces más scroll por px necesita la esfera al cruzar el párrafo (1 = sin frenar)
  finNosotros: 0.33, //       fracción del scroll con Nosotros fija en que la esfera termina su recorrido
  finZoom: 0.525, //          fracción del scroll con Nosotros fija en que termina el acercamiento a las tarjetas
  finLuces: 0.97, //         fracción del scroll con Nosotros fija en que las luces terminan de reunirse (más lejos de finNosotros = viaje más lento)
  scrubZoom: 0.8, //         inercia del acercamiento: segundos que tarda en alcanzar al scroll
  llegadaFinal: 8, //        px de ruta antes del final desde los que la esfera ya puede fraccionarse (la inercia hace lento el último tramo)
  fragmentos: 8, //          luces en que se fracciona la esfera
  fraccion: 0.14, //         fracción del tramo final en que la esfera se deshace en luces
  reunionFinal: 0.2, //      nuevo punto de reunión: cuánto por debajo de las tarjetas (fracción del alto de una tarjeta)
  reunionFinalX: 0.61, //    y a qué altura del ancho de la última tarjeta (0 = su borde izquierdo, 1 = el derecho); se ajusta a la línea vertical más cercana de la cuadrícula de Clientes
  primeraFinal: 0.6, //      fracción del tramo final en que llega la primera luz (la esfera empieza a formarse de nuevo)
  ultimaFinal: 0.95, //      fracción del tramo final en que llega la última
  retrasoFinal: 0.1, //      retraso máximo de salida de cada luz (fracción del tramo final)
  rodeo: 0.12, //            separación entre las rutas de las luces y las tarjetas (fracción del alto de una tarjeta)
  balanceoFinal: [4, 44], // cuánto se abre cada luz hacia afuera de su ruta, alejándose de las tarjetas (px)
  balanceoEntre: [1, 6], //  vaivén de las luces que pasan entre las dos tarjetas (px; el paso es angosto)
  ondasFinal: [0.6, 1.6], // cuántas ondas hace cada luz en su camino
  radioFinal: 27, //        tamaño de cada luz: escala respecto a la esfera (que mide 48)
  colaFinal: 280, //         largo de cada luz, del frente a la punta de la cola, en esa misma escala
  tramosFinal: 22, //        puntos con que se arma el cuerpo de cada luz sobre su trayectoria (más = curvas más suaves)
  fraseGrande: 1.4, //       cuánto más grande se ve al inicio la primera frase de la tarjeta oscura (su ancho está limitado al 70 % en Nosotros.astro para que quepa)
  margenZoom: 0.07, //       aire alrededor de las tarjetas al acercar la vista (fracción del ancho de pantalla)
  zoomMaximo: 1.9, //        tope de ampliación al acercar la vista
  aplastado: 9, //           px de ruta, antes y después del rebote, en que la esfera se ve aplastada
  caminoAdelante: 40, //     px de ruta por delante de la esfera en que el camino ya está abierto del todo
  caminoAtras: 30, //        px de ruta por detrás de la esfera en que sigue abierto del todo
  caminoSuave: 90, //        px de ruta en que cada línea termina de abrirse (por delante) o de cerrarse (por detrás)
  giroCola: 0.08, //         rapidez con que el rabito gira al cambiar de dirección (0–1 por cuadro)
  caidaInicio: 0.1, //       caída libre en Clientes: altura de la pantalla (fracción, desde arriba) a la que la esfera acompaña el scroll y desde la que cae
  caidaDuracion: 0.95, //    segundos que dura la caída hasta el botón "Cotizar"
  caidaBote: 22, //          px que rebota al posarse
  salvaInicio: 0.5, //      en qué punto de la caída (0-1) el botón "Cotizar" sale a recibir a la esfera
  salvaDuracion: 0.46, //    cuánto tarda en llegar (fracción de la caída): con 0.5 + 0.46 llega justo antes que la esfera
  confiaGrande: 1.85, //     cuánto más grande se ve "Confía en nosotros." hasta que la esfera se posa
  esperaMaxima: 2500, //     ms que, como mucho, se retiene la página en Clientes esperando a que la esfera termine de formarse
  caidaSobre: 12, //         px por encima del borde superior del botón en que queda el centro de la esfera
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

type Palabra = { el: HTMLElement; x: number; y: number; izq: number; der: number; corrimiento: number; L: number; movida: boolean };

/**
 * Separa el párrafo en palabras (una vez) para poder correrlas al paso de la esfera; el texto
 * justificado se conserva. Para lectores de pantalla se deja una copia del texto completo y la versión
 * en palabras se oculta.
 */
function separarPalabras(parrafo: HTMLElement) {
  if (!parrafo.dataset.hiloPalabras) {
    const texto = (parrafo.textContent ?? '').replace(/\s+/g, ' ').trim();
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.append(...parrafo.childNodes);
    const nodos: Text[] = [];
    const paseo = document.createTreeWalker(visible, NodeFilter.SHOW_TEXT);
    while (paseo.nextNode()) nodos.push(paseo.currentNode as Text);
    nodos.forEach((nodo, i) => {
      let contenido = (nodo.textContent ?? '').replace(/\s+/g, ' ');
      if (i === 0) contenido = contenido.trimStart();
      if (i === nodos.length - 1) contenido = contenido.trimEnd();
      const partes = document.createDocumentFragment();
      for (const parte of contenido.split(/( )/)) {
        if (!parte) continue;
        if (parte === ' ') {
          partes.append(' ');
          continue;
        }
        const palabra = document.createElement('span');
        palabra.className = 'inline-block';
        palabra.dataset.hiloPalabra = '';
        palabra.textContent = parte;
        partes.append(palabra);
      }
      nodo.replaceWith(partes);
    });
    const lectura = document.createElement('span');
    lectura.className = 'sr-only';
    lectura.textContent = texto;
    parrafo.append(lectura, visible);
    parrafo.dataset.hiloPalabras = 'si';
  }
  return [...parrafo.querySelectorAll<HTMLElement>('[data-hilo-palabra]')];
}

/** Caja de cada palabra en coordenadas del documento, medida con las palabras en su lugar. */
function medirPalabras(parrafo: HTMLElement, base: Caja): Palabra[] {
  const palabras = separarPalabras(parrafo);
  palabras.forEach((el) => el.style.removeProperty('transform'));
  const marco = parrafo.getBoundingClientRect();
  return palabras.map((el) => {
    const r = el.getBoundingClientRect();
    const izq = base.x + r.left - marco.left;
    return { el, x: izq + r.width / 2, y: base.y + r.top - marco.top + r.height / 2, izq, der: izq + r.width, corrimiento: 0, L: 0, movida: false };
  });
}

const mover = (k: Caja, dy: number): Caja => ({ ...k, y: k.y + dy, b: k.b + dy, cy: k.cy + dy });

/**
 * Puntos del recorrido Hero → Nosotros. Null si falta alguna ancla.
 * `soltado`: posición vertical del Hero en el documento cuando termina la fusión y se suelta.
 * `inicioNosotros`: posición vertical de Nosotros en el documento antes de quedar fija.
 */
function recorrido(soltado: number, inicioNosotros: number) {
  const hero = document.getElementById('inicio');
  const retrato = ancla('hero-retrato');
  const hiloCabello = retrato?.querySelector<SVGPathElement>(`#${AJUSTES.hiloInicio}`);
  const confian = ancla('hero-confian');
  const titulo = ancla('hero-titulo');
  const parrafo = ancla('nosotros-parrafo');
  const nosotros = document.getElementById('nosotros');
  const boton = ancla('nosotros-boton');
  const textoBoton = ancla('nosotros-conoce-texto');
  const enlace = boton?.closest<HTMLElement>('[data-hilo-boton]');
  const botonTarjeta = ancla('nosotros-tarjeta')?.querySelector<HTMLElement>('a');
  if (!hero || !retrato || !hiloCabello || !confian || !titulo || !parrafo) return null;
  if (!nosotros || !boton || !textoBoton || !enlace || !botonTarjeta) return null;

  // Lo del Hero se mide relativo a él y se ubica donde queda al soltarse (está fijo durante la fusión).
  const enHero = (el: Element) => mover(cajaEn(el, hero), soltado);

  // 1. Reunión: en el espacio oscuro entre el final del hilo de referencia (detrás de la oreja) y el
  //    texto "Sistemas hechos a medida", a la altura del lóbulo.
  const foto = enHero(retrato);
  const escala = foto.w / AJUSTES.anchoFoto;
  const pc = hiloCabello.getPointAtLength(hiloCabello.getTotalLength());
  const oreja = { x: foto.x + pc.x * escala, y: foto.y + pc.y * escala };
  // Borde izquierdo de la última línea ("a medida"), relativo al bloque: no le afectan las animaciones.
  const textos = [...titulo.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
  let xTexto = enHero(titulo).x;
  if (textos.length) {
    const rango = document.createRange();
    rango.selectNodeContents(textos[textos.length - 1]);
    xTexto += rango.getBoundingClientRect().left - titulo.getBoundingClientRect().left;
  }
  const nacimiento = { x: oreja.x + (xTexto - oreja.x) * AJUSTES.reunion, y: oreja.y };
  const enFoto = { x: (nacimiento.x - foto.x) / escala, y: (nacimiento.y - foto.y) / escala };

  // 2. Baja casi recta, inclinándose a la derecha, y sale del Hero a la izquierda de "Confían en nosotros".
  const h = { b: soltado + hero.offsetHeight };
  const c = enHero(confian);
  const haciaTarjeta = (f: number) => nacimiento.x + (c.x - nacimiento.x) * f;

  // Lo de Nosotros se mide relativo a la sección (queda fija durante su secuencia) y se ubica donde
  // está antes de fijarse.
  const enNosotros = (el: Element) => mover(cajaEn(el, nosotros), inicioNosotros);

  // 3a. Cruza el párrafo en diagonal: entra por la primera línea, pasado el centro, y sale por la última,
  //     más a la izquierda.
  const p = enNosotros(parrafo);
  const palabras = medirPalabras(parrafo, p);
  // 3b. Baja y rebota sobre el texto "Conoce más".
  const b = enNosotros(boton);
  const rebote = { x: enNosotros(textoBoton).cx, y: b.y - AJUSTES.radioCuerpo };
  const hueco = rebote.y - p.b;
  // 3c. Sube en curva hacia la derecha y termina a la izquierda del botón celeste de la tarjeta.
  const t = enNosotros(botonTarjeta);
  // Cuadro al que se acerca la vista tras el estallido: las tarjetas, en coordenadas de la sección.
  const tarjetas = [...nosotros.querySelectorAll<HTMLElement>(':scope > div > [data-hilo-oscuro]')].map((el) => cajaEn(el, nosotros));
  const fin = { x: t.x - t.w * 1.3, y: t.cy };
  const hacia = (fx: number, fy: number) => ({ x: rebote.x + (fin.x - rebote.x) * fx, y: rebote.y + (fin.y - rebote.y) * fy });

  // La ruta tiene dos curvas que se unen en punta en el rebote.
  const bajada: Punto[] = [
    nacimiento,
    { x: haciaTarjeta(0.42), y: nacimiento.y + (h.b - nacimiento.y) * 0.45 },
    { x: haciaTarjeta(0.6), y: h.b },
    { x: p.x + p.w * 0.55, y: p.y + p.h * 0.12 },
    { x: p.x + p.w * 0.4, y: p.b - p.h * 0.12 },
    { x: p.x + p.w * 0.28, y: p.b + hueco * 0.24 },
    { x: p.x + p.w * 0.2, y: p.b + hueco * 0.58 },
    rebote,
  ];
  const subida: Punto[] = [rebote, hacia(0.13, 0.38), hacia(0.33, 0.76), hacia(0.58, 0.98), fin];

  return {
    puntos: [...bajada, ...subida.slice(1)],
    trazo: rutaSuave(bajada) + rutaSuave(subida).replace(/^M[^C]*/, ' '),
    palabras,
    enlace,
    nosotros,
    tarjetas,
    oscurasNosotros: [...nosotros.querySelectorAll<HTMLElement>('[data-hilo-oscuro]')].map(enNosotros),
    salidaHero: 2, // índice del punto en el borde inferior del Hero
    cruceParrafo: [3, 4], // índices de los puntos en la primera y la última línea del párrafo
    rebote: bajada.length - 1, // índice del punto de rebote
    reunionEnFoto: enFoto,
    escalaFoto: escala, // px por unidad de la foto del Hero
  };
}

async function iniciar() {
  const svg = document.querySelector<SVGSVGElement>('[data-hilo-svg]');
  const capaEstela = svg?.querySelector<SVGGElement>('[data-hilo-estela]');
  const chispa = svg?.querySelector<SVGGElement>('[data-hilo-chispa]');
  const nucleo = svg?.querySelector<SVGGElement>('[data-hilo-nucleo]');
  const rabito = svg?.querySelector<SVGGElement>('[data-hilo-cola]');
  const estallido = svg?.querySelector<SVGGElement>('[data-hilo-estallido]');
  const capaFragmentos = svg?.querySelector<SVGGElement>('[data-hilo-fragmentos]');
  const escenario = document.querySelector<HTMLElement>('[data-hilo-escenario]');
  const escena = document.querySelector<HTMLElement>('[data-hilo-escena]');
  const escenarioNosotros = document.querySelector<HTMLElement>('[data-hilo-escenario-nosotros]');
  const espacioNosotros = document.querySelector<HTMLElement>('[data-hilo-espacio-nosotros]');
  if (!svg || !capaEstela || !chispa || !nucleo || !rabito || !estallido || !capaFragmentos || !escenario || !escena) return;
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
  let ampliada: HTMLElement | null = null;
  let zoom: gsap.core.Timeline | null = null;


  let alCuadro: (() => void) | null = null;
  let caidaLibre: gsap.core.Timeline | null = null;
  // Bloqueo del scroll durante la caída libre: mientras dura, se ignoran rueda, toque y teclas de
  // desplazamiento. Se suelta al posarse la esfera.
  let bloqueado = false;
  const TECLAS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ']);
  // Momento del último gesto de desplazamiento del usuario (rueda, toque o teclas). Sirve para distinguir
  // su scroll del de un enlace del menú, que no debe quedar detenido en Clientes.
  let ultimoGesto = -1e9;
  const frenar = (e: Event) => {
    if (e instanceof KeyboardEvent && !TECLAS.has(e.key)) return;
    ultimoGesto = performance.now();
    if (bloqueado) e.preventDefault();
  };
  window.addEventListener('wheel', frenar, { passive: false });
  window.addEventListener('touchmove', frenar, { passive: false });
  window.addEventListener('keydown', frenar);
  const soltar = () => {
    bloqueado = false;
  };
  let yaConstruida = false;

  function construir() {
    disparador?.kill();
    timeline?.kill();
    // El acercamiento se deshace antes de medir (la sección ampliada falsearía las medidas).
    zoom?.kill();
    zoom = null;
    caidaLibre?.kill();
    caidaLibre = null;
    gsap.set('[data-hilo-confia], [data-hilo-confia-resto]', { clearProps: 'transform,transformOrigin,opacity,visibility' });
    soltar();
    capaFragmentos!.replaceChildren();
    if (ampliada) {
      gsap.set(ampliada, { clearProps: 'transform,transformOrigin' });
      gsap.set(ampliada.querySelectorAll('[data-hilo-frase-inicio], [data-hilo-frase-resto]'), { clearProps: 'transform,transformOrigin,opacity,visibility' });
    }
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
    // Nosotros: dónde empieza en el documento y cuánto scroll queda fija (su secuencia).
    const inicioNosotros = escenarioNosotros ? caja(escenarioNosotros).y : 0;
    const scrollNosotros = activa ? (espacioNosotros?.offsetHeight ?? 0) : 0;
    const datos = activa && escenarioNosotros ? recorrido(soltado, inicioNosotros) : null;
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
    ruta.setAttribute('d', datos.trazo);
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
    // Dentro del Hero (fijo) el tiempo se reparte en la bajada según la distancia y el borde se cruza en
    // `cruce`. Luego la página se desplaza hasta que Nosotros queda fija: ahí la esfera llega a la primera
    // línea del párrafo. Con Nosotros fija, el scroll se reparte según la distancia (el párrafo pesa `lento`).
    const borde = datos.salidaHero;
    const [entra, sale] = datos.cruceParrafo;
    const peso = (i: number) => (largos[i] - largos[i - 1]) * (i === sale ? AJUSTES.lento : 1);
    let pesoTotal = 0;
    for (let i = entra + 1; i < datos.puntos.length; i++) pesoTotal += peso(i);
    const tiempos: number[] = [scrollFusion];
    for (let i = 1; i < datos.puntos.length; i++) {
      if (i <= borde) tiempos.push(scrollFusion + scrollBajada * AJUSTES.cruce * (largos[i] / largos[borde]));
      else if (i <= entra) tiempos.push(Math.max(tiempos[i - 1] + 1, scrollFijo + 1, inicioNosotros - vh * AJUSTES.llegada));
      else tiempos.push(tiempos[i - 1] + Math.max(1, (inicioNosotros + scrollNosotros * AJUSTES.finNosotros - tiempos[entra]) * (peso(i) / pesoTotal)));
    }
    // Si el recorrido no cabe en el scroll disponible, se comprime lo que viene después del Hero.
    const ultimo2 = tiempos[tiempos.length - 1];
    const ajuste = ultimo2 > maxScroll ? (maxScroll - scrollFijo) / (ultimo2 - scrollFijo) : 1;
    for (let i = borde + 1; i < tiempos.length; i++) tiempos[i] = scrollFijo + (tiempos[i] - scrollFijo) * ajuste;
    const duracion = tiempos[tiempos.length - 1];

    // Color según el fondo: crema sobre zonas oscuras, vino-claro sobre crema.
    // El Hero se toma donde queda al soltarse (durante la fusión está fijo).
    const oscuras = [
      ...todos('[data-hilo-oscuro]')
        .filter((el) => !el.closest('#nosotros'))
        .map((el) => (el.id === 'inicio' ? mover(cajaEn(el, el), soltado) : caja(el))),
      ...datos.oscurasNosotros,
    ];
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

    // Camino en el párrafo: por cada línea, dónde la cruza la ruta. Las palabras que quedan a la
    // izquierda del camino no se mueven; el resto de la línea se corre a la derecha hasta dejar libre
    // `camino` px a cada lado de la ruta. La palabra más cercana se corre lo necesario y las demás la
    // acompañan; cada espacio entre palabras absorbe un poco del corrimiento (sin llegar a juntarlas).
    const { palabras, enlace } = datos;
    const largoRebote = largos[datos.rebote];
    const lineas = new Map<number, Palabra[]>();
    for (const palabra of palabras) {
      const clave = Math.round(palabra.y);
      const linea = [...lineas.entries()].find(([y]) => Math.abs(y - clave) < 4)?.[1];
      if (linea) linea.push(palabra);
      else lineas.set(clave, [palabra]);
    }
    for (const [y, linea] of lineas) {
      const cruce = muestras.reduce((mejor, m) => (Math.abs(m.y - y) < Math.abs(mejor.y - y) ? m : mejor));
      for (const w of linea) {
        w.corrimiento = 0;
        w.L = cruce.L;
      }
      // Se corren las palabras que invaden el camino o están a su derecha.
      const orden = linea.filter((w) => w.der > cruce.x - AJUSTES.camino).sort((a, b) => a.izq - b.izq);
      if (!orden.length) continue;
      let corrimiento = Math.max(0, cruce.x + AJUSTES.camino - orden[0].izq);
      orden.forEach((w, k) => {
        if (k > 0) corrimiento = Math.max(0, corrimiento - Math.max(0, w.izq - orden[k - 1].der) * AJUSTES.caminoApretar);
        w.corrimiento = corrimiento;
      });
    }
    const suave = (t: number) => {
      const c = Math.min(1, Math.max(0, t));
      return c * c * (3 - 2 * c);
    };

    // Final, ligado al scroll que queda con Nosotros fija: la vista se acerca a las tarjetas mientras la
    // esfera se fracciona en luces que viajan al nuevo punto de reunión.
    const { nosotros, tarjetas } = datos;
    ampliada = nosotros;
    const finRuta = ruta.getPointAtLength(total);
    // Centro del acercamiento, en coordenadas de la sección (null si no hay tarjetas).
    let centroZoom: Punto | null = null;
    // Nuevo punto de reunión (en las mismas coordenadas que la ruta): abajo a la derecha de las tarjetas.
    let reunionFinal: Punto = finRuta;
    // Rutas de las luces: puntos por los que pasa cada una y hacia qué lado puede abrirse (1: a la derecha
    // del avance, -1: a la izquierda, 0: vaivén corto a ambos lados). Sin tarjetas, una sola ruta directa.
    let rodeos: { puntos: Punto[]; lado: number }[] = [{ puntos: [finRuta], lado: 0 }];
    if (tarjetas.length) {
      // Cuadro de las tarjetas (más un margen) llevado al centro de la pantalla y ampliado hasta llenarla.
      const margen = document.documentElement.clientWidth * AJUSTES.margenZoom;
      const x0 = Math.min(...tarjetas.map((k) => k.x));
      const x1 = Math.max(...tarjetas.map((k) => k.r));
      const y0 = Math.min(...tarjetas.map((k) => k.y));
      const y1 = Math.max(...tarjetas.map((k) => k.b));
      const ancho = document.documentElement.clientWidth;
      const escala = Math.min(AJUSTES.zoomMaximo, ancho / (x1 - x0 + margen * 2), vh / (y1 - y0 + margen * 2));
      const cx = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2;
      centroZoom = { x: cx, y: cy };
      const ordenadas = [...tarjetas].sort((a, b) => a.x - b.x);
      const ultima = ordenadas[ordenadas.length - 1];
      let xr = ultima.x + ultima.w * AJUSTES.reunionFinalX;
      // Se alinea con la línea vertical de la cuadrícula de Clientes más cercana, tal como se ve con la
      // vista ya acercada (pantalla = centro + (x − centro) · escala + corrimiento).
      const grilla = ancla('clientes-grilla');
      if (grilla) {
        const k = caja(grilla);
        const enPantalla = cx + (xr - cx) * escala + (ancho / 2 - cx);
        const lineas = [1, 2, 3].map((n) => k.x + (k.w * n) / 4 - 0.5);
        const linea = lineas.reduce((mejor, x) => (Math.abs(x - enPantalla) < Math.abs(mejor - enPantalla) ? x : mejor));
        xr = cx + (linea - ancho / 2) / escala;
      }
      reunionFinal = { x: xr, y: inicioNosotros + y1 + (y1 - y0) * AJUSTES.reunionFinal };
      // Rutas, siempre a `rodeo` de distancia de las tarjetas:
      //   A. baja por la izquierda, dobla por fuera de la esquina y sigue por debajo hacia la derecha;
      //   B. pasa por arriba de la primera, baja entre las dos y sigue por debajo de la segunda;
      //   C. pasa por arriba de las dos, baja por la derecha, dobla la esquina y vuelve por debajo.
      // Todas llegan a la reunión, bajo la última tarjeta.
      const g = (y1 - y0) * AJUSTES.rodeo;
      const alto = y1 - y0;
      const anchoT = x1 - x0;
      const enDoc = (x: number, y: number) => ({ x, y: inicioNosotros + y });
      const arriba = [finRuta, enDoc(x0 - g * 0.6, y0 - g * 0.6), enDoc(x0 + anchoT * 0.1, y0 - g)];
      rodeos = [
        {
          lado: 1,
          puntos: [
            finRuta,
            enDoc(x0 - g, y0 + alto * 0.5),
            enDoc(x0 - g, y1 - g * 0.6),
            enDoc(x0 - g * 0.7, y1 + g * 0.7),
            enDoc(x0 + anchoT * 0.12, y1 + g),
            enDoc(xr - anchoT * 0.14, y1 + g),
          ],
        },
        {
          lado: -1,
          puntos: [
            ...arriba,
            enDoc(x1 - anchoT * 0.1, y0 - g),
            enDoc(x1 + g * 0.7, y0 - g * 0.7),
            enDoc(x1 + g, y0 + alto * 0.3),
            enDoc(x1 + g, y1 - g * 0.6),
            enDoc(x1 + g * 0.7, y1 + g * 0.7),
            enDoc(Math.max(xr + anchoT * 0.08, x1 - anchoT * 0.06), y1 + g),
          ],
        },
      ];
      const paso = ordenadas.length === 2 ? ordenadas[1].x - ordenadas[0].r : 0;
      if (paso > 12) {
        const xm = ordenadas[0].r + paso / 2;
        rodeos.splice(1, 0, {
          lado: 0,
          puntos: [
            ...arriba,
            enDoc(xm - anchoT * 0.12, y0 - g),
            enDoc(xm - paso * 0.15, y0 - g * 0.5),
            enDoc(xm, y0 + alto * 0.12),
            enDoc(xm, y1 - alto * 0.12),
            enDoc(xm + paso * 0.15, y1 + g * 0.5),
            enDoc(Math.min(xm + anchoT * 0.08, xr - anchoT * 0.05), y1 + g),
          ],
        });
      }
      const tlZoom = gsap.timeline({
        scrollTrigger: {
          start: duracion,
          end: Math.max(duracion + 1, inicioNosotros + scrollNosotros * AJUSTES.finZoom),
          scrub: AJUSTES.scrubZoom,
        },
      });
      tlZoom.to(nosotros, {
        scale: escala,
        x: ancho / 2 - cx,
        y: vh / 2 - cy,
        transformOrigin: `${cx}px ${cy}px`,
        duration: 1,
        ease: 'power2.inOut',
      });
      // Frases de la tarjeta oscura: al inicio solo la primera, abajo (corrida lo que ocupa la segunda);
      // y ampliada; con el acercamiento sube a su lugar, vuelve a su tamaño y la segunda aparece debajo. Solo transformaciones y opacidad.
      const frase = nosotros.querySelector<HTMLElement>('[data-hilo-frase-inicio]');
      const resto = nosotros.querySelector<HTMLElement>('[data-hilo-frase-resto]');
      if (frase && resto) {
        const baja = resto.offsetTop + resto.offsetHeight - (frase.offsetTop + frase.offsetHeight);
        tlZoom
          .fromTo(
            frase,
            { y: baja, scale: AJUSTES.fraseGrande, transformOrigin: 'left bottom' },
            { y: 0, scale: 1, duration: 0.55, ease: 'power2.inOut' },
            0.05,
          )
          .fromTo(resto, { autoAlpha: 0, y: baja * 0.4 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 0.14);
      }
      zoom = tlZoom;
    }

    const caminos = rodeos.map(({ puntos, lado }) => {
      const camino = document.createElementNS(SVG_NS, 'path');
      camino.setAttribute('d', rutaSuave([...puntos, reunionFinal]));
      camino.setAttribute('class', 'fill-none stroke-none');
      capaEstela!.append(camino);
      return { camino, largo: camino.getTotalLength() || 1, lado };
    });
    // Luces del fraccionamiento: cada una es un cometa de una sola pieza, sin cabeza ni cola separadas ni
    // partes sólidas: un frente redondeado que se afina sin quiebres hasta la punta, con un degradado que
    // brilla al frente y se apaga hacia atrás. El cuerpo es flexible: su contorno se arma en cada cuadro
    // sobre el tramo de trayectoria que la luz acaba de recorrer, así que se dobla con las curvas y ondea
    // con el balanceo. Se dibuja dos veces con la misma silueta: ancha y muy difusa (resplandor) y angosta
    // (brillo). Cada una tiene su balanceo, su retraso de salida y su momento de llegada.
    const azar = ([min, max]: number[]) => min + Math.random() * (max - min);
    // Perfil de la silueta: para cada punto del cuerpo, cuánto queda detrás del frente y su medio ancho
    // (ambos en fracción: del largo y del radio). Es la curva que va del costado del frente a la punta.
    const perfil = Array.from({ length: AJUSTES.tramosFinal + 1 }, (_, k) => {
      const u = k / AJUSTES.tramosFinal;
      const v = 1 - u;
      return {
        atras: 0.9 * v * v * u + 1.86 * v * u * u + u * u * u,
        ancho: v * v * v + 3 * v * v * u + 1.05 * v * u * u,
      };
    });
    const FORMAS = [
      { r: 26, largo: AJUSTES.colaFinal, filtro: 'hilo-cometa-resplandor', opacidad: 0.55 },
      { r: 10, largo: AJUSTES.colaFinal * 0.92, filtro: 'hilo-cometa-brillo', opacidad: 1 },
    ];
    const fragmentos = Array.from({ length: AJUSTES.fragmentos }, (_, i) => {
      const ruta = caminos[i % caminos.length];
      const grupo = document.createElementNS(SVG_NS, 'g');
      grupo.setAttribute('opacity', '0');
      // Degradado propio, del frente a la punta de la cola (se reubica en cada cuadro).
      const degradado = document.createElementNS(SVG_NS, 'linearGradient');
      degradado.id = `hilo-cometa-${i}`;
      degradado.setAttribute('gradientUnits', 'userSpaceOnUse');
      degradado.setAttribute('href', '#hilo-cometa');
      grupo.append(degradado);
      const formas = FORMAS.map(({ filtro, opacidad }) => {
        const forma = document.createElementNS(SVG_NS, 'path');
        forma.setAttribute('fill', `url(#${degradado.id})`);
        forma.setAttribute('filter', `url(#${filtro})`);
        forma.setAttribute('opacity', String(opacidad));
        grupo.append(forma);
        return forma;
      });
      capaFragmentos!.append(grupo);
      const orden = AJUSTES.fragmentos > 1 ? i / (AJUSTES.fragmentos - 1) : 1;
      return {
        grupo,
        degradado,
        formas,
        ruta,
        amplitud: azar(ruta.lado ? AJUSTES.balanceoFinal : AJUSTES.balanceoEntre),
        ondas: azar(AJUSTES.ondasFinal),
        fase: Math.random() * Math.PI * 2,
        retraso: Math.random() * AJUSTES.retrasoFinal,
        llegada: AJUSTES.primeraFinal + (AJUSTES.ultimaFinal - AJUSTES.primeraFinal) * orden,
      };
    });
    const suavizar = gsap.parseEase('power1.inOut');
    let avanceFinal = 0;

    const chevron = nosotros.querySelector<SVGElement>('[data-hilo-chevron]');
    if (chevron) {
      chevron.dataset.avanza = 'no';
      chevron.onanimationiteration = () => {
        if (chevron.dataset.parar === 'si') chevron.dataset.avanza = 'no';
      };
    }
    // Caída libre en Clientes. Al soltarse Nosotros, la esfera sube con la página hasta `caidaInicio` de
    // la pantalla y desde ahí la acompaña (queda a esa altura mientras la página sigue). Cuando Clientes
    // llega a su encuadre queda fija en pantalla (sticky, con un espaciador: index.astro), y con la
    // pantalla ya quieta la esfera cae acelerando (como por gravedad) por la línea de la cuadrícula, se
    // posa sobre el botón "Cotizar" con un bote corto y el botón da un pulso. La caída tiene su propio
    // tiempo (no sigue al scroll): mientras dura, el scroll se mantiene dentro del tramo fijo, donde
    // moverlo no cambia nada en pantalla (así no hay tirones). Si el usuario vuelve a subir, se deshace.
    const botonCaida = ancla('clientes-cotizar');
    const recorte = svg!.querySelector<SVGGElement>('[data-hilo-recorte]');
    const trazoRecorte = svg!.querySelector<SVGPathElement>('[data-hilo-recorte-trazo]');
    recorte?.removeAttribute('clip-path');
    const seccionCaida = botonCaida?.closest<HTMLElement>('section') ?? null;
    const escenarioCaida = seccionCaida?.closest<HTMLElement>('[data-hilo-escenario-clientes]') ?? null;
    const espacioCaida = escenarioCaida?.querySelector<HTMLElement>('[data-hilo-espacio-clientes]') ?? null;
    const caida = { t: 0, bote: 0, salva: 0, vuelta: 0 };
    let salvaX = 0;
    let cayendo = false;
    let esperandoCaida = false;
    let esperaDesde = 0;
    // Momentos de la animación: cuando la esfera ya está posada (termina el bote) y cuando el botón
    // "Cotizar" terminó de volver a su sitio con ella encima; ahí se libera el scroll.
    const posadaEn = AJUSTES.caidaDuracion + 0.34;
    const vueltaEn = posadaEn + 0.12;
    const vueltaDura = 0.7;
    const liberaEn = vueltaEn + vueltaDura;
    // Tramo fijo de Clientes (scroll en que empieza y termina), dónde queda la sección en pantalla
    // mientras está fija, su posición natural en el documento y el botón dentro de ella.
    const pin = { inicio: 0, fin: 0, arriba: 0, natural: 0, boton: 0 };
    if (botonCaida && seccionCaida && escenarioCaida && espacioCaida) {
      // Centrada en pantalla o, si es más alta que la pantalla, con su borde inferior abajo.
      const altoSeccion = seccionCaida.offsetHeight;
      const vhc = window.innerHeight;
      pin.arriba = altoSeccion <= vhc ? (vhc - altoSeccion) / 2 : vhc - altoSeccion;
      seccionCaida.style.setProperty('--hilo-clientes-arriba', `${pin.arriba}px`);
      pin.natural = caja(escenarioCaida).y;
      pin.inicio = pin.natural - pin.arriba;
      pin.fin = pin.inicio + espacioCaida.offsetHeight;
      // El botón empieza en su sitio (bajo la frase) y en plena caída se desliza para "salvar" a la
      // esfera: se mueve solo en horizontal, hasta quedar centrado sobre la línea de la cuadrícula (el
      // borde izquierdo de su celda). Las cajas no ven ese corrimiento, que va por una variable CSS.
      const b = cajaEn(botonCaida, seccionCaida);
      const celda = ancla('clientes-final');
      if (celda) salvaX = cajaEn(celda, seccionCaida).x - b.cx;
      pin.boton = b.y - AJUSTES.caidaSobre;
      botonCaida.dataset.hiloEstado = 'off';
      caidaLibre = gsap
        .timeline({ paused: true })
        .to(caida, { t: 1, duration: AJUSTES.caidaDuracion, ease: 'power2.in' })
        .to(caida, { bote: AJUSTES.caidaBote, duration: 0.17, ease: 'power2.out' })
        .to(caida, { bote: 0, duration: 0.17, ease: 'power2.in' })
        // El botón sale cuando la esfera va por la mitad de la caída y llega justo antes que ella.
        .to(
          caida,
          { salva: 1, duration: AJUSTES.caidaDuracion * AJUSTES.salvaDuracion, ease: 'power2.inOut' },
          AJUSTES.caidaDuracion * AJUSTES.salvaInicio,
        );
      // Ya posada, enseguida el botón vuelve a su sitio con la esfera encima,
      // "Confía en nosotros." (que hasta aquí se ve ampliada y más abajo) sube a su sitio y a su tamaño, y
      // aparece la promesa. Solo transformaciones y opacidad.
      caidaLibre.to(caida, { vuelta: 1, duration: vueltaDura, ease: 'power2.inOut' }, vueltaEn);
      const confia = seccionCaida.querySelector<HTMLElement>('[data-hilo-confia]');
      const restoConfia = seccionCaida.querySelector<HTMLElement>('[data-hilo-confia-resto]');
      if (confia && restoConfia) {
        // Al inicio, ampliada y centrada en el espacio que hay entre el borde de la celda y el botón.
        const c0 = cajaEn(confia, seccionCaida);
        const techo = celda ? cajaEn(celda, seccionCaida).y : c0.y;
        const baja = Math.max(0, techo + (b.y - techo - c0.h * AJUSTES.confiaGrande) / 2 - c0.y);
        caidaLibre
          .fromTo(
            confia,
            { scale: AJUSTES.confiaGrande, y: baja, transformOrigin: 'left top' },
            { scale: 1, y: 0, duration: vueltaDura, ease: 'power2.inOut' },
            vueltaEn,
          )
          .fromTo(restoConfia, { autoAlpha: 0, y: restoConfia.offsetHeight * 0.3 }, { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power2.out' }, vueltaEn + 0.22);
      }
    }

    // En cada cuadro: posición, color, fusión, camino en el párrafo, rabito y fraccionamiento final.
    const estado = { previo: -1, velocidad: 0, sentido: 1, cola: 0, colaVisible: 0, caida: 0, scroll: 0 };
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
      // Y mientras Nosotros está fija (o ya se soltó), acompaña a la sección.
      const conNosotros = Math.min(scrollNosotros, Math.max(0, scroll - inicioNosotros));
      // Acercamiento: lo que la sección ampliada mueve y agranda, aplicado a la esfera y a las luces
      // (que viven fuera de la sección) para que sigan pegadas a ella. Pantalla = escala · punto + corrimiento.
      const escalaZoom = centroZoom ? Number(gsap.getProperty(nosotros, 'scale')) || 1 : 1;
      let corrX = 0;
      let corrY = conNosotros;
      if (centroZoom && escalaZoom !== 1) {
        corrX = centroZoom.x * (1 - escalaZoom) + Number(gsap.getProperty(nosotros, 'x'));
        corrY += (inicioNosotros + centroZoom.y) * (1 - escalaZoom) + Number(gsap.getProperty(nosotros, 'y'));
      }

      // Mientras una sección está fija (Hero o Nosotros), la capa de la esfera también se fija a la
      // pantalla (data-fijo → `fixed` en HiloRecorrido.astro) y se dibuja en coordenadas de pantalla. Si
      // siguiera a la página y se corrigiera aquí con el scroll, con scroll rápido quedaría un cuadro
      // atrasada: el navegador mueve la página antes de que este código corra, y la esfera y las luces
      // se verían corridas respecto a la sección (hasta pisar las tarjetas).
      const fijada = scroll < scrollFijo || (scroll > inicioNosotros && scroll < inicioNosotros + scrollNosotros);

      // Fraccionamiento final: avanza con el scroll entre el final de la ruta y `finLuces` (con inercia),
      // pero solo cuando la esfera llegó al final de la ruta; si llega tarde, lo alcanza de forma gradual.
      const tramoLuces = Math.max(1, inicioNosotros + scrollNosotros * AJUSTES.finLuces - duracion);
      const objetivoFinal = L >= total - AJUSTES.llegadaFinal ? Math.min(1, Math.max(0, (scroll - duracion) / tramoLuces)) : 0;
      // (Si la página ya espera en el punto de la caída libre, las luces se apuran para no hacerla esperar.)
      avanceFinal += (objetivoFinal - avanceFinal) * (esperandoCaida ? 0.2 : 0.08);
      if (Math.abs(objetivoFinal - avanceFinal) < 0.0005) avanceFinal = objetivoFinal;
      const f = avanceFinal;
      const ventana = 0.05;
      let llegadas = 0;
      // Mismo tamaño en pantalla que las luces del cabello en el Hero: se compensa la ampliación de la sección.
      const unidad = datos.escalaFoto / escalaZoom;
      const radioLuz = AJUSTES.radioFinal * unidad;
      for (const luz of fragmentos) {
        const local = Math.min(1, Math.max(0, (f - luz.retraso) / (luz.llegada - luz.retraso)));
        const llego = Math.min(1, Math.max(0, (f - luz.llegada + ventana) / ventana));
        llegadas += llego;
        // Visible desde que sale de la esfera hasta que se funde en la nueva.
        const visible = f <= 0 ? 0 : Math.min(1, local / 0.08) * (1 - llego);
        luz.grupo.setAttribute('opacity', visible.toFixed(3));
        if (visible <= 0) continue;
        // Sobre su ruta, abriéndose solo hacia afuera (lejos de las tarjetas) o, entre las dos, con un vaivén
        // corto; se calma en los extremos.
        const { camino, largo, lado } = luz.ruta;
        // Posición según la distancia recorrida sobre la ruta (el balanceo depende del avance que
        // corresponde a esa distancia: inversa de la curva de aceleración power1.inOut).
        const enDistancia = (dist: number) => {
          const e = Math.min(1, Math.max(0, dist / largo));
          const c = e < 0.5 ? Math.sqrt(e / 2) : 1 - Math.sqrt((1 - e) / 2);
          const d = largo * e;
          const a = camino.getPointAtLength(d);
          const b = camino.getPointAtLength(Math.min(largo, d + 2));
          const paso = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const onda = Math.sin(luz.fase + c * luz.ondas * Math.PI * 2);
          const afuera = luz.amplitud * Math.sin(Math.PI * c) * (lado ? lado * (0.5 + 0.5 * onda) : onda);
          return { x: a.x - ((b.y - a.y) / paso) * afuera, y: a.y + ((b.x - a.x) / paso) * afuera };
        };
        const recorrido = largo * suavizar(local);
        // Se dibuja en la escala de la esfera (48 = radioFinal): así desenfoques y medidas no cambian.
        const esc = radioLuz / 48;
        luz.grupo.setAttribute('transform', `scale(${esc.toFixed(5)})`);
        const n = AJUSTES.tramosFinal;
        luz.formas.forEach((forma, cual) => {
          const { r, largo: largoForma } = FORMAS[cual];
          // Espina: puntos del cuerpo sobre la trayectoria reciente, del frente a la punta.
          const espina = perfil.map(({ atras }) => {
            const q = enDistancia(recorrido - atras * largoForma * esc);
            return { x: q.x / esc, y: q.y / esc };
          });
          const izquierda: string[] = [];
          const derecha: string[] = [];
          let frente = { x: 0, y: -1 };
          for (let k = 0; k < n; k++) {
            const a = espina[Math.max(0, k - 1)];
            const b = espina[k + 1];
            const paso = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            // Dirección de avance en ese punto (hacia el frente) y su perpendicular.
            const dx = (a.x - b.x) / paso;
            const dy = (a.y - b.y) / paso;
            if (k === 0) frente = { x: dx, y: dy };
            const medio = r * perfil[k].ancho;
            izquierda.push(`${(espina[k].x - dy * medio).toFixed(2)} ${(espina[k].y + dx * medio).toFixed(2)}`);
            derecha.push(`${(espina[k].x + dy * medio).toFixed(2)} ${(espina[k].y - dx * medio).toFixed(2)}`);
          }
          // Frente redondeado: medio círculo de un costado al otro pasando por delante.
          const arco: string[] = [];
          for (let j = 1; j < 8; j++) {
            const ang = (Math.PI * j) / 8;
            const lateral = -Math.cos(ang) * r;
            const adelante = Math.sin(ang) * r;
            arco.push(
              `${(espina[0].x + frente.y * lateral + frente.x * adelante).toFixed(2)} ${(espina[0].y - frente.x * lateral + frente.y * adelante).toFixed(2)}`,
            );
          }
          const punta = espina[n];
          forma.setAttribute(
            'd',
            `M${izquierda.join('L')}L${punta.x.toFixed(2)} ${punta.y.toFixed(2)}L${derecha.reverse().join('L')}L${arco.join('L')}Z`,
          );
          if (cual === 0) {
            luz.degradado.setAttribute('x1', (espina[0].x + frente.x * r).toFixed(2));
            luz.degradado.setAttribute('y1', (espina[0].y + frente.y * r).toFixed(2));
            luz.degradado.setAttribute('x2', punta.x.toFixed(2));
            luz.degradado.setAttribute('y2', punta.y.toFixed(2));
          }
        });
      }
      // La esfera: se deshace en `fraccion`; luego, ya en el nuevo punto, se forma con las luces que llegan.
      const deshecha = Math.min(1, f / AJUSTES.fraccion);
      const reformada = llegadas / fragmentos.length;
      const enReunion = deshecha >= 1;
      const cuerpo = enReunion ? reformada : 1 - deshecha;
      estallido!.setAttribute('transform', `scale(${f <= 0 ? 1 : 0.15 + 0.85 * cuerpo})`);
      estallido!.setAttribute('opacity', String(f <= 0 ? 1 : Math.min(1, cuerpo * 2.5)));
      const lugar = enReunion ? reunionFinal : p;
      const baseY = escalaZoom * lugar.y + corrY + fijo;
      // Altura de la esfera en pantalla. Sin caída es la de siempre; en Clientes sale de mezclar su punto
      // de partida (sube con la página y se queda en `caidaInicio`) con su destino sobre el botón.
      let enY = baseY - scroll;
      let fijaClientes = false;
      let conBoton = 0; // corrimiento horizontal de la esfera cuando viaja sobre el botón
      if (caidaLibre && botonCaida) {
        const vhc = window.innerHeight;
        const suelta = !fijada && scroll >= inicioNosotros + scrollNosotros;
        const lista = enReunion && f >= 1;
        const delUsuario = performance.now() - ultimoGesto < 1500;
        const enTramo = scroll >= pin.inicio - 1 && scroll <= pin.fin;
        esperandoCaida = !cayendo && suelta && !lista && scroll >= pin.inicio - 1;
        // El bloqueo se suelta en cuanto el botón vuelve a su sitio con la esfera, o si la animación no está avanzando hacia
        // ahí (se comprueba en cada cuadro: nunca puede quedar bloqueado sin una caída en curso).
        if (bloqueado && (caidaLibre.time() >= liberaEn || caidaLibre.reversed() || caidaLibre.paused())) soltar();
        const centroPin = (pin.inicio + pin.fin) / 2;
        let ir = -1; // a dónde llevar el scroll en este cuadro (-1 = no tocarlo)
        if (!cayendo && suelta && scroll >= pin.inicio - 1) {
          if (lista) {
            cayendo = true;
            // (play antes de saltar al final: si venía deshaciéndose, seguiría yendo hacia atrás).
            caidaLibre.play();
            if (enTramo || delUsuario) {
              // Scroll retenido en el tramo fijo hasta que el botón vuelva a su sitio.
              bloqueado = caidaLibre.time() < liberaEn;
            } else {
              // La página pasó de largo sin gesto del usuario (un enlace del menú): la esfera aparece
              // posada, sin animación ni bloqueo.
              caidaLibre.progress(1);
            }
          }
          // Si las luces aún no terminaron de reunirse, la página espera en el tramo fijo y cae al terminar.
          // (Como mucho `esperaMaxima`: pase lo que pase, la página no queda retenida más que eso.)
          if (lista) esperaDesde = 0;
          else if (!esperaDesde) esperaDesde = performance.now();
          const agotada = esperaDesde > 0 && performance.now() - esperaDesde > AJUSTES.esperaMaxima;
          if (delUsuario && !agotada && scroll > centroPin) ir = centroPin;
        } else if (cayendo && (!suelta || !lista || scroll < pin.inicio - vhc * 0.06)) {
          if (bloqueado) {
            // Durante la caída no se sale del tramo fijo (tampoco hacia arriba, por inercia).
            ir = pin.inicio;
          } else {
            cayendo = false;
            caidaLibre.reverse();
          }
        }
        // Mientras dura el bloqueo, el scroll se mantiene en el centro del tramo fijo, venga de donde
        // venga el movimiento (rueda, toque, teclas, inercia o la barra). Un gesto que ya estaba en marcha
        // no se puede cancelar y sigue empujando; devolverlo al centro en cada cuadro no se ve (dentro
        // del tramo la sección no se mueve) y lo mantiene lejos de los bordes, donde la sección se
        // soltaría un cuadro y se notaría un tirón.
        if (bloqueado && Math.abs(scroll - centroPin) > 2) ir = centroPin;
        // Ya posada, el tramo fijo no retiene al usuario: se cruza de un salto (no se nota, porque la
        // sección está quieta) hacia donde vaya, para que no tenga que "gastar" scroll sin que pase nada.
        if (!bloqueado && cayendo && caida.t >= 1 && delUsuario && scroll > pin.inicio + 1 && scroll < pin.fin - 1) {
          ir = scroll < estado.scroll ? pin.inicio : pin.fin - 1;
        }
        if (ir >= 0 && Math.abs(ir - scroll) > 0.5) window.scrollTo({ top: ir, behavior: 'instant' });

        const partida = Math.max(baseY - scroll, vhc * AJUSTES.caidaInicio);
        const seccionY = pin.natural + Math.min(pin.fin - pin.inicio, Math.max(0, scroll - pin.inicio)) - scroll;
        const destino = seccionY + pin.boton;
        const libre = suelta && scroll <= pin.fin;
        enY = libre || caida.t > 0 ? partida + caida.t * (destino - partida) - caida.bote : baseY - scroll;
        // La capa se fija a la pantalla mientras la esfera acompaña o la sección está fija (ver arriba).
        fijaClientes = libre && (scroll >= pin.inicio || baseY - scroll <= vhc * AJUSTES.caidaInicio);
        const corrido = caida.salva - caida.vuelta;
        botonCaida.style.setProperty('--hilo-salva-x', `${(salvaX * corrido).toFixed(2)}px`);
        // Al volver el botón a su sitio, la esfera va con él.
        conBoton = -salvaX * caida.vuelta;
        const posada = caida.t >= 1 ? 'on' : 'off';
        if (botonCaida.dataset.hiloEstado !== posada) botonCaida.dataset.hiloEstado = posada;
      }
      estado.scroll = scroll;
      const fija = fijada || fijaClientes;
      if ((svg!.dataset.fijo === 'si') !== fija) svg!.dataset.fijo = fija ? 'si' : 'no';
      const enPantalla = fija ? scroll : 0;
      capaFragmentos!.setAttribute('transform', `translate(${corrX} ${corrY - enPantalla}) scale(${escalaZoom})`);
      // El botón "Cotizar" queda por encima del brillo de la esfera: mientras está cerca, la esfera se
      // recorta con la forma del botón (todo el plano menos su rectángulo de esquinas redondeadas).
      if (recorte && trazoRecorte && botonCaida) {
        if (caida.t > 0.4) {
          const r = botonCaida.getBoundingClientRect();
          const o = svg!.getBoundingClientRect();
          const x = r.left - o.left;
          const y = r.top - o.top;
          const k = Math.min(parseFloat(getComputedStyle(botonCaida).borderTopLeftRadius) || 0, r.height / 2);
          trazoRecorte.setAttribute(
            'd',
            `M-99999 -99999H99999V99999H-99999Z` +
              `M${x + k} ${y}h${r.width - 2 * k}a${k} ${k} 0 0 1 ${k} ${k}v${r.height - 2 * k}a${k} ${k} 0 0 1 ${-k} ${k}` +
              `h${-(r.width - 2 * k)}a${k} ${k} 0 0 1 ${-k} ${-k}v${-(r.height - 2 * k)}a${k} ${k} 0 0 1 ${k} ${-k}Z`,
          );
          if (!recorte.hasAttribute('clip-path')) recorte.setAttribute('clip-path', 'url(#hilo-sin-boton)');
        } else if (recorte.hasAttribute('clip-path')) {
          recorte.removeAttribute('clip-path');
        }
      }
      // Velocidad de la caída: lo que la esfera se mueve en pantalla mientras cae (la sección está quieta).
      const velocidadCaida = caida.t > 0 && caida.t < 1 ? enY - estado.caida : 0;
      estado.caida = enY;
      chispa!.setAttribute(
        'transform',
        `translate(${escalaZoom * lugar.x + corrX + conBoton} ${enY + scroll - enPantalla}) scale(${escalaZoom})`,
      );
      svg!.dataset.tono = esOscuro(p) ? 'oscuro' : 'claro';
      // Rebote: cerca del punto de contacto la esfera se aplasta. Desde que lo toca, "Conoce más" queda
      // en hover (se apaga solo si el usuario sube y la esfera vuelve a antes del rebote).
      const alRebote = Math.abs(L - largoRebote);
      // También se aplasta un instante al tocar el botón "Cotizar" al final de la caída.
      const tiempoCaida = caidaLibre ? caidaLibre.time() : 0;
      const golpe = cayendo && tiempoCaida >= AJUSTES.caidaDuracion && tiempoCaida < AJUSTES.caidaDuracion + 0.09;
      const sentada = alRebote < AJUSTES.aplastado || golpe;
      svg!.dataset.sentado = sentada ? 'si' : 'no';
      const hover = L >= largoRebote - AJUSTES.aplastado ? 'si' : 'no';
      if (enlace.dataset.hiloRebote !== hover) enlace.dataset.hiloRebote = hover;

      // Fusión (sigue al scroll real, sin inercia): la esfera crece y las luces se reúnen en ella.
      const progreso = scrollFusion > 0 ? Math.min(1, Math.max(0, scroll / scrollFusion)) : 1;
      // La esfera nace con la primera luz que llega y termina de formarse con la última.
      avisarFusion(progreso);
      const formada = progreso >= 1 ? 1 : reunido;
      nucleo!.setAttribute('transform', `scale(${0.15 + 0.85 * formada})`);
      nucleo!.setAttribute('opacity', String(Math.min(1, formada * 2.5)));

      // Camino en el párrafo: cada línea está abierta del todo desde `caminoAtras` por detrás de la esfera
      // hasta `caminoAdelante` por delante; fuera de ese tramo se abre o se cierra de forma gradual.
      for (const w of palabras) {
        const adelante = w.L - L;
        const abierto =
          progreso < 1
            ? 0
            : suave((adelante + AJUSTES.caminoAtras + AJUSTES.caminoSuave) / AJUSTES.caminoSuave) *
              suave((AJUSTES.caminoAdelante + AJUSTES.caminoSuave - adelante) / AJUSTES.caminoSuave);
        const dx = w.corrimiento * abierto;
        if (Math.abs(dx) > 0.05) {
          w.el.style.transform = `translateX(${dx.toFixed(2)}px)`;
          w.movida = true;
        } else if (w.movida) {
          w.el.style.removeProperty('transform');
          w.movida = false;
        }
      }

      // Rabito: solo aparece en movimiento, crece con la velocidad y apunta al lado contrario del avance.
      // Quieta (o durante la fusión) se recoge conservando su última dirección.
      // En la caída libre apunta hacia arriba (o hacia abajo si la esfera vuelve a subir).
      const enCaida = Math.abs(velocidadCaida) > 0.5;
      const fuerzaCola = enCaida
        ? Math.min(1, Math.abs(velocidadCaida) / 7)
        : progreso < 1 || sentada
          ? 0
          : Math.min(1, Math.max(0, (estado.velocidad - 0.3) / 1.5));
      if (enCaida) {
        const diferencia = (((((velocidadCaida > 0 ? 180 : 0) - estado.cola) % 360) + 540) % 360) - 180;
        estado.cola += diferencia * (estado.colaVisible < 0.05 ? 1 : 0.3);
      } else if (fuerzaCola > 0) {
        const q = ruta.getPointAtLength(Math.max(0, Math.min(total, L + estado.sentido * 12)));
        const objetivoCola = (Math.atan2(-(q.y - p.y), -(q.x - p.x)) * 180) / Math.PI - 90;
        const diferencia = ((((objetivoCola - estado.cola) % 360) + 540) % 360) - 180;
        estado.cola += diferencia * (estado.colaVisible < 0.05 ? 1 : AJUSTES.giroCola);
      }
      estado.colaVisible += (fuerzaCola - estado.colaVisible) * 0.15;
      const fc = estado.colaVisible;
      rabito!.setAttribute('opacity', String(Math.min(1, fc * 1.5)));
      rabito!.setAttribute('transform', `rotate(${estado.cola}) scale(${0.6 + 0.4 * fc} ${fc})`);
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
