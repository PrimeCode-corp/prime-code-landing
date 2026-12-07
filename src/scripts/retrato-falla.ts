// Entrada del retrato del Hero con falla digital ("pixel stretch"): la foto aparece en franjas verticales
// que se estiran hacia abajo (una fila de píxeles repetida a lo largo de la franja), se desplazan y se
// tiñen de rojo, cada vez menos, hasta quedar nítida. Después se encienden los neones (las luces del
// cabello, el aro del cuello y las letras: animate-delay-1100 en Hero.astro).
//
// Se dibuja en un <canvas> encima de la foto mientras dura; la <img> queda oculta y vuelve al terminar.
// Reemplaza la entrada CSS del retrato (hero-portrait). Sin JS, o con prefers-reduced-motion, queda la
// entrada CSS (o ninguna, con movimiento reducido).

const AJUSTES = {
  inicio: 200, //    ms tras cargar la página (como la entrada CSS que reemplaza)
  duracion: 900, //  ms de la falla; termina a tiempo para el neón (1100 ms)
  franjas: 70, //    franjas estiradas al principio (bajan hasta 0)
  ancho: [1, 10], // ancho de cada franja, en px de pantalla
  cambio: 45, //     ms que se mantiene cada "cuadro" de la falla (más = más entrecortado)
  estatica: 0.5, //  opacidad de la estática al principio (se apaga con la falla; 0 = sin estática)
  estaticaFranjas: 0.8, // opacidad extra de la estática dentro de las franjas (0 = igual que el resto)
  grano: 128, //     lado del mosaico de ruido de la estática, en px
};

const azar = (min: number, max: number) => min + Math.random() * (max - min);

