import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import {
  normalizeUrl,
  validateUrl,
  buildVCard,
  escapeVCardValue,
  buildWifi,
  escapeWifiValue,
  buildMailto,
  isValidEmail,
  contrastRatio,
  qrColorWarning,
  logoImageSize,
  logoHiddenModules,
  utf8ByteLength,
  MAX_LOGO_WIDTH_FRACTION,
} from './qr';

describe('URL', () => {
  test('auto-adds https://', () => {
    expect(normalizeUrl('codebyced.com')).toBe('https://codebyced.com');
    expect(normalizeUrl('  http://a.io ')).toBe('http://a.io');
    expect(normalizeUrl('')).toBe('');
  });

  test('validates', () => {
    expect(validateUrl('codebyced.com/apps?x=1').valid).toBe(true);
    expect(validateUrl('https://sub.example.co.uk').valid).toBe(true);
    expect(validateUrl('not a url').valid).toBe(false);
    expect(validateUrl('hello').valid).toBe(false);
    expect(validateUrl('ftp://example.com').valid).toBe(false);
    expect(validateUrl('').valid).toBe(false);
  });
});

describe('vCard 3.0', () => {
  test('escapes special characters', () => {
    expect(escapeVCardValue('a;b,c\\d\ne')).toBe('a\\;b\\,c\\\\d\\ne');
    // Colons and quotes are legal in vCard 3.0 text values and stay as-is.
    expect(escapeVCardValue('Time: "now"')).toBe('Time: "now"');
  });

  test('builds a full card with CRLF line endings', () => {
    const v = buildVCard({
      firstName: 'Ced',
      lastName: "O'Neil; Jr.",
      phone: '+1 (555) 010-0000',
      email: 'ced@example.com',
      organization: 'CodeByCed, LLC',
      title: 'Dev: "Lead"',
      website: 'codebyced.com',
    });
    expect(v.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      "N:O'Neil\\; Jr.;Ced;;;",
      "FN:Ced O'Neil\\; Jr.",
      'ORG:CodeByCed\\, LLC',
      'TITLE:Dev: "Lead"',
      'TEL;TYPE=CELL:+1 (555) 010-0000',
      'EMAIL;TYPE=INTERNET:ced@example.com',
      'URL:https://codebyced.com',
      'END:VCARD',
    ]);
  });

  test('omits empty fields and falls back for FN', () => {
    const v = buildVCard({ organization: 'Acme' });
    expect(v).toContain('FN:Acme');
    expect(v).not.toContain('TEL');
    expect(v).not.toContain('EMAIL');
  });

  test('backslashes are escaped first (no double escaping)', () => {
    expect(buildVCard({ firstName: 'a\\;b' })).toContain('N:;a\\\\\\;b;;;');
  });
});

describe('Wi-Fi', () => {
  test('basic WPA string', () => {
    expect(buildWifi({ ssid: 'Home', password: 'secret', security: 'WPA', hidden: false })).toBe(
      'WIFI:T:WPA;S:Home;P:secret;H:false;;'
    );
  });

  test('escapes ; , : \\ and quotes', () => {
    expect(escapeWifiValue('a;b,c:d\\e"f')).toBe('a\\;b\\,c\\:d\\\\e\\"f');
    expect(buildWifi({ ssid: 'My "Net"; 5G', password: 'p:a,s\\s', security: 'WEP', hidden: true })).toBe(
      'WIFI:T:WEP;S:My \\"Net\\"\\; 5G;P:p\\:a\\,s\\\\s;H:true;;'
    );
  });

  test('open network omits the password', () => {
    expect(buildWifi({ ssid: 'Cafe', password: 'ignored', security: 'nopass' })).toBe('WIFI:T:nopass;S:Cafe;H:false;;');
  });
});

describe('mailto', () => {
  test('encodes subject and body', () => {
    expect(buildMailto({ to: 'ced@example.com', subject: 'Hi & welcome', body: 'Line 1\nLine 2' })).toBe(
      'mailto:ced@example.com?subject=Hi%20%26%20welcome&body=Line%201%0D%0ALine%202'
    );
  });

  test('special characters ; , : \\ and quotes', () => {
    const link = buildMailto({ to: 'a@x.com, b@y.com', subject: 'a;b,c:d', body: 'He said "hi" \\o/' });
    expect(link).toBe('mailto:a@x.com,b@y.com?subject=a%3Bb%2Cc%3Ad&body=He%20said%20%22hi%22%20%5Co%2F');
    // Round-trips cleanly.
    const url = new URL(link);
    expect(url.searchParams.get('subject')).toBe('a;b,c:d');
    expect(url.searchParams.get('body')).toBe('He said "hi" \\o/');
  });

  test('to-only link has no query string', () => {
    expect(buildMailto({ to: 'ced@example.com' })).toBe('mailto:ced@example.com');
  });

  test('email validation', () => {
    expect(isValidEmail('ced@example.com')).toBe(true);
    expect(isValidEmail('ced@example')).toBe(false);
    expect(isValidEmail('ced example.com')).toBe(false);
  });
});

