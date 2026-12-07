// Botón "Cotizar" del Hero (data-guino-boton): la modelo guiña un ojo y después la página va a Contacto.
// El ojo cerrado es una imagen recortada sobre el retrato (data-guino en Hero.astro) que aparece un
// instante: se cierra rápido, se queda cerrado y vuelve a abrirse. El salto a #contacto espera a que el
// ojo empiece a abrirse, para que el guiño se vea. Sin JS, o con prefers-reduced-motion, el enlace
// funciona normal.

const AJUSTES = {
  duracion: 650, // ms del guiño completo
  cierre: 0.12, //  fracción en que el ojo ya está cerrado
  apertura: 0.7, // fracción en que empieza a abrirse (y la página va a Contacto)
};

function iniciar() {
  const boton = document.querySelector<HTMLAnchorElement>('[data-guino-boton]');
  const ojo = document.querySelector<HTMLElement>('[data-guino]');
  if (!boton || !ojo) return;
  let guinando = false;

  boton.addEventListener('click', (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (guinando) return;
    guinando = true;

    const { duracion, cierre, apertura } = AJUSTES;
    ojo
      .animate([{ opacity: 0 }, { opacity: 1, offset: cierre }, { opacity: 1, offset: apertura }, { opacity: 0 }], {
        duration: duracion,
        easing: 'ease-in-out',
      })
      .finished.finally(() => (guinando = false));

    // A Contacto con el desplazamiento suave de la página.
    window.setTimeout(() => {
      history.pushState(null, '', boton.hash);
      document.querySelector(boton.hash)?.scrollIntoView({ block: 'start' });
    }, duracion * apertura);
  });
}

iniciar();

// Módulo (sin exportaciones) para que sus constantes no choquen con las de otros scripts.
export {};
