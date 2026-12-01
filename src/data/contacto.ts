// Datos de contacto de Prime Code: un solo lugar para cambiarlos.
// PENDIENTE: son de ejemplo (diseño). Reemplazar por los reales antes de publicar.

export const correo = 'hola@primecode.pe';

/** Número de WhatsApp en formato internacional, sin "+" ni espacios (ej. 51987654321). */
export const whatsappNumero = '';

export const redes = [
  { nombre: 'WhatsApp', href: `https://wa.me/${whatsappNumero}` },
  { nombre: 'Instagram', href: 'https://instagram.com/' },
  { nombre: 'Facebook', href: 'https://facebook.com/' },
] as const;

/** Destino del botón "Agenda una reunión" del Footer. PENDIENTE: definir (WhatsApp, calendario…). */
export const agendaHref = '#';

/** Página de política de privacidad (Ley 29733). PENDIENTE: la página todavía no existe. */
export const privacidadHref = '/privacidad';