describe('colors', () => {
  test('contrast ratio', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrastRatio('#fff', '#fff')).toBeCloseTo(1);
    expect(qrColorWarning('#0a1126', '#ffffff')).toBeNull();
    expect(qrColorWarning('#cccccc', '#ffffff')).toMatch(/Low contrast/);
    expect(qrColorWarning('#ffffff', '#000000')).toMatch(/inverted/);
  });
});

describe('text capacity', () => {
  test('utf8ByteLength', () => {
    expect(utf8ByteLength('abc')).toBe(3);
    expect(utf8ByteLength('é')).toBe(2);
    expect(utf8ByteLength('😀')).toBe(4);
  });
});

/* ------------------------------------------------------------------ */
/* Logo: size limit + the code still decodes                            */
/* ------------------------------------------------------------------ */

// Render a QR matrix to RGBA pixels, blanking a centered block of
// `hidden` modules the way qr-code-styling does under a logo, then paint a
// solid "logo" over it. Returns what jsQR decodes.
function renderAndDecode(text, level, hidden) {
  const qr = qrcode(0, level);
  qr.addData(text, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const scale = 8;
  const quiet = 4;
  const size = (count + quiet * 2) * scale;
  const data = new Uint8ClampedArray(size * size * 4).fill(255);
  const start = Math.floor((count - hidden) / 2);
  const inLogo = (r, c) => hidden > 0 && r >= start && r < start + hidden && c >= start && c < start + hidden;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const r = Math.floor(y / scale) - quiet;
      const c = Math.floor(x / scale) - quiet;
      let dark = false;
      if (r >= 0 && c >= 0 && r < count && c < count) {
        // The logo is drawn as a mid-gray square (an image the scanner cannot read).
        if (inLogo(r, c)) {
          const i = (y * size + x) * 4;
          data[i] = 120; data[i + 1] = 120; data[i + 2] = 120;
          continue;
        }
        dark = qr.isDark(r, c);
      }
      if (dark) {
        const i = (y * size + x) * 4;
        data[i] = 10; data[i + 1] = 17; data[i + 2] = 38; // #0a1126, the default foreground
      }
    }
  }
  const result = jsQR(data, size, size);
  return { decoded: result ? result.data : null, count };
}

describe('center logo', () => {
  test('imageSize keeps the logo at or under 25% of the code width', () => {
    const imageSize = logoImageSize(MAX_LOGO_WIDTH_FRACTION, 'H');
    expect(imageSize).toBeGreaterThan(0.2);
    expect(imageSize).toBeLessThanOrEqual(0.25 ** 2 / 0.3);
    for (let count = 21; count <= 177; count += 4) {
      expect(logoHiddenModules(count, imageSize, 'H') / count).toBeLessThanOrEqual(MAX_LOGO_WIDTH_FRACTION);
    }
  });

  test('"https://codebyced.com" with the logo on (level H) still decodes', () => {
    const text = 'https://codebyced.com';
    const qr = qrcode(0, 'H');
    qr.addData(text, 'Byte');
    qr.make();
    const hidden = logoHiddenModules(qr.getModuleCount(), logoImageSize(), 'H');
    expect(hidden).toBeGreaterThan(0);
    const { decoded } = renderAndDecode(text, 'H', hidden);
    expect(decoded).toBe(text);
  });

  test('longer payloads with the logo still decode', () => {
    const vcard = buildVCard({
      firstName: 'Cedrick',
      lastName: 'Carter',
      email: 'hello@codebyced.com',
      organization: 'CodeByCed',
      website: 'codebyced.com',
    });
    [vcard, buildWifi({ ssid: 'Office; 5G', password: 'p@ss:word' })].forEach((text) => {
      const qr = qrcode(0, 'H');
      qr.addData(text, 'Byte');
      qr.make();
      const hidden = logoHiddenModules(qr.getModuleCount(), logoImageSize(), 'H');
      expect(renderAndDecode(text, 'H', hidden).decoded).toBe(text);
    });
  });
});
