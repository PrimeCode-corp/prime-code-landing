// Botón de "Confían en nosotros" (Hero, data-destello): transición hacia Clientes, inspirada en la
// fusión de las luces que ocurre con el scroll. Todo es un solo movimiento continuo, sin pausas:
//
//   1. Unión y caída: las luces del cabello aceleran hacia un punto de la columna central que va cayendo
//      (como con gravedad). La esfera crece a medida que llegan y sigue cayendo hasta el borde inferior
//      del Hero. Se usa la misma fusión del scroll: este script emite "hilo:fusion" (progreso 0–1,
//      punto y `fluido`) y el Hero mueve las luces y responde con "hilo:reunido" (cuánto de la esfera
//      ya se formó).
//   2. Choque y rebote: se aplasta un instante contra el piso y sale disparada hacia arriba, frenando
//      al subir. Unión, caída, rebote y estallido quedan por debajo de la cara del retrato.
//   3. Estallido: antes de quedarse quieta revienta en un brillo blanco, sin bordes, que crece hasta
//      dejar toda la pantalla en blanco.
//   4. Con todo en blanco, la página salta a Clientes y el blanco se desvanece mientras la sección hace
//      su entrada normal (los logos apareciendo).
//
// Mientras dura, <html data-destello="si"> oculta la esfera que recorre la página (HiloRecorrido).
// Animaciones con requestAnimationFrame y la Web Animations API (sin librerías). Sin JS, o con
// prefers-reduced-motion, el enlace funciona normal (#clientes).

const AJUSTES = {
  union: 1000, //        ms en que las luces alcanzan el punto (mientras este cae)
  caida: 1300, //        ms de la caída completa del punto, desde que sale hasta el piso
  inicioCaida: 0.74, //  altura de la que sale el punto (bajo el mentón del retrato), en fracción del alto del Hero en pantalla
  alturaRebote: 0.8, //  altura máxima del rebote, en la misma fracción (también por debajo de la cara)
  esfera: 130, //        diámetro de la esfera de luz (px)
  choque: 90, //         ms aplastada contra el piso
  rebote: 420, //        ms del rebote hasta la mitad de la pantalla
  estallido: 0.8, //     fracción del rebote en que estalla (antes de quedarse quieta)
  blanco: 380, //        ms en que el estallido llena la pantalla de blanco
  salida: 750, //        ms en que el blanco se desvanece, ya en Clientes
};

const raiz = document.documentElement;
const color = (nombre: string) => `var(--color-${nombre})`;
const LUZ = `color-mix(in srgb, ${color('crema')} 65%, ${color('rojo-ascii')})`;

function crear(padre: HTMLElement, estilos: Partial<CSSStyleDeclaration>) {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, { position: 'absolute', pointerEvents: 'none' }, estilos);
  padre.append(el);
  return el;
}

const limitar = (v: number) => Math.min(1, Math.max(0, v));
const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Unión, caída, choque y rebote en un solo bucle de cuadros, con la velocidad continua entre tramos.
 * Se cumple en el momento del estallido (con la esfera todavía subiendo).
 */
function moverEsfera(esfera: HTMLElement, x: number, yInicio: number, piso: number, yArriba: number) {
  const retrato = document.querySelector<HTMLElement>('[data-hilo="hero-retrato"]');
  const r = retrato?.getBoundingClientRect();
  const escala = r ? r.width / 1252 : 1; // viewBox de la foto: 1252 de ancho, alineado arriba

  let formada = 0;
  const alReunir = (e: Event) => (formada = (e as CustomEvent<number>).detail);
  window.addEventListener('hilo:reunido', alReunir);

  let visible = 0; // tamaño mostrado de la esfera, que persigue a `formada` sin saltos
  let reunida = false;
  const { caida, choque, rebote, union } = AJUSTES;
  const finRebote = caida + choque + rebote * AJUSTES.estallido;

  return new Promise<void>((listo) => {
    const inicio = performance.now();
    const cuadro = (ahora: number) => {
      const tiempo = ahora - inicio;
      let y: number;
      let sx: number;
      let sy: number;

      if (tiempo < caida) {
        // Caída con aceleración constante; se estira un poco al ganar velocidad.
        const s = tiempo / caida;
        y = mezclar(yInicio, piso, s * s);
        const estirar = 1 + 0.25 * s * s;
        sx = 1 / Math.sqrt(estirar);
        sy = estirar;
      } else if (tiempo < caida + choque) {
        // Choque: se aplasta y se recupera de inmediato.
        const c = Math.sin(Math.PI * ((tiempo - caida) / choque));
        y = piso;
        sx = mezclar(0.9, 1.5, c);
        sy = mezclar(1.12, 0.6, c);
      } else {
        // Rebote: sale rápido y frena al subir (ease-out).
        const u = limitar((tiempo - caida - choque) / rebote);
        y = mezclar(piso, yArriba, 1 - (1 - u) * (1 - u));
        const estirar = 1 + 0.2 * (1 - u);
        sx = 1 / Math.sqrt(estirar);
        sy = estirar;
      }

      // Las luces persiguen al punto mientras cae (progreso lineal: nunca frenan).
      if (r && !reunida) {
        const progreso = limitar(tiempo / union);
        const punto = { x: (x - r.left) / escala, y: (y - r.top) / escala };
        window.dispatchEvent(new CustomEvent('hilo:fusion', { detail: { progreso, punto, fluido: true } }));
        if (progreso >= 1) {
          reunida = true;
          formada = 1;
        }
      } else if (!r) formada = limitar(tiempo / union);

      visible += (formada - visible) * 0.16;
      const tam = 0.15 + 0.85 * visible;
      esfera.style.transform = `translate(-50%, -50%) translateY(${y}px) scale(${tam * sx}, ${tam * sy})`;
      esfera.style.opacity = String(Math.min(1, visible * 2.5));

      if (tiempo < finRebote) requestAnimationFrame(cuadro);
      else {
        window.removeEventListener('hilo:reunido', alReunir);
        listo();
      }
    };
    requestAnimationFrame(cuadro);
  });
}

