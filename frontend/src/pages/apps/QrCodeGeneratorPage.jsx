import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import AppPageLayout from '../../components/apps/AppPageLayout';
import { TextField, SelectField, Tabs, ResetButton, inputClass } from '../../components/apps/FormControls';
import {
  validateUrl,
  buildVCard,
  buildWifi,
  buildMailto,
  isValidEmail,
  qrColorWarning,
  logoImageSize,
  utf8ByteLength,
  QR_BYTE_CAPACITY,
} from '../../lib/qr';

// Carried over from the original QR artifact's dark theme: deep navy page,
// translucent slate cards, blue→cyan accent gradient, light gray text.
// The code itself defaults to dark navy on white so it always scans.
const PROFILE_PIC = '/profilepic.webp';
const DEFAULT_FG = '#0a1126';
const DEFAULT_BG = '#ffffff';
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const TABS = [
  { value: 'url', label: 'URL' },
  { value: 'text', label: 'Text' },
  { value: 'contact', label: 'Contact' },
  { value: 'wifi', label: 'Wi-Fi' },
  { value: 'email', label: 'Email' },
];

const DEFAULTS = {
  url: 'https://codebyced.com',
  text: '',
  contact: { firstName: '', lastName: '', phone: '', email: '', organization: '', title: '', website: '' },
  wifi: { ssid: '', password: '', security: 'WPA', hidden: false },
  email: { to: '', subject: '', body: '' },
  fg: DEFAULT_FG,
  bg: DEFAULT_BG,
  dotType: 'square',
  cornerType: 'square',
  size: 512,
  ecl: 'M',
  logoOn: false,
  logoSrc: PROFILE_PIC,
  logoName: '',
};

const DOT_STYLES = [
  { value: 'square', label: 'Square' },
  { value: 'rounded', label: 'Rounded' },
  { value: 'dots', label: 'Dots' },
];

const CORNER_STYLES = [
  { value: 'square', label: 'Square' },
  { value: 'extra-rounded', label: 'Rounded' },
  { value: 'dot', label: 'Circle' },
];

const ECL_OPTIONS = [
  { value: 'L', label: 'Low (7%)' },
  { value: 'M', label: 'Medium (15%)' },
  { value: 'Q', label: 'Quartile (25%)' },
  { value: 'H', label: 'High (30%)' },
];

const FAQS = [
  {
    q: 'Do the QR codes expire?',
    a: 'No. These are static QR codes: the link, text or contact details are stored inside the pattern itself, not on a server. They keep working as long as the content they point to exists. The trade-off is that you cannot change the destination later, so double-check before you print.',
  },
  {
    q: 'Is anything I enter stored or uploaded?',
    a: 'No. The code is generated in your browser. Your text, Wi-Fi password and any logo you upload are read locally on your device and never sent to CodeByCed or anyone else. Closing the tab clears everything.',
  },
  {
    q: 'Should I download PNG or SVG?',
    a: 'Use PNG for websites, documents, social posts and anything on screen. Use SVG for print and design work such as flyers, signs, packaging and business cards, because SVG is a vector format that stays sharp at any size.',
  },
  {
    q: 'Why does adding a logo change the error correction to High?',
    a: 'A logo covers part of the pattern. High error correction stores enough redundant data to rebuild up to about 30% of the code, so it can still be read with the center hidden. The generator also keeps the logo at or under 25% of the code width to leave a safe margin.',
  },
  {
    q: 'My QR code will not scan. What should I check?',
    a: 'Make sure the dots are much darker than the background (dark on light works best), the code is printed at least 2 cm (about 0.8 inch) wide, there is a blank border around it, and the content is not too long. Long text and big vCards create dense codes that are harder to scan, so shorten them if you can.',
  },
];

function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return [copied, copy];
}

