export const siteConfig = {
  name: "Representaciones Guerra",
  legalName: "Representaciones Guerra S.A.C.",
  shortName: "Repreguerra",
  tagline: "Tecnología Eléctrica, Seguridad y Telecomunicaciones",
  foundedYear: 2007,
  facebookUrl: "https://www.facebook.com/repreguerra.pe/",
  address: "Jr. Pachitea 373, Lima 15001",
  addressShort: "Jr. Pachitea 373, Cercado de Lima",
  email: "repre_guerra@hotmail.com",
  mapsUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3901.8369471706396!2d-77.03620692539448!3d-12.054737388182645!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x9105c9b422f21afb%3A0x7ce6c715a53b6061!2sRepresentaciones%20Guerra%20S.A.C.!5e0!3m2!1ses!2spe!4v1780292970276!5m2!1ses!2spe",
  hours: [
    { days: "Lunes a Viernes", time: "9:30 AM – 6:00 PM" },
    { days: "Sábados", time: "9:30 AM – 4:00 PM" },
    { days: "Domingos", time: "Cerrado" },
  ],
  whatsappNumbers: [
    { label: "Atención Principal", number: "51998264982" },
    { label: "Ventas 2", number: "51998244613" },
    { label: "Ventas 3", number: "51991286460" },
  ]
};

/** Temas disponibles en el formulario de cotización (/contacto). */
export const QUOTE_TOPICS = [
  "Cotización de productos",
  "Instalación y soporte técnico",
  "Videoporteros e intercomunicadores",
  "Sistemas telefónicos",
  "Cercos eléctricos y seguridad",
  "Materiales eléctricos",
  "Proyecto / compra al por mayor",
  "Otro",
] as const;

/** Años de trayectoria calculados a partir del año de fundación. */
export function getYearsOfExperience(): number {
  return new Date().getFullYear() - siteConfig.foundedYear;
}

/** Formatea un número de WhatsApp (51998264982 → +51 998 264 982). */
export function formatPhone(number: string): string {
  const digits = number.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("51")) {
    return `+51 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`;
  }
  return `+${digits}`;
}

/** Construye un enlace wa.me con mensaje prellenado. */
export function buildWhatsAppUrl(message: string, number?: string): string {
  const phone = (number ?? siteConfig.whatsappNumbers[0].number).replace(/\D/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