async function transicion(destino: HTMLElement) {
  const hero = document.getElementById('inicio');
  const x = raiz.clientWidth / 2;
  // Piso: el borde inferior del Hero (o el de la pantalla, si el Hero es más alto). La esfera se apoya
  // en él con su centro un poco por encima.
  const borde = Math.min(hero ? hero.getBoundingClientRect().bottom : window.innerHeight, window.innerHeight);
  const d = AJUSTES.esfera;
  const piso = borde - d * 0.2;
  const yArriba = borde * AJUSTES.alturaRebote;
  // Punto del estallido: donde está la esfera en ese momento del rebote.
  const u = AJUSTES.estallido;
  const yEstallido = mezclar(piso, yArriba, 1 - (1 - u) * (1 - u));

  raiz.dataset.destello = 'si';
  const capa = document.createElement('div');
  capa.setAttribute('aria-hidden', 'true');
  Object.assign(capa.style, { position: 'fixed', inset: '0', zIndex: '60', pointerEvents: 'none', overflow: 'hidden' });
  document.body.append(capa);

  // Esfera de luz: como la de HiloRecorrido, brillo máximo al centro que se apaga en rojo. Se ubica con
  // transform (left = x, top = 0) para moverla cuadro a cuadro.
  const esfera = crear(capa, {
    left: `${x}px`,
    top: '0',
    width: `${d}px`,
    height: `${d}px`,
    borderRadius: '50%',
    background: `radial-gradient(circle, ${LUZ} 0 10%, ${color('rojo-ascii')} 22%, color-mix(in srgb, ${color('rojo-ascii')} 35%, transparent) 50%, transparent 70%)`,
    mixBlendMode: 'screen',
    zIndex: '3',
    opacity: '0',
  });

  try {
    // 1–2. Unión, caída, choque y rebote, sin pausas.
    await moverEsfera(esfera, x, borde * AJUSTES.inicioCaida, piso, yArriba);

    // 3. Estallido mientras todavía sube: un brillo blanco sin bordes crece desde la esfera hasta llenar
    // la pantalla.
    const brillo = crear(capa, {
      left: `${x - d}px`,
      top: `${yEstallido - d}px`,
      width: `${d * 2}px`,
      height: `${d * 2}px`,
      borderRadius: '50%',
      background: 'radial-gradient(circle, white 0 35%, transparent 70%)',
      zIndex: '2',
    });
    const blanco = crear(capa, { inset: '0', background: 'white', opacity: '0', zIndex: '4' });
    const lejos = Math.hypot(Math.max(x, raiz.clientWidth - x), Math.max(yEstallido, window.innerHeight - yEstallido));
    brillo.animate([{ transform: 'scale(0.3)' }, { transform: `scale(${(lejos * 2.4) / d})` }], {
      duration: AJUSTES.blanco,
      easing: 'cubic-bezier(0.4, 0, 0.6, 1)',
      fill: 'forwards',
    });
    await blanco.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: AJUSTES.blanco,
      easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)',
      fill: 'forwards',
    }).finished;

    // 4. Con todo en blanco: salto a Clientes y el blanco se desvanece. La sección hace su entrada normal.
    esfera.remove();
    brillo.remove();
    history.pushState(null, '', `#${destino.id}`);
    destino.scrollIntoView({ behavior: 'instant', block: 'start' });
    await blanco.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: AJUSTES.salida,
      easing: 'ease-out',
      fill: 'forwards',
    }).finished;
  } finally {
    capa.remove();
    delete raiz.dataset.destello;
    // Sin la fusión del scroll (pantallas chicas), las luces vuelven a recorrer el cabello.
    if (raiz.dataset.hiloFusion !== 'si') {
      window.dispatchEvent(new CustomEvent('hilo:fusion', { detail: { progreso: 0, punto: { x: 0, y: 0 } } }));
    }
  }
}

function iniciar() {
  const boton = document.querySelector<HTMLAnchorElement>('[data-destello]');
  if (!boton) return;
  let ocupado = false;

  boton.addEventListener('click', async (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const destino = document.querySelector<HTMLElement>(boton.hash);
    if (!destino) return;
    e.preventDefault();
    if (ocupado) return;
    ocupado = true;
    try {
      await transicion(destino);
    } finally {
      ocupado = false;
    }
  });
}

iniciar();

// Módulo (sin exportaciones) para que sus constantes no choquen con las de otros scripts.
export {};