const QrCodeGeneratorPage = () => {
  const [tab, setTab] = useState('url');
  const [s, setS] = useState(DEFAULTS);
  const [uploadError, setUploadError] = useState('');
  const [copied, copy] = useCopy();
  const previewRef = useRef(null);
  const qrRef = useRef(null);

  const set = (key, value) => setS((prev) => ({ ...prev, [key]: value }));
  const setNested = (group, key, value) => setS((prev) => ({ ...prev, [group]: { ...prev[group], [key]: value } }));
  const reset = () => {
    setS(DEFAULTS);
    setUploadError('');
  };

  const ecl = s.logoOn ? 'H' : s.ecl;

  /* ---------- Encoded data + validation for the active tab ---------- */
  const encoded = useMemo(() => {
    const errors = {};
    let data = '';
    if (tab === 'url') {
      const v = validateUrl(s.url);
      if (!v.valid) errors.url = v.error;
      data = v.url;
    } else if (tab === 'text') {
      if (!s.text.trim()) errors.text = 'Enter some text to encode.';
      data = s.text;
    } else if (tab === 'contact') {
      const c = s.contact;
      if (![c.firstName, c.lastName, c.organization].some((x) => x.trim())) {
        errors.firstName = 'Enter a first name, last name or organization.';
      }
      if (c.email.trim() && !isValidEmail(c.email)) errors.email = 'Enter a valid email address.';
      if (c.phone.trim() && !/^[+()\d\s.\-x#*]{3,}$/i.test(c.phone.trim())) errors.phone = 'Use digits, spaces, +, -, ( and ) only.';
      if (c.website.trim()) {
        const w = validateUrl(c.website);
        if (!w.valid) errors.website = w.error;
      }
      data = buildVCard(c);
    } else if (tab === 'wifi') {
      const w = s.wifi;
      if (!w.ssid) errors.ssid = 'Enter the network name (SSID).';
      else if (utf8ByteLength(w.ssid) > 32) errors.ssid = 'Network names (SSIDs) can be at most 32 bytes long.';
      if (w.security === 'WPA' && w.password.length > 0 && (w.password.length < 8 || w.password.length > 63)) {
        errors.password = 'WPA passwords are 8 to 63 characters.';
      }
      if (w.security !== 'nopass' && !w.password) errors.password = 'Enter the network password, or choose None.';
      data = buildWifi(w);
    } else if (tab === 'email') {
      const e = s.email;
      const recipients = e.to.split(',').map((x) => x.trim()).filter(Boolean);
      if (!recipients.length) errors.to = 'Enter an email address.';
      else if (!recipients.every(isValidEmail)) errors.to = 'Enter valid email addresses, separated by commas.';
      data = buildMailto(e);
    }
    const bytes = utf8ByteLength(data);
    const capacity = QR_BYTE_CAPACITY[ecl];
    const tooLong = bytes > capacity;
    return { data, errors, bytes, capacity, tooLong, valid: !Object.keys(errors).length && !tooLong && data.length > 0 };
  }, [tab, s.url, s.text, s.contact, s.wifi, s.email, ecl]);

  const colorWarning = qrColorWarning(s.fg, s.bg);

  /* ---------- qr-code-styling options ---------- */
  const options = useMemo(
    () => ({
      type: 'canvas',
      width: s.size,
      height: s.size,
      margin: Math.round(s.size * 0.04),
      data: encoded.valid ? encoded.data : 'https://codebyced.com',
      image: s.logoOn ? s.logoSrc : undefined,
      qrOptions: { errorCorrectionLevel: ecl, mode: 'Byte' },
      imageOptions: { hideBackgroundDots: true, imageSize: logoImageSize(0.25, 'H'), margin: 2, crossOrigin: 'anonymous' },
      dotsOptions: { type: s.dotType, color: s.fg },
      cornersSquareOptions: { type: s.cornerType, color: s.fg },
      cornersDotOptions: { type: s.cornerType === 'square' ? 'square' : 'dot', color: s.fg },
      backgroundOptions: { color: s.bg },
    }),
    [s.size, s.logoOn, s.logoSrc, s.dotType, s.cornerType, s.fg, s.bg, ecl, encoded.valid, encoded.data]
  );

  useEffect(() => {
    if (!qrRef.current) {
      qrRef.current = new QRCodeStyling(options);
      if (previewRef.current) {
        previewRef.current.innerHTML = '';
        qrRef.current.append(previewRef.current);
      }
    } else {
      qrRef.current.update(options);
    }
  }, [options]);

  const download = (extension) => {
    if (!encoded.valid || !qrRef.current) return;
    qrRef.current.download({ name: 'qr-code', extension });
  };

  const onLogoFile = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Choose an image file (PNG, JPG, SVG or WebP).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError('That image is larger than 5 MB. Choose a smaller one.');
      return;
    }
    // Read locally with FileReader: the image never leaves this device.
    const reader = new FileReader();
    reader.onload = () => {
      setUploadError('');
      setS((prev) => ({ ...prev, logoSrc: String(reader.result), logoName: file.name, logoOn: true }));
    };
    reader.onerror = () => setUploadError('Could not read that file. Try another image.');
    reader.readAsDataURL(file);
  };

  const err = encoded.errors;
  const cardClass = 'backdrop-blur-sm bg-gray-900/80 border border-gray-800 rounded-xl p-5 md:p-6';
  const actionBtn =
    'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed';

  /* ---------- Tab panels ---------- */
  const panel = {
    url: (
      <TextField
        id="qr-url"
        label="Website URL"
        value={s.url}
        onChange={(v) => set('url', v)}
        error={err.url}
        placeholder="example.com/page"
        hint="We add https:// automatically if you leave it off."
        type="url"
      />
    ),
    text: (
      <div>
        <label htmlFor="qr-text" className="block text-sm font-medium text-gray-200 mb-1.5">
          Text
        </label>
        <textarea
          id="qr-text"
          rows={5}
          value={s.text}
          onChange={(e) => set('text', e.target.value)}
          placeholder="Type a message, a code, a short note…"
          aria-invalid={err.text ? 'true' : 'false'}
          aria-describedby="qr-text-count"
          className={`${inputClass} ${err.text || encoded.tooLong ? 'border-red-500/80' : 'border-gray-700'} resize-y`}
        />
        <p id="qr-text-count" className={`mt-1.5 text-xs ${encoded.tooLong ? 'text-red-400' : 'text-gray-400'}`}>
          {s.text.length.toLocaleString()} characters · {encoded.bytes.toLocaleString()} / {encoded.capacity.toLocaleString()} bytes
        </p>
        {err.text && <p className="mt-1 text-sm text-red-400" role="alert">{err.text}</p>}
      </div>
    ),
    contact: (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          ['firstName', 'First name', 'Jane', 'given-name'],
          ['lastName', 'Last name', 'Doe', 'family-name'],
          ['phone', 'Phone', '+1 555 010 0000', 'tel', 'tel'],
          ['email', 'Email', 'jane@example.com', 'email', 'email'],
          ['organization', 'Organization', 'Acme Inc.', 'organization'],
          ['title', 'Job title', 'Founder', 'organization-title'],
        ].map(([key, label, ph, ac, type]) => (
          <TextField
            key={key}
            id={`qr-contact-${key}`}
            label={label}
            value={s.contact[key]}
            onChange={(v) => setNested('contact', key, v)}
            error={err[key]}
            placeholder={ph}
            autoComplete={ac}
            type={type || 'text'}
          />
        ))}
        <div className="sm:col-span-2">
          <TextField
            id="qr-contact-website"
            label="Website"
            value={s.contact.website}
            onChange={(v) => setNested('contact', 'website', v)}
            error={err.website}
            placeholder="example.com"
            autoComplete="url"
          />
        </div>
      </div>
    ),
    wifi: (
      <div className="space-y-4">
        <TextField id="qr-wifi-ssid" label="Network name (SSID)" value={s.wifi.ssid} onChange={(v) => setNested('wifi', 'ssid', v)} error={err.ssid} placeholder="MyHomeWiFi" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <SelectField
            id="qr-wifi-security"
            label="Security"
            value={s.wifi.security}
            onChange={(v) => setNested('wifi', 'security', v)}
            options={[
              { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
              { value: 'WEP', label: 'WEP' },
              { value: 'nopass', label: 'None (open network)' },
            ]}
          />
          {s.wifi.security !== 'nopass' && (
            <TextField id="qr-wifi-password" label="Password" value={s.wifi.password} onChange={(v) => setNested('wifi', 'password', v)} error={err.password} placeholder="Network password" />
          )}
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-gray-200 cursor-pointer">
          <input
            type="checkbox"
            checked={s.wifi.hidden}
            onChange={(e) => setNested('wifi', 'hidden', e.target.checked)}
            className="w-4 h-4 rounded accent-cyan-400"
          />
          Hidden network
        </label>
      </div>
    ),
    email: (
      <div className="space-y-4">
        <TextField id="qr-email-to" label="To" value={s.email.to} onChange={(v) => setNested('email', 'to', v)} error={err.to} placeholder="hello@example.com" type="email" autoComplete="email" hint="Separate multiple addresses with commas." />
        <TextField id="qr-email-subject" label="Subject" value={s.email.subject} onChange={(v) => setNested('email', 'subject', v)} placeholder="Quick question" />
        <div>
          <label htmlFor="qr-email-body" className="block text-sm font-medium text-gray-200 mb-1.5">
            Message
          </label>
          <textarea
            id="qr-email-body"
            rows={4}
            value={s.email.body}
            onChange={(e) => setNested('email', 'body', e.target.value)}
            placeholder="Hi! I scanned your QR code…"
            className={`${inputClass} border-gray-700 resize-y`}
          />
        </div>
      </div>
    ),
  };

  const tool = (
    <section
      aria-label="QR code generator"
      className="rounded-2xl border border-blue-500/20 bg-gradient-to-br from-[#060d1c] via-[#0a1126] to-[#0b1437] p-3 sm:p-5 md:p-6 shadow-2xl shadow-blue-900/20"
    >
      <div className="grid lg:grid-cols-5 gap-5">
        {/* ---------- Inputs ---------- */}
        <div className="lg:col-span-3 space-y-5">
          <div className={cardClass}>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-semibold text-gray-100">1. Choose your content</h2>
              <ResetButton onClick={reset} />
            </div>
            <Tabs id="qr" label="QR code content type" tabs={TABS} active={tab} onChange={setTab} />
            <div id="qr-panel" role="tabpanel" aria-labelledby={`qr-tab-${tab}`} className="mt-5">
              {panel[tab]}
              {encoded.tooLong && tab !== 'text' && (
                <p className="mt-3 text-sm text-red-400" role="alert">
                  This content is {encoded.bytes.toLocaleString()} bytes, more than the {encoded.capacity.toLocaleString()} a QR code can hold at this error-correction level. Shorten it.
                </p>
              )}
            </div>
          </div>

          <div className={cardClass}>
            <h2 className="text-lg font-semibold text-gray-100 mb-4">2. Customize</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qr-fg" className="block text-sm font-medium text-gray-200 mb-1.5">Foreground (dots)</label>
                <div className="flex items-center gap-3">
                  <input id="qr-fg" type="color" value={s.fg} onChange={(e) => set('fg', e.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-gray-700 bg-black/40 p-1" />
                  <span className="font-mono text-sm text-gray-300">{s.fg}</span>
                </div>
              </div>
              <div>
                <label htmlFor="qr-bg" className="block text-sm font-medium text-gray-200 mb-1.5">Background</label>
                <div className="flex items-center gap-3">
                  <input id="qr-bg" type="color" value={s.bg} onChange={(e) => set('bg', e.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-gray-700 bg-black/40 p-1" />
                  <span className="font-mono text-sm text-gray-300">{s.bg}</span>
                </div>
              </div>
              {colorWarning && (
                <p className="sm:col-span-2 rounded-lg border border-yellow-600/40 bg-yellow-900/20 px-3 py-2 text-sm text-yellow-200" role="status">
                  {colorWarning}
                </p>
              )}
              <SelectField
                id="qr-dots"
                label="Dot style"
                value={s.dotType}
                onChange={(v) => set('dotType', v)}
                options={DOT_STYLES}
                hint={s.dotType === 'dots' ? 'Round dots are harder for some scanners to read, especially with long content. Test before printing.' : undefined}
              />
              <SelectField id="qr-corners" label="Corner style" value={s.cornerType} onChange={(v) => set('cornerType', v)} options={CORNER_STYLES} />
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="qr-size" className="text-sm font-medium text-gray-200">Download size</label>
                  <span className="text-sm font-semibold text-cyan-300" aria-hidden="true">{s.size} × {s.size} px</span>
                </div>
                <input
                  id="qr-size"
                  type="range"
                  min={256}
                  max={1024}
                  step={32}
                  value={s.size}
                  onChange={(e) => set('size', Number(e.target.value))}
                  aria-valuetext={`${s.size} by ${s.size} pixels`}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
              <SelectField
                id="qr-ecl"
                label="Error correction"
                value={ecl}
                onChange={(v) => set('ecl', v)}
                options={ECL_OPTIONS}
                hint={s.logoOn ? 'Locked to High while a logo is on.' : 'Higher survives more damage but makes a denser code.'}
              />
              <div className="flex flex-col justify-start">
                <span className="block text-sm font-medium text-gray-200 mb-1.5" id="qr-logo-label">Center logo</span>
                <label className="inline-flex items-center gap-3 cursor-pointer h-11">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-checked={s.logoOn}
                    aria-labelledby="qr-logo-label"
                    checked={s.logoOn}
                    onChange={(e) => set('logoOn', e.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="relative w-11 h-6 rounded-full bg-gray-700 transition-colors peer-checked:bg-gradient-to-r peer-checked:from-blue-600 peer-checked:to-cyan-500 peer-focus-visible:ring-2 peer-focus-visible:ring-cyan-400 after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" aria-hidden="true" />
                  <span className="text-sm text-gray-200">Add logo in center</span>
                </label>
              </div>
              {s.logoOn && (
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 rounded-lg border border-gray-800 bg-black/30 p-3">
                  <img src={s.logoSrc} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-700" />
                  <span className="text-sm text-gray-300 flex-1 min-w-[8rem] break-all">{s.logoName || 'Default: Ced’s profile picture'}</span>
                  <label htmlFor="qr-logo-file" className="cursor-pointer bg-gray-800 hover:bg-gray-700 text-gray-100 px-3 py-2 rounded-lg border border-gray-700 text-sm focus-within:ring-2 focus-within:ring-cyan-400">
                    Upload your own
                    <input id="qr-logo-file" type="file" accept="image/*" onChange={onLogoFile} className="sr-only" />
                  </label>
                  {s.logoName && (
                    <button type="button" onClick={() => setS((p) => ({ ...p, logoSrc: PROFILE_PIC, logoName: '' }))} className="text-sm text-cyan-400 hover:text-cyan-300">
                      Use default
                    </button>
                  )}
                  <p className="w-full text-xs text-gray-400">Your image is read on this device only and is never uploaded. The logo is kept to 25% of the code width or less.</p>
                </div>
              )}
              {uploadError && <p className="sm:col-span-2 text-sm text-red-400" role="alert">{uploadError}</p>}
            </div>
          </div>
        </div>

        {/* ---------- Preview ---------- */}
        <div className="lg:col-span-2">
          <div className={`${cardClass} lg:sticky lg:top-24`}>
            <h2 className="text-lg font-semibold text-gray-100 mb-4">3. Preview &amp; download</h2>
            <div className="relative mx-auto w-full max-w-[320px] aspect-square rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 p-[3px] shadow-glow">
              <div className="w-full h-full rounded-2xl overflow-hidden flex items-center justify-center" style={{ background: s.bg }}>
                <div
                  ref={previewRef}
                  className={`w-full h-full [&_canvas]:w-full [&_canvas]:h-full ${encoded.valid ? '' : 'opacity-10 blur-[2px]'}`}
                  role="img"
                  aria-label={encoded.valid ? `QR code for: ${encoded.data.slice(0, 120)}` : 'QR code preview unavailable'}
                />
              </div>
              {!encoded.valid && (
                <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                  <p className="rounded-lg bg-gray-900/90 px-3 py-2 text-sm text-gray-100">Fill in the fields on the left to generate your code.</p>
                </div>
              )}
            </div>

            <div aria-live="polite" className="mt-3 text-center text-xs text-gray-400 min-h-[1rem]">
              {encoded.valid ? `${TABS.find((t) => t.value === tab).label} code · ${encoded.bytes} bytes · error correction ${ecl}` : ''}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-2 gap-2">
              <button type="button" onClick={() => download('png')} disabled={!encoded.valid} className={`${actionBtn} bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:shadow-lg hover:shadow-cyan-900/40`}>
                Download PNG
              </button>
              <button type="button" onClick={() => download('svg')} disabled={!encoded.valid} className={`${actionBtn} bg-gray-800 hover:bg-gray-700 text-gray-100 border border-gray-700`}>
                Download SVG
              </button>
              <button type="button" onClick={() => copy(encoded.data)} disabled={!encoded.valid} className={`${actionBtn} lg:col-span-2 bg-gray-800 hover:bg-gray-700 text-gray-100 border border-gray-700`}>
                {copied ? 'Copied!' : 'Copy Data'}
              </button>
            </div>
            <p className="sr-only" aria-live="assertive">{copied ? 'Copied to clipboard' : ''}</p>

            {encoded.valid && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-gray-300 hover:text-white">Show encoded data</summary>
                <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-black/40 p-3 text-xs text-cyan-200">{encoded.data}</pre>
              </details>
            )}
          </div>
        </div>
      </div>

      <p className="mt-5 text-center text-sm text-gray-400">Generate QR codes instantly • No data stored • Free to use</p>
    </section>
  );

  return (
    <AppPageLayout
      slug="qr-code-generator"
      metaTitle="Free QR Code Generator with Logo: URL, Wi-Fi, vCard | CodeByCed"
      metaDescription="Create free QR codes for links, text, contact cards, Wi-Fi and email. Pick colors and dot styles, add a logo, and download PNG or SVG. Runs in your browser; nothing is stored."
      heading="QR Code Generator"
      headingAside={
        <img
          src={PROFILE_PIC}
          alt="Cedrick Carter"
          width={56}
          height={56}
          className="w-12 h-12 md:w-14 md:h-14 rounded-full object-cover border-2 border-cyan-400 shadow-lg shadow-cyan-500/20"
        />
      }
      intro="Create a free QR code for a link, text, contact card, Wi-Fi network or email, customize it, and download it as PNG or SVG."
      tool={tool}
      faqs={FAQS}
      ogImage="https://codebyced.com/images/qr-code.png"
    >
      <h2>How to use this tool</h2>
      <p>
        Making a QR code takes three steps, and the preview updates as you type so you can see exactly what you will get.
      </p>
      <ol>
        <li>
          <strong>Pick a content type.</strong> Use <em>URL</em> for a website, menu, booking page or review link.
          Use <em>Text</em> for a short message, a coupon code or instructions. Use <em>Contact</em> to make a digital
          business card that phones save straight to their address book. Use <em>Wi-Fi</em> so guests can join your
          network without typing a password. Use <em>Email</em> to open a pre-addressed message with a subject and body
          already filled in.
        </li>
        <li>
          <strong>Customize the look.</strong> Choose dot and background colors, a dot style and a corner style, and
          the download size from 256 to 1024 pixels. Turn on <em>Add logo in center</em> to place a picture in the
          middle. My profile picture is the default, and you can upload your own image instead.
        </li>
        <li>
          <strong>Download or copy.</strong> Download a PNG for screens or an SVG for print. <em>Copy Data</em> copies
          the exact text stored in the code, which is useful for checking a Wi-Fi string or a vCard.
        </li>
      </ol>
      <p>
        Before you print a batch of flyers, test the code with two or three different phones. Point the camera at the
        screen and make sure it opens the right thing.
      </p>

      <h2>How it works</h2>
      <p>
        A QR code is a grid of dark and light squares, called modules, that stores text using a standard (ISO/IEC 18004)
        every phone camera understands. Whatever you enter is first turned into a plain string, and that string is
        what gets encoded:
      </p>
      <ul>
        <li><strong>URL:</strong> the address itself. If you leave off the scheme, <code>https://</code> is added so phones treat it as a link.</li>
        <li>
          <strong>Contact:</strong> a vCard 3.0 record such as <code>BEGIN:VCARD</code>, <code>VERSION:3.0</code>,{' '}
          <code>N:Doe;Jane;;;</code>, <code>FN:Jane Doe</code>, then phone, email, organization, title and website.
          Commas, semicolons, backslashes and line breaks are escaped so a name like “Smith, Jr.” does not break the card.
        </li>
        <li>
          <strong>Wi-Fi:</strong> the widely supported format <code>WIFI:T:WPA;S:network;P:password;H:false;;</code>.
          Special characters (<code>; , : \ "</code>) in the name or password get a backslash in front of them.
        </li>
        <li><strong>Email:</strong> a <code>mailto:</code> link with the subject and body percent-encoded.</li>
      </ul>
      <p>
        The generator then adds error-correction data using Reed–Solomon codes. This redundancy lets a scanner rebuild
        missing parts of the pattern: about 7% at level Low, 15% at Medium, 25% at Quartile and 30% at High. That is
        what makes a center logo possible. When you turn the logo on, the level is locked to High and the logo is kept
        to 25% of the code width or less, so the hidden area stays well inside what can be recovered.
      </p>
      <p>
        Everything runs in your browser with JavaScript. There is no server involved, so your Wi-Fi password, contact
        details and uploaded logo never leave your device.
      </p>

      <h2>Worked example with the default values</h2>
      <p>
        When the page loads, the URL tab contains <code>https://codebyced.com</code>, the dots are dark navy
        (<code>#0a1126</code>) on white (<code>#ffffff</code>), the dot and corner styles are square, the size is
        512 × 512 pixels and error correction is Medium. That URL is 21 bytes, so the code fits in one of the smallest
        QR versions and scans instantly, even from a distance. The colors have a contrast ratio of about 18.7:1, far above
        the 4:1 minimum this tool checks for.
      </p>
      <p>
        Now switch on the logo. Error correction jumps to High, which makes the pattern a little denser, and my profile
        picture appears in a cleared square in the middle, taking up less than a quarter of the width. Scan it and you
        will still land on codebyced.com. Type <code>codebyced.com/apps</code> without the https and the tool adds it for
        you; type something that is not a web address and you will see a short message explaining what to fix.
      </p>

      <h2>Tips for codes that always scan</h2>
      <ul>
        <li>Keep dark dots on a light background. Inverted or pastel codes fail on many phones.</li>
        <li>Leave a quiet border around the code. The download includes one, so do not crop it.</li>
        <li>Print at least 2 cm (0.8 inch) wide, and bigger for posters that people scan from far away.</li>
        <li>Shorter content makes a simpler, more reliable code. Use a short link for long URLs.</li>
      </ul>
    </AppPageLayout>
  );
};

export default QrCodeGeneratorPage;
