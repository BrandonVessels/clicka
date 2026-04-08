/* ===== Tools Module ===== */
const tools = (() => {

  // ===== Hash Generator =====
  async function hash(algorithm) {
    const input = document.getElementById('hash-input')?.value;
    if (!input) { app.showToast('Enter text to hash', 'error'); return; }
    const output = document.getElementById('hash-output');
    if (!output) return;

    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(input);
      const hashBuffer = await crypto.subtle.digest(algorithm.replace('-', '-'), data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      output.textContent = `${algorithm}: ${hashHex}`;
    } catch (err) {
      // MD5 not supported natively — use simple polyfill
      if (algorithm === 'MD5') {
        output.textContent = `MD5: ${md5(input)}`;
      } else {
        output.textContent = `Error: ${err.message}`;
      }
    }
  }

  // Simple MD5 implementation
  function md5(str) {
    function safeAdd(x, y) {
      const lsw = (x & 0xffff) + (y & 0xffff);
      return (((x >> 16) + (y >> 16) + (lsw >> 16)) << 16) | (lsw & 0xffff);
    }
    function bitRotateLeft(num, cnt) { return (num << cnt) | (num >>> (32 - cnt)); }
    function md5cmn(q, a, b, x, s, t) { return safeAdd(bitRotateLeft(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b); }
    function md5ff(a, b, c, d, x, s, t) { return md5cmn((b & c) | (~b & d), a, b, x, s, t); }
    function md5gg(a, b, c, d, x, s, t) { return md5cmn((b & d) | (c & ~d), a, b, x, s, t); }
    function md5hh(a, b, c, d, x, s, t) { return md5cmn(b ^ c ^ d, a, b, x, s, t); }
    function md5ii(a, b, c, d, x, s, t) { return md5cmn(c ^ (b | ~d), a, b, x, s, t); }

    const T = [0, 0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee, 0xf57c0faf, 0x4787c62a, 0xa8304613,
      0xfd469501, 0x698098d8, 0x8b44f7af, 0xffff5bb1, 0x895cd7be, 0x6b901122, 0xfd987193, 0xa679438e,
      0x49b40821, 0xf61e2562, 0xc040b340, 0x265e5a51, 0xe9b6c7aa, 0xd62f105d, 0x02441453, 0xd8a1e681,
      0xe7d3fbc8, 0x21e1cde6, 0xc33707d6, 0xf4d50d87, 0x455a14ed, 0xa9e3e905, 0xfcefa3f8, 0x676f02d9,
      0x8d2a4c8a, 0xfffa3942, 0x8771f681, 0x6d9d6122, 0xfde5380c, 0xa4beea44, 0x4bdecfa9, 0xf6bb4b60,
      0xbebfbc70, 0x289b7ec6, 0xeaa127fa, 0xd4ef3085, 0x04881d05, 0xd9d4d039, 0xe6db99e5, 0x1fa27cf8,
      0xc4ac5665, 0xf4292244, 0x432aff97, 0xab9423a7, 0xfc93a039, 0x655b59c3, 0x8f0ccc92, 0xffeff47d,
      0x85845dd1, 0x6fa87e4f, 0xfe2ce6e0, 0xa3014314, 0x4e0811a1, 0xf7537e82, 0xbd3af235, 0x2ad7d2bb, 0xeb86d391];

    // Convert string to array of bytes
    const utf8 = unescape(encodeURIComponent(str));
    const bytes = Array.from(utf8).map(c => c.charCodeAt(0));
    const originalLength = bytes.length;

    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const bitLen = originalLength * 8;
    for (let i = 0; i < 8; i++) bytes.push((bitLen >>> (i * 8)) & 0xff);

    let a = 0x67452301, b = 0xefcdab89, c = 0x98badcfe, d = 0x10325476;

    for (let i = 0; i < bytes.length; i += 64) {
      const M = [];
      for (let j = 0; j < 16; j++) {
        M[j] = bytes[i + j * 4] | (bytes[i + j * 4 + 1] << 8) | (bytes[i + j * 4 + 2] << 16) | (bytes[i + j * 4 + 3] << 24);
      }
      let [A, B, C, D] = [a, b, c, d];

      A = md5ff(A, B, C, D, M[0], 7, T[1]);D = md5ff(D, A, B, C, M[1], 12, T[2]);C = md5ff(C, D, A, B, M[2], 17, T[3]);B = md5ff(B, C, D, A, M[3], 22, T[4]);
      A = md5ff(A, B, C, D, M[4], 7, T[5]);D = md5ff(D, A, B, C, M[5], 12, T[6]);C = md5ff(C, D, A, B, M[6], 17, T[7]);B = md5ff(B, C, D, A, M[7], 22, T[8]);
      A = md5ff(A, B, C, D, M[8], 7, T[9]);D = md5ff(D, A, B, C, M[9], 12, T[10]);C = md5ff(C, D, A, B, M[10], 17, T[11]);B = md5ff(B, C, D, A, M[11], 22, T[12]);
      A = md5ff(A, B, C, D, M[12], 7, T[13]);D = md5ff(D, A, B, C, M[13], 12, T[14]);C = md5ff(C, D, A, B, M[14], 17, T[15]);B = md5ff(B, C, D, A, M[15], 22, T[16]);

      A = md5gg(A, B, C, D, M[1], 5, T[17]);D = md5gg(D, A, B, C, M[6], 9, T[18]);C = md5gg(C, D, A, B, M[11], 14, T[19]);B = md5gg(B, C, D, A, M[0], 20, T[20]);
      A = md5gg(A, B, C, D, M[5], 5, T[21]);D = md5gg(D, A, B, C, M[10], 9, T[22]);C = md5gg(C, D, A, B, M[15], 14, T[23]);B = md5gg(B, C, D, A, M[4], 20, T[24]);
      A = md5gg(A, B, C, D, M[9], 5, T[25]);D = md5gg(D, A, B, C, M[14], 9, T[26]);C = md5gg(C, D, A, B, M[3], 14, T[27]);B = md5gg(B, C, D, A, M[8], 20, T[28]);
      A = md5gg(A, B, C, D, M[13], 5, T[29]);D = md5gg(D, A, B, C, M[2], 9, T[30]);C = md5gg(C, D, A, B, M[7], 14, T[31]);B = md5gg(B, C, D, A, M[12], 20, T[32]);

      A = md5hh(A, B, C, D, M[5], 4, T[33]);D = md5hh(D, A, B, C, M[8], 11, T[34]);C = md5hh(C, D, A, B, M[11], 16, T[35]);B = md5hh(B, C, D, A, M[14], 23, T[36]);
      A = md5hh(A, B, C, D, M[1], 4, T[37]);D = md5hh(D, A, B, C, M[4], 11, T[38]);C = md5hh(C, D, A, B, M[7], 16, T[39]);B = md5hh(B, C, D, A, M[10], 23, T[40]);
      A = md5hh(A, B, C, D, M[13], 4, T[41]);D = md5hh(D, A, B, C, M[0], 11, T[42]);C = md5hh(C, D, A, B, M[3], 16, T[43]);B = md5hh(B, C, D, A, M[6], 23, T[44]);
      A = md5hh(A, B, C, D, M[9], 4, T[45]);D = md5hh(D, A, B, C, M[12], 11, T[46]);C = md5hh(C, D, A, B, M[15], 16, T[47]);B = md5hh(B, C, D, A, M[2], 23, T[48]);

      A = md5ii(A, B, C, D, M[0], 6, T[49]);D = md5ii(D, A, B, C, M[7], 10, T[50]);C = md5ii(C, D, A, B, M[14], 15, T[51]);B = md5ii(B, C, D, A, M[5], 21, T[52]);
      A = md5ii(A, B, C, D, M[12], 6, T[53]);D = md5ii(D, A, B, C, M[3], 10, T[54]);C = md5ii(C, D, A, B, M[10], 15, T[55]);B = md5ii(B, C, D, A, M[1], 21, T[56]);
      A = md5ii(A, B, C, D, M[8], 6, T[57]);D = md5ii(D, A, B, C, M[15], 10, T[58]);C = md5ii(C, D, A, B, M[6], 15, T[59]);B = md5ii(B, C, D, A, M[13], 21, T[60]);
      A = md5ii(A, B, C, D, M[4], 6, T[61]);D = md5ii(D, A, B, C, M[11], 10, T[62]);C = md5ii(C, D, A, B, M[2], 15, T[63]);B = md5ii(B, C, D, A, M[9], 21, T[64]);

      a = safeAdd(a, A); b = safeAdd(b, B); c = safeAdd(c, C); d = safeAdd(d, D);
    }

    return [a, b, c, d].map(n => {
      const hex = n.toString(16).padStart(8, '0');
      return hex.match(/../g).map(h => h.split('').reverse().join('')).join('');
    }).join('');
  }

  // ===== Base64 =====
  function b64encode() {
    const input = document.getElementById('b64-input')?.value || '';
    const output = document.getElementById('b64-output');
    if (output) output.textContent = btoa(unescape(encodeURIComponent(input)));
  }

  function b64decode() {
    const input = document.getElementById('b64-input')?.value || '';
    const output = document.getElementById('b64-output');
    try {
      if (output) output.textContent = decodeURIComponent(escape(atob(input)));
    } catch {
      if (output) output.textContent = 'Invalid base64 string';
    }
  }

  function b64copy() {
    const output = document.getElementById('b64-output')?.textContent;
    if (output) {
      navigator.clipboard.writeText(output).then(() => app.showToast('Copied!', 'success'));
    }
  }

  // ===== JSON Formatter =====
  function jsonFormat() {
    const input = document.getElementById('json-input')?.value || '';
    const output = document.getElementById('json-output');
    try {
      const parsed = JSON.parse(input);
      if (output) output.textContent = JSON.stringify(parsed, null, 2);
    } catch (e) {
      if (output) output.textContent = `JSON Error: ${e.message}`;
    }
  }

  function jsonMinify() {
    const input = document.getElementById('json-input')?.value || '';
    const output = document.getElementById('json-output');
    try {
      const parsed = JSON.parse(input);
      if (output) output.textContent = JSON.stringify(parsed);
    } catch (e) {
      if (output) output.textContent = `JSON Error: ${e.message}`;
    }
  }

  function jsonValidate() {
    const input = document.getElementById('json-input')?.value || '';
    const output = document.getElementById('json-output');
    try {
      JSON.parse(input);
      if (output) output.textContent = '✅ Valid JSON';
      app.showToast('Valid JSON!', 'success');
    } catch (e) {
      if (output) output.textContent = `❌ Invalid JSON: ${e.message}`;
    }
  }

  function jsonCopy() {
    const output = document.getElementById('json-output')?.textContent;
    if (output) navigator.clipboard.writeText(output).then(() => app.showToast('Copied!', 'success'));
  }

  // ===== Unit Converter =====
  const conversions = {
    // Length (base: meters)
    km: { to_base: v => v * 1000, from_base: v => v / 1000 },
    mi: { to_base: v => v * 1609.344, from_base: v => v / 1609.344 },
    m: { to_base: v => v, from_base: v => v },
    ft: { to_base: v => v * 0.3048, from_base: v => v / 0.3048 },
    in: { to_base: v => v * 0.0254, from_base: v => v / 0.0254 },
    cm: { to_base: v => v * 0.01, from_base: v => v / 0.01 },
    // Weight (base: grams)
    kg: { to_base: v => v * 1000, from_base: v => v / 1000 },
    lb: { to_base: v => v * 453.592, from_base: v => v / 453.592 },
    oz: { to_base: v => v * 28.3495, from_base: v => v / 28.3495 },
    g: { to_base: v => v, from_base: v => v },
    // Temperature (special)
    c: null, f: null, k: null,
    // Volume (base: milliliters)
    l: { to_base: v => v * 1000, from_base: v => v / 1000 },
    gal: { to_base: v => v * 3785.41, from_base: v => v / 3785.41 },
    ml: { to_base: v => v, from_base: v => v },
    floz: { to_base: v => v * 29.5735, from_base: v => v / 29.5735 }
  };

  function convertTemp(val, from, to) {
    let celsius;
    if (from === 'c') celsius = val;
    else if (from === 'f') celsius = (val - 32) * 5 / 9;
    else celsius = val - 273.15;

    if (to === 'c') return celsius;
    if (to === 'f') return celsius * 9 / 5 + 32;
    return celsius + 273.15;
  }

  function convert() {
    const val = parseFloat(document.getElementById('conv-input')?.value);
    const from = document.getElementById('conv-from')?.value;
    const to = document.getElementById('conv-to')?.value;
    const result = document.getElementById('conv-result');
    if (!result) return;

    if (isNaN(val)) { result.textContent = ''; return; }
    if (from === to) { result.textContent = `${val} ${from} = ${val} ${to}`; return; }

    // Temperature
    if (['c', 'f', 'k'].includes(from) && ['c', 'f', 'k'].includes(to)) {
      const r = convertTemp(val, from, to);
      result.textContent = `${val} ${from.toUpperCase()} = ${r.toFixed(4)} ${to.toUpperCase()}`;
      return;
    }

    const fromConv = conversions[from];
    const toConv = conversions[to];
    if (!fromConv || !toConv) { result.textContent = 'Incompatible units'; return; }

    const inBase = fromConv.to_base(val);
    const converted = toConv.from_base(inBase);
    result.textContent = `${val} ${from} = ${converted.toFixed(6).replace(/\.?0+$/, '')} ${to}`;
  }

  // ===== Text Analyzer =====
  function analyzeText(text) {
    const chars = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split('\n').length : 0;
    const sentences = text.trim() ? text.split(/[.!?]+/).filter(s => s.trim()).length : 0;
    const wordList = text.trim() ? text.toLowerCase().match(/\b\w+\b/g) || [] : [];
    const unique = new Set(wordList).size;
    const readMins = Math.ceil(words / 200);

    const el = id => document.getElementById(id);
    if (el('ts-chars')) el('ts-chars').textContent = chars.toLocaleString();
    if (el('ts-words')) el('ts-words').textContent = words.toLocaleString();
    if (el('ts-lines')) el('ts-lines').textContent = lines.toLocaleString();
    if (el('ts-sentences')) el('ts-sentences').textContent = sentences.toLocaleString();
    if (el('ts-read')) el('ts-read').textContent = `${readMins}m`;
    if (el('ts-unique')) el('ts-unique').textContent = unique.toLocaleString();
  }

  // ===== Morse Code =====
  const MORSE = {
    'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.','H':'....','I':'..','J':'.---',
    'K':'-.-','L':'.-..','M':'--','N':'-.','O':'---','P':'.--.','Q':'--.-','R':'.-.','S':'...','T':'-',
    'U':'..-','V':'...-','W':'.--','X':'-..-','Y':'-.--','Z':'--..',
    '0':'-----','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.',
    '.':'.-.-.-',',':'--..--','?':'..--..','!':'-.-.--','/':'-..-.','(':'-.--.',')':'-.--.-',
    '&':'.-...','@':'.--.-.','=':'-...-','+':'.-.-.','SPACE':'/'
  };

  const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

  function textToMorse() {
    const input = document.getElementById('morse-input')?.value?.toUpperCase() || '';
    const output = document.getElementById('morse-output');
    if (!output) return;
    const result = input.split('').map(c => {
      if (c === ' ') return '/';
      return MORSE[c] || '?';
    }).join(' ');
    output.textContent = result;
  }

  function morseToText() {
    const input = document.getElementById('morse-input')?.value?.trim() || '';
    const output = document.getElementById('morse-output');
    if (!output) return;
    const result = input.split(' / ').map(word =>
      word.split(' ').map(code => MORSE_REV[code] || '?').join('')
    ).join(' ');
    output.textContent = result;
  }

  let audioCtx = null;
  function playMorse() {
    const morseText = document.getElementById('morse-output')?.textContent;
    if (!morseText) { textToMorse(); return; }
    const morse = document.getElementById('morse-output')?.textContent;
    if (!morse) return;

    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    let time = audioCtx.currentTime;
    const dot = 0.1, dash = 0.3, gap = 0.08, letterGap = 0.24, wordGap = 0.56;

    for (const symbol of morse) {
      if (symbol === '.') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.frequency.value = 600;
        gain.gain.setValueAtTime(0.3, time);
        gain.gain.setValueAtTime(0, time + dot);
        osc.start(time); osc.stop(time + dot);
        time += dot + gap;
      } else if (symbol === '-') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.frequency.value = 600;
        gain.gain.setValueAtTime(0.3, time);
        gain.gain.setValueAtTime(0, time + dash);
        osc.start(time); osc.stop(time + dash);
        time += dash + gap;
      } else if (symbol === ' ') {
        time += letterGap;
      } else if (symbol === '/') {
        time += wordGap;
      }
    }
    app.showToast('Playing morse code...', 'info', 1500);
  }

  window.tools = {
    hash, b64encode, b64decode, b64copy,
    jsonFormat, jsonMinify, jsonValidate, jsonCopy,
    convert, analyzeText, textToMorse, morseToText, playMorse
  };
})();
