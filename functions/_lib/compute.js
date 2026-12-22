// Safe computation, unit conversion, timezone, CSV/JSON stats, and encoding/hashing.
// Zero eval / Function usage.

const CONSTANTS = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

const FUNCS = {
  sqrt: (x) => Math.sqrt(x),
  abs: (x) => Math.abs(x),
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  log: (x) => Math.log10(x),
  log10: (x) => Math.log10(x),
  ln: (x) => Math.log(x),
  exp: (x) => Math.exp(x),
  round: (x, d = 0) => {
    const f = Math.pow(10, d);
    return Math.round(x * f) / f;
  },
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  pow: (a, b) => Math.pow(a, b),
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
};

function tokenize(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < expr.length && /[0-9.eE]/.test(expr[i])) {
        if ((expr[i] === "e" || expr[i] === "E") && (expr[i + 1] === "+" || expr[i + 1] === "-")) {
          num += expr[i] + expr[i + 1];
          i += 2;
          continue;
        }
        num += expr[i++];
      }
      const n = Number(num);
      if (!Number.isFinite(n)) throw new Error("Invalid number: " + num);
      tokens.push({ type: "num", value: n });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = "";
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i])) id += expr[i++];
      tokens.push({ type: "id", value: id.toLowerCase() });
      continue;
    }
    if ("+-*/^%(),".includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    throw new Error("Unsupported character: " + ch);
  }
  return tokens;
}

export function evaluateMath(expression) {
  const clean = String(expression || "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").trim();
  if (!clean || clean.length > 300) throw new Error("Invalid expression length");
  const tokens = tokenize(clean);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAdd() {
    let left = parseMul();
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseMul();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseMul() {
    let left = parsePow();
    while (peek()?.type === "op" && (peek().value === "*" || peek().value === "/" || peek().value === "%")) {
      const op = consume().value;
      const right = parsePow();
      if ((op === "/" || op === "%") && right === 0) throw new Error("Division by zero");
      left = op === "*" ? left * right : op === "/" ? left / right : left % right;
    }
    return left;
  }

  function parsePow() {
    let base = parseUnary();
    if (peek()?.type === "op" && peek().value === "^") {
      consume();
      const exp = parsePow();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary() {
    if (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const v = parseUnary();
      return op === "-" ? -v : v;
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error("Unexpected end of expression");
    if (tok.type === "num") {
      consume();
      return tok.value;
    }
    if (tok.type === "id") {
      consume();
      if (peek()?.type === "op" && peek().value === "(") {
        const fn = FUNCS[tok.value];
        if (!fn) throw new Error("Unknown function: " + tok.value);
        consume();
        const args = [];
        if (!(peek()?.type === "op" && peek().value === ")")) {
          args.push(parseAdd());
          while (peek()?.type === "op" && peek().value === ",") {
            consume();
            args.push(parseAdd());
          }
        }
        if (peek()?.type !== "op" || peek().value !== ")") throw new Error("Missing closing parenthesis");
        consume();
        return fn(...args);
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, tok.value)) {
        return CONSTANTS[tok.value];
      }
      throw new Error("Unknown identifier: " + tok.value);
    }
    if (tok.type === "op" && tok.value === "(") {
      consume();
      const val = parseAdd();
      if (peek()?.type !== "op" || peek().value !== ")") throw new Error("Missing closing parenthesis");
      consume();
      return val;
    }
    throw new Error("Unexpected token");
  }

  const result = parseAdd();
  if (pos !== tokens.length) throw new Error("Trailing tokens in expression");
  if (!Number.isFinite(result)) throw new Error("Result is not finite");
  return Number(result.toPrecision(12));
}

const LINEAR_UNITS = {
  mm: ["length", 0.001], cm: ["length", 0.01], m: ["length", 1], km: ["length", 1000],
  in: ["length", 0.0254], ft: ["length", 0.3048], yd: ["length", 0.9144], mi: ["length", 1609.344],
  mg: ["mass", 1e-6], g: ["mass", 0.001], kg: ["mass", 1], lb: ["mass", 0.45359237], oz: ["mass", 0.028349523125],
  ml: ["volume", 0.001], l: ["volume", 1], cup: ["volume", 0.2365882365], gal: ["volume", 3.785411784],
  ms: ["speed", 1], kmh: ["speed", 1 / 3.6], mph: ["speed", 0.44704], kn: ["speed", 0.514444],
  b: ["data", 1], kb: ["data", 1024], mb: ["data", 1024 ** 2], gb: ["data", 1024 ** 3], tb: ["data", 1024 ** 4],
};

export function convertUnit(value, from, to) {
  const v = Number(value);
  if (!Number.isFinite(v)) throw new Error("Invalid numeric value");
  const f = String(from || "").trim().toLowerCase().replace("°", "").replace("/", "");
  const t = String(to || "").trim().toLowerCase().replace("°", "").replace("/", "");
  if (["c", "f", "k"].includes(f) && ["c", "f", "k"].includes(t)) {
    const c = f === "c" ? v : f === "f" ? ((v - 32) * 5) / 9 : v - 273.15;
    const out = t === "c" ? c : t === "f" ? (c * 9) / 5 + 32 : c + 273.15;
    return Number(out.toPrecision(10));
  }
  const u1 = LINEAR_UNITS[f];
  const u2 = LINEAR_UNITS[t];
  if (!u1 || !u2 || u1[0] !== u2[0]) {
    throw new Error("Incompatible units: " + from + " -> " + to);
  }
  return Number(((v * u1[1]) / u2[1]).toPrecision(10));
}

export function formatTimezone(tz = "America/Toronto", dateIso) {
  const date = dateIso ? new Date(dateIso) : new Date();
  if (Number.isNaN(date.getTime())) throw new Error("Invalid date");
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZoneName: "short",
  });
  return fmt.format(date);
}

export function computeStats(numbers) {
  const vals = (Array.isArray(numbers) ? numbers : [])
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .sort((a, b) => a - b);
  if (vals.length === 0) throw new Error("No numeric values provided");
  const sum = vals.reduce((a, b) => a + b, 0);
  const mid = Math.floor(vals.length / 2);
  const median = vals.length % 2 === 0 ? (vals[mid - 1] + vals[mid]) / 2 : vals[mid];
  return {
    count: vals.length,
    min: vals[0],
    max: vals[vals.length - 1],
    sum: Number(sum.toPrecision(12)),
    avg: Number((sum / vals.length).toPrecision(12)),
    median: Number(median.toPrecision(12)),
  };
}

export async function encodeOrHash(mode, text) {
  const s = String(text ?? "");
  if (mode === "base64_encode") return btoa(unescape(encodeURIComponent(s)));
  if (mode === "base64_decode") return decodeURIComponent(escape(atob(s)));
  if (mode === "url_encode") return encodeURIComponent(s);
  if (mode === "url_decode") return decodeURIComponent(s);
  if (mode === "sha256") {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  throw new Error("Unsupported encoding mode: " + mode);
}
