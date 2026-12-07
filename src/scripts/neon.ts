// Neón del Hero: algunas letras de "Prime Code" y de "Sistemas hechos a medida" (data-neon), las
// luces del cabello (data-neon-luces) y el aro del cuello (data-anillo), marcados en Hero.astro.
//
// · El encendido inicial es CSS (neon-enciende y neon-luces en global.css). Aquí solo se le suma el
//   chispazo en cada parpadeo del encendido. Las luces del cabello se encienden una sola vez.
// · Después, cada tantos segundos, una de las letras falla como un tubo viejo: parpadea un instante y
//   vuelve con un destello, acompañado del chispazo eléctrico.
// · El sonido se genera con Web Audio (ruido filtrado en ráfagas cortas + un zumbido grave), sin
//   archivos. Los navegadores no dejan reproducir sonido hasta que la persona toca, hace clic o usa el
//   teclado: antes de eso todo es silencioso.
// · Solo corre con el Hero visible, la pestaña activa y las letras en su lugar (no mientras vuelan al
//   menú flotante). Con prefers-reduced-motion no hace nada.

// ── Ajustes ─────────────────────────────────────────────────────────────────
const AJUSTES = {
  volumen: 0.35, //            volumen general del chispazo (0–1)
  pausa: [3500, 8000], //      ms entre una falla y la siguiente (al azar dentro del rango)
  falla: 450, //               ms que dura una falla
  encendido: 1600, //          ms de neon-enciende y neon-luces (global.css)
  parpadeos: [0.26, 0.34, 0.4], // momentos del encendido en que la luz vuelve (fracción de su duración)
};

const letras = [...document.querySelectorAll<HTMLElement>('[data-neon]')];
// Luces del cabello: solo el encendido inicial (después no fallan).
const luces = document.querySelector<Element>('[data-neon-luces]');
// Aro de luz del cuello: se enciende con las letras (CSS) y a veces también falla.
const anillo = document.querySelector<SVGElement>('[data-anillo]');
const hero = document.getElementById('inicio');
const raiz = document.documentElement;

// ── Sonido ──────────────────────────────────────────────────────────────────
let audio: AudioContext | null = null;
let salida: GainNode | null = null;
let ruido: AudioBuffer | null = null;

function activarAudio() {
  if (audio) {
    void audio.resume();
    return;
  }
  const Contexto =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Contexto) return;
  audio = new Contexto();
  salida = audio.createGain();
  salida.gain.value = AJUSTES.volumen;
  salida.connect(audio.destination);
  // Un segundo de ruido blanco: de aquí salen los trozos de cada chasquido.
  ruido = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const datos = ruido.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
}

/** Chispazo: varios chasquidos de ruido agudo muy cortos y un zumbido eléctrico grave. */
function chispazo(fuerza = 1) {
  if (!audio || !salida || !ruido || audio.state !== 'running') return;
  const ahora = audio.currentTime;

  const chasquidos = 3 + Math.floor(Math.random() * 4);
  for (let k = 0; k < chasquidos; k++) {
    const inicio = ahora + Math.random() * 0.09;
    const dura = 0.005 + Math.random() * 0.025;
    const fuente = audio.createBufferSource();
    fuente.buffer = ruido;
    const filtro = audio.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = 2200 + Math.random() * 4500;
    filtro.Q.value = 0.8;
    const g = audio.createGain();
    const pico = (0.25 + Math.random() * 0.6) * fuerza;
    g.gain.setValueAtTime(0, inicio);
    g.gain.linearRampToValueAtTime(pico, inicio + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, inicio + dura);
    fuente.connect(filtro).connect(g).connect(salida);
    fuente.start(inicio, Math.random() * 0.9, dura + 0.01);
  }

  // Zumbido del transformador: diente de sierra grave, apagado con filtro.
  const zumbido = audio.createOscillator();
  zumbido.type = 'sawtooth';
  zumbido.frequency.value = 100 + Math.random() * 20;
  const grave = audio.createBiquadFilter();
  grave.type = 'lowpass';
  grave.frequency.value = 500;
  const gz = audio.createGain();
  gz.gain.setValueAtTime(0, ahora);
  gz.gain.linearRampToValueAtTime(0.06 * fuerza, ahora + 0.01);
  gz.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.16);
  zumbido.connect(grave).connect(gz).connect(salida);
  zumbido.start(ahora);
  zumbido.stop(ahora + 0.18);
}

// ── Luz ─────────────────────────────────────────────────────────────────────
const colorVar = (nombre: string) => getComputedStyle(raiz).getPropertyValue(nombre).trim();

