// Pure data-encoding helpers for the QR Code Generator.
// Builds the exact strings that get encoded (URL, vCard, Wi-Fi, mailto) and the
// sizing/contrast rules for the preview. Unit-tested in qr.test.js.

/* ------------------------------------------------------------------ */
/* Capacity                                                             */
/* ------------------------------------------------------------------ */

/** Maximum bytes a version-40 QR code holds in byte mode, per error-correction level. */
export const QR_BYTE_CAPACITY = { L: 2953, M: 2331, Q: 1663, H: 1273 };

/** Fraction of codewords each error-correction level can restore (used for logo sizing). */
export const ERROR_CORRECTION_RECOVERY = { L: 0.07, M: 0.15, Q: 0.25, H: 0.3 };

export function utf8ByteLength(text) {
  // Each %XX escape is one UTF-8 byte; works without TextEncoder (older test envs).
  const s = String(text ?? '');
  try {
    return encodeURIComponent(s).replace(/%[0-9A-F]{2}/gi, 'x').length;
  } catch {
    return s.length * 3; // lone surrogate: assume the worst case
  }
}

/* ------------------------------------------------------------------ */
/* URL                                                                  */
/* ------------------------------------------------------------------ */

/** Add https:// when no scheme is present. */
export function normalizeUrl(input) {
  const text = String(input ?? '').trim();
  if (!text) return '';
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) return text;
  if (/^(mailto|tel|sms):/i.test(text)) return text;
  return `https://${text.replace(/^\/+/, '')}`;
}

/**
 * Validate a (normalized) web URL.
 * @returns {{valid: boolean, url: string, error: string|null}}
 */
export function validateUrl(input) {
  const url = normalizeUrl(input);
  if (!url) return { valid: false, url, error: 'Enter a website address.' };
  if (/\s/.test(url)) return { valid: false, url, error: 'Web addresses cannot contain spaces.' };
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { valid: false, url, error: 'That does not look like a valid web address.' };
  }
  if (!/^https?:$/.test(parsed.protocol)) {
    return { valid: false, url, error: 'Use a web address that starts with http:// or https://.' };
  }
  const host = parsed.hostname;
  const looksLikeHost =
    host === 'localhost' ||
    /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
    /^([a-z0-9-]+\.)+[a-z][a-z0-9-]{1,}$/i.test(host) ||
    /^([a-z0-9-]+\.)+xn--[a-z0-9-]+$/i.test(host);
  if (!looksLikeHost) {
    return { valid: false, url, error: 'Include a full domain, like example.com.' };
  }
  return { valid: true, url, error: null };
}

/* ------------------------------------------------------------------ */
/* vCard 3.0                                                            */
/* ------------------------------------------------------------------ */

/** Escape a vCard 3.0 text value (RFC 2426 §4): backslash, comma, semicolon, newline. */
export function escapeVCardValue(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Build a vCard 3.0 string. Empty fields are left out. Lines end with CRLF.
 * @param {{firstName?:string,lastName?:string,phone?:string,email?:string,
 *          organization?:string,title?:string,website?:string}} c
 */
export function buildVCard(c = {}) {
  const t = (v) => String(v ?? '').trim();
  const first = t(c.firstName);
  const last = t(c.lastName);
  const phone = t(c.phone);
  const email = t(c.email);
  const org = t(c.organization);
  const title = t(c.title);
  const website = t(c.website) ? normalizeUrl(c.website) : '';

  const fullName = [first, last].filter(Boolean).join(' ') || org || email || phone;

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCardValue(last)};${escapeVCardValue(first)};;;`,
    `FN:${escapeVCardValue(fullName)}`,
  ];
  if (org) lines.push(`ORG:${escapeVCardValue(org)}`);
  if (title) lines.push(`TITLE:${escapeVCardValue(title)}`);
  if (phone) lines.push(`TEL;TYPE=CELL:${escapeVCardValue(phone)}`);
  if (email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCardValue(email)}`);
  if (website) lines.push(`URL:${escapeVCardValue(website)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n');
}

/* ------------------------------------------------------------------ */
/* Wi-Fi                                                                */
/* ------------------------------------------------------------------ */

/** Escape a Wi-Fi QR field: backslash, semicolon, comma, colon and double quote. */
export function escapeWifiValue(value) {
  return String(value ?? '').replace(/([\\;,:"])/g, '\\$1');
}

/**
 * Build a Wi-Fi network string: WIFI:T:WPA;S:name;P:pass;H:false;;
 * @param {{ssid:string, password?:string, security?:'WPA'|'WEP'|'nopass', hidden?:boolean}} w
 */
export function buildWifi({ ssid, password = '', security = 'WPA', hidden = false } = {}) {
  const type = security === 'WEP' ? 'WEP' : security === 'nopass' ? 'nopass' : 'WPA';
  const parts = [`T:${type}`, `S:${escapeWifiValue(ssid)}`];
  if (type !== 'nopass') parts.push(`P:${escapeWifiValue(password)}`);
  parts.push(`H:${hidden ? 'true' : 'false'}`);
  return `WIFI:${parts.join(';')};;`;
}

/* ------------------------------------------------------------------ */
/* Email                                                                */
/* ------------------------------------------------------------------ */

export function isValidEmail(value) {
  return /^[^\s@,;:"<>()[\]\\]+@[^\s@,;:"<>()[\]\\]+\.[^\s@,;:"<>()[\]\\]{2,}$/.test(String(value ?? '').trim());
}

/**
 * Build a mailto: link (RFC 6068). Subject and body are percent-encoded and
 * body newlines become %0D%0A.
 */
export function buildMailto({ to = '', subject = '', body = '' } = {}) {
  const recipients = String(to)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((addr) => encodeURIComponent(addr).replace(/%40/g, '@'))
    .join(',');
  const params = [];
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(String(body).replace(/\r?\n/g, '\r\n'))}`);
  return `mailto:${recipients}${params.length ? `?${params.join('&')}` : ''}`;
}