async function iniciar() {
  const contenedor = document.querySelector<HTMLElement>('[data-hilo="hero-retrato"]');
  const foto = contenedor?.querySelector<HTMLImageElement>('img');
  if (!contenedor || !foto) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // La entrada CSS del contenedor pasa a su estado final: la aparición la hace la falla.
  contenedor
    .getAnimations()
    .filter((a) => a instanceof CSSAnimation && a.animationName === 'hero-portrait')
    .forEach((a) => a.finish());
  foto.style.opacity = '0';

  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.className = 'pointer-events-none absolute top-0 left-0 w-full';
  foto.after(lienzo);
  const terminar = () => {
    lienzo.remove();
    foto.style.opacity = '';
  };

  try {
    if (!foto.complete || !foto.naturalWidth) await foto.decode();
  } catch {
    terminar();
    return;
  }

  const ppp = Math.min(1.5, window.devicePixelRatio || 1);
  const w = foto.clientWidth;
  const h = foto.clientHeight;
  lienzo.width = Math.round(w * ppp);
  lienzo.height = Math.round(h * ppp);
  lienzo.style.height = `${h}px`;
  const ctx = lienzo.getContext('2d');
  if (!ctx) {
    terminar();
    return;
  }
  ctx.scale(ppp, ppp);
  const rojo = getComputedStyle(document.documentElement).getPropertyValue('--color-rojo-ascii').trim() || 'red';
  // Fuente en píxeles de la imagen por cada px de pantalla.
  const sx = foto.naturalWidth / w;
  const sy = foto.naturalHeight / h;

  // Estática: un mosaico de ruido en grises que se repite sobre la foto, corrido al azar en cada cuadro.
  const ruido = document.createElement('canvas');
  ruido.width = ruido.height = AJUSTES.grano;
  const ctxRuido = ruido.getContext('2d');
  let estatica: CanvasPattern | null = null;
  if (ctxRuido) {
    const datos = ctxRuido.createImageData(AJUSTES.grano, AJUSTES.grano);
    for (let i = 0; i < datos.data.length; i += 4) {
      const gris = Math.random() * 255;
      datos.data[i] = datos.data[i + 1] = datos.data[i + 2] = gris;
      datos.data[i + 3] = Math.random() < 0.5 ? 0 : Math.random() * 255;
    }
    ctxRuido.putImageData(datos, 0, 0);
    estatica = ctx.createPattern(ruido, 'repeat');
  }

  type Franja = { x: number; ancho: number; y: number; largo: number; desfase: number };
  let franjas: Franja[] = [];
  let ultimoCambio = -Infinity;

  const nuevasFranjas = (fuerza: number) =>
    Array.from({ length: Math.round(AJUSTES.franjas * fuerza) }, () => {
      const ancho = azar(AJUSTES.ancho[0], AJUSTES.ancho[0] + (AJUSTES.ancho[1] - AJUSTES.ancho[0]) * fuerza);
      const y = azar(0, h * 0.85);
      return {
        x: azar(0, w - ancho),
        ancho,
        y,
        largo: azar(0.3, 1) * (h - y),
        // Algunas franjas, en vez de estirarse, se corren hacia arriba o abajo.
        desfase: Math.random() < 0.35 ? azar(-60, 60) * fuerza : 0,
      };
    });

  await new Promise((listo) => window.setTimeout(listo, AJUSTES.inicio));
  const inicio = performance.now();

  await new Promise<void>((listo) => {
    const cuadro = (ahora: number) => {
      const t = Math.min(1, (ahora - inicio) / AJUSTES.duracion);
      const fuerza = Math.pow(1 - t, 1.6); // intensidad de la falla: alta al principio, se apaga al final

      if (ahora - ultimoCambio > AJUSTES.cambio) {
        franjas = nuevasFranjas(fuerza);
        ultimoCambio = ahora;
      }

      ctx.clearRect(0, 0, w, h);
      // La foto entra rápido (parpadeando un poco al principio).
      ctx.globalAlpha = Math.min(1, t * 3.5) * (fuerza > 0.5 && Math.random() < 0.2 ? 0.4 : 1);
      ctx.drawImage(foto, 0, 0, w, h);

      for (const f of franjas) {
        if (f.desfase) {
          // Franja corrida: la misma columna de la foto, desplazada en vertical.
          ctx.clearRect(f.x, 0, f.ancho, h);
          ctx.drawImage(foto, f.x * sx, 0, f.ancho * sx, foto.naturalHeight, f.x, f.desfase, f.ancho, h);
        } else {
          // Franja estirada: una sola fila de píxeles repetida hacia abajo.
          ctx.drawImage(foto, f.x * sx, f.y * sy, f.ancho * sx, 1, f.x, f.y, f.ancho, f.largo);
        }
      }

      // Tinte rojo sobre lo dibujado, que se va con la falla.
      ctx.globalAlpha = 0.55 * fuerza;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rojo;
      ctx.fillRect(0, 0, w, h);

      // Estática solo sobre lo dibujado (no sobre el fondo); también se va con la falla.
      if (estatica && fuerza > 0) {
        const ox = azar(0, AJUSTES.grano);
        const oy = azar(0, AJUSTES.grano);
        ctx.fillStyle = estatica;
        ctx.save();
        ctx.translate(-ox, -oy);
        ctx.globalAlpha = AJUSTES.estatica * fuerza;
        ctx.fillRect(0, 0, w + AJUSTES.grano, h + AJUSTES.grano);
        // Segunda pasada, más fuerte, dentro de cada franja: las rayas se ven hechas de estática.
        ctx.globalAlpha = AJUSTES.estaticaFranjas;
        for (const f of franjas) {
          if (f.desfase) ctx.fillRect(f.x + ox, oy, f.ancho, h);
          else ctx.fillRect(f.x + ox, f.y + oy, f.ancho, f.largo);
        }
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;

      if (t < 1) requestAnimationFrame(cuadro);
      else listo();
    };
    requestAnimationFrame(cuadro);
  });

  terminar();
}

void iniciar();

// Módulo (sin exportaciones) para que sus constantes no choquen con las de otros scripts.
export {};