/** Color del tubo: --neon-color de la letra (o su color), con el centro más blanco. */
function colorTubo(el: HTMLElement) {
  const estilo = getComputedStyle(el);
  const base = estilo.getPropertyValue('--neon-color').trim() || estilo.color;
  return `color-mix(in srgb, ${base} 75%, white)`;
}

function brillo(el: HTMLElement) {
  return `0 0 0.04em ${colorTubo(el)}, 0 0 0.2em ${colorVar('--color-vino-claro')}, 0 0 0.5em ${colorVar('--color-rojo-ascii')}, 0 0 1em ${colorVar('--color-rojo-ascii')}`;
}

/**
 * Falla de una letra: se apaga dos veces y vuelve con un destello, a saltos como un tubo.
 * Sin opacity (ver neon-enciende en global.css): apagada, la letra queda transparente (en el título se
 * ve el degradado de fondo) y sin brillo.
 */
function fallar(el: HTMLElement) {
  // Cada tramo salta (step-end); solo el último vuelve suave al color normal (fotograma final implícito).
  const apagada = { color: 'transparent', textShadow: 'none', easing: 'step-end' };
  const encendida = { color: colorTubo(el), textShadow: brillo(el), easing: 'step-end' };
  el.animate(
    [
      { ...apagada, offset: 0.1 },
      { ...encendida, offset: 0.18 },
      { ...apagada, offset: 0.3 },
      { ...encendida, offset: 0.42 },
      { ...encendida, offset: 0.7, easing: 'ease-out' },
    ],
    { duration: AJUSTES.falla },
  );
  // Chispazo cuando la luz vuelve.
  window.setTimeout(() => chispazo(0.7), AJUSTES.falla * 0.18);
  window.setTimeout(() => chispazo(1), AJUSTES.falla * 0.42);
}

/** Falla del aro del cuello: el tubo entero se apaga dos veces y vuelve, con el chispazo. */
function fallarAnillo(el: SVGElement) {
  const apagado = { opacity: 0.12, easing: 'step-end' };
  const encendido = { opacity: 1, easing: 'step-end' };
  el.animate(
    [
      { opacity: 1, easing: 'step-end', offset: 0 },
      { ...apagado, offset: 0.1 },
      { ...encendido, offset: 0.18 },
      { ...apagado, offset: 0.3 },
      { ...encendido, offset: 0.42 },
      { opacity: 1 },
    ],
    { duration: AJUSTES.falla },
  );
  window.setTimeout(() => chispazo(0.7), AJUSTES.falla * 0.18);
  window.setTimeout(() => chispazo(1), AJUSTES.falla * 0.42);
}

/** Chispazos del encendido inicial (CSS), en cada momento en que la luz vuelve. */
function sonarEncendido() {
  for (const el of luces ? [...letras, luces] : letras) {
    const anim = el.getAnimations().find((a) => a instanceof CSSAnimation && a.animationName.startsWith('neon-'));
    if (!anim) continue;
    const retraso = Number(anim.effect?.getTiming().delay ?? 0);
    const transcurrido = Number(anim.currentTime ?? 0);
    for (const f of AJUSTES.parpadeos) {
      const espera = retraso + AJUSTES.encendido * f - transcurrido;
      if (espera > 0) window.setTimeout(() => chispazo(0.8), espera);
    }
  }
}

function iniciar() {
  if (!letras.length || !hero) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // El audio se habilita con la primera interacción (regla de los navegadores).
  const habilitar = () => activarAudio();
  for (const evento of ['pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(evento, habilitar, { passive: true });
  }

  sonarEncendido();

  let heroVisible = true;
  new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(hero);

  const siguiente = () => {
    const [min, max] = AJUSTES.pausa;
    window.setTimeout(
      () => {
        const enSuLugar = !raiz.dataset.logo || raiz.dataset.logo === 'hero';
        const encendidas = letras.filter((el) => !el.getAnimations().some((a) => a.playState === 'running'));
        // El aro solo puede fallar cuando ya terminó su encendido (su animación propia, sin los giros).
        const anilloListo = anillo && !anillo.getAnimations().some((a) => a.playState === 'running');
        if (heroVisible && enSuLugar && !document.hidden) {
          if (anilloListo && Math.random() < 0.25) fallarAnillo(anillo);
          else if (encendidas.length) fallar(encendidas[Math.floor(Math.random() * encendidas.length)]);
        }
        siguiente();
      },
      min + Math.random() * (max - min),
    );
  };
  siguiente();
}

iniciar();

// Módulo (sin exportaciones) para que sus constantes no choquen con las de hilo.ts.
export {};
