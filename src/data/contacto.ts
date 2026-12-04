// Datos de contacto de Prime Code: un solo lugar para cambiarlos.

export const correo = 'gerencia@prime-code.net';

/** Teléfono para mostrar. */
export const telefono = '+51 933 509 738';

/** Número de WhatsApp en formato internacional, sin "+" ni espacios. */
export const whatsappNumero = '51933509738';
export const whatsappHref = `https://wa.me/${whatsappNumero}`;

export const redes = [
  { nombre: 'WhatsApp', href: whatsappHref },
  { nombre: 'Instagram', href: 'https://www.instagram.com/prime_code.tech/' },
  { nombre: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61596526883753' },
] as const;

/** Destino del botón "Agenda una reunión" del Footer: por ahora, WhatsApp. */
export const agendaHref = whatsappHref;

/** Página de política de privacidad (Ley 29733). PENDIENTE: la página todavía no existe. */
export const privacidadHref = '/privacidad';