/* ------------------------------------------------------------------ */
/* Colors                                                               */
/* ------------------------------------------------------------------ */

export function hexToRgb(hex) {
  const m = String(hex ?? '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}

export function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

/** WCAG contrast ratio between two hex colors (1 to 21). */
export function contrastRatio(hexA, hexB) {
  const a = relativeLuminance(hexA);
  const b = relativeLuminance(hexB);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

/** Minimum contrast we consider reliably scannable. */
export const MIN_QR_CONTRAST = 4;

/**
 * Describe scanning problems with a color pair, or null when it is fine.
 * Light-on-dark codes are flagged because many scanner apps cannot read them.
 */
export function qrColorWarning(foreground, background) {
  const ratio = contrastRatio(foreground, background);
  if (ratio < MIN_QR_CONTRAST) {
    return `Low contrast (${ratio.toFixed(2)}:1). Aim for at least ${MIN_QR_CONTRAST}:1 so phones can scan it.`;
  }
  if (relativeLuminance(foreground) > relativeLuminance(background)) {
    return 'Light dots on a dark background are inverted, and some scanner apps cannot read them.';
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Center logo sizing                                                   */
/* ------------------------------------------------------------------ */

/** Largest logo width we allow, as a fraction of the code's width. */
export const MAX_LOGO_WIDTH_FRACTION = 0.25;

/**
 * qr-code-styling's `imageOptions.imageSize` for a logo no wider than
 * `maxWidthFraction` of the code. The library hides at most
 * floor(imageSize × recovery × count²) modules in a square-ish block, so the
 * logo's width in modules is at most sqrt(imageSize × recovery) × count.
 */
export function logoImageSize(maxWidthFraction = MAX_LOGO_WIDTH_FRACTION, level = 'H') {
  const recovery = ERROR_CORRECTION_RECOVERY[level] || ERROR_CORRECTION_RECOVERY.H;
  // Round down a little so floating-point noise can never push it over the limit.
  return Math.floor(((maxWidthFraction ** 2) / recovery) * 1000) / 1000;
}

/**
 * Mirror of qr-code-styling's logo block calculation for a square logo: how many
 * modules wide/tall the hidden area is. Used by tests to prove the logo stays
 * within the size limit and the code still decodes.
 */
export function logoHiddenModules(moduleCount, imageSize, level = 'H') {
  const recovery = ERROR_CORRECTION_RECOVERY[level] || ERROR_CORRECTION_RECOVERY.H;
  const maxHiddenDots = Math.floor(imageSize * recovery * moduleCount * moduleCount);
  if (maxHiddenDots <= 0) return 0;
  let x = Math.floor(Math.sqrt(maxHiddenDots));
  if (x <= 0) x = 1;
  const maxAxis = moduleCount - 14;
  if (maxAxis && maxAxis < x) x = maxAxis;
  if (x % 2 === 0) x -= 1;
  return x;
}
