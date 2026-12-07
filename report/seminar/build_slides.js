// Phase 3 seminar deck for the threshold ML-DSA project (design v2, 7 Dec 2026: Swiss "lab report" style).
// Build:  NODE_PATH=<folder with pptxgenjs and jszip>/node_modules THEME_HELPER=<path to apply_theme.js> node report/seminar/build_slides.js
// Output: report/seminar/Phase3_Seminar.pptx. Speaker notes live in report/seminar/notes.json (one per slide, in order).
// Every number on the slides comes from report/latex/overleaf_upload/main.tex (final report).
// Fonts: Bahnschrift (headings), Segoe UI (body), Consolas (labels, code). All ship with Windows.

const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const JSZip = require("jszip");
const { applyTheme } = require(process.env.THEME_HELPER);

const OUT = path.join(__dirname, "Phase3_Seminar.pptx");
const NOTES = JSON.parse(fs.readFileSync(path.join(__dirname, "notes.json"), "utf-8"));

const HEAD = "Bahnschrift", BODY = "Segoe UI", MONO = "Consolas", LIGHT = "Bahnschrift Light";
const THEME = {
  name: "Lab Report",
  headFontFace: HEAD,
  bodyFontFace: BODY,
  colors: {
    dk1: "111111", lt1: "FFFFFF", dk2: "2A2A2A", lt2: "F2F2F0",
    accent1: "E8412C", accent2: "6B6B6B", accent3: "9A9A9A", accent4: "CFCFCF",
    accent5: "B5B5B5", accent6: "3A3A3A", hlink: "E8412C", folHlink: "6B6B6B",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };
pres.title = "Breaking the Threshold: Phase 3 seminar";
pres.author = "Ashmit Dhown, Srivathsa H Honyal";
const C = pres.SchemeColor;
const S = pres.shapes;
const INK = C.text1, PAPER = C.background1, SOFT = C.background2, RED = C.accent1, GREY = C.accent2, MID = C.accent3, RULE = C.accent4, PANEL = C.text2;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "DARK",
  background: { color: INK },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.7, y: 2.0, w: 7.6, h: 1.5, fontSize: 60, bold: true, color: PAPER, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.7, y: 3.65, w: 8.0, h: 0.9, fontSize: 19, color: MID, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: PAPER },
  margin: [0.5, 0.6, 0.6, 0.6],
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.7, w: 12.15, h: 0.8, fontSize: 34, bold: true, color: INK, valign: "middle", align: "left", margin: 0 }, text: "" } },
    { text: { text: "THRESHOLD ML-DSA CRYPTANALYSIS", options: { x: 0.6, y: 7.0, w: 6, h: 0.25, fontFace: MONO, fontSize: 9, color: MID, charSpacing: 1, margin: 0 } } },
  ],
  slideNumber: { x: 12.15, y: 7.0, w: 0.6, h: 0.25, fontFace: MONO, fontSize: 9, color: MID, align: "right" },
});

// ---------- helpers ----------
let nameCounter = 0;
const nm = (p) => `${p}-${++nameCounter}`;

// "2^{13}" -> superscript, "s_{1}" -> subscript.
function R(str, opts = {}) {
  const runs = [];
  const re = /([\^_])\{([^}]*)\}/g;
  let last = 0, m;
  while ((m = re.exec(str))) {
    if (m.index > last) runs.push({ text: str.slice(last, m.index), options: { ...opts } });
    runs.push({ text: m[2], options: { ...opts, ...(m[1] === "^" ? { superscript: true } : { subscript: true }) } });
    last = re.lastIndex;
  }
  if (last < str.length) runs.push({ text: str.slice(last), options: { ...opts } });
  return runs;
}
// Paragraph options go on the first run only: pptxgenjs starts a new paragraph at every run with `bullet`.
const PARA_KEYS = ["bullet", "paraSpaceAfter", "paraSpaceBefore", "align", "indentLevel"];
function P(items, opts = {}) {
  const para = Object.fromEntries(Object.entries(opts).filter(([k]) => PARA_KEYS.includes(k)));
  const run = Object.fromEntries(Object.entries(opts).filter(([k]) => !PARA_KEYS.includes(k)));
  const out = [];
  items.forEach((it, i) => {
    const [s, o] = Array.isArray(it) ? it : [it, {}];
    const runs = R(s, { ...run, ...o });
    Object.assign(runs[0].options, para);
    if (i < items.length - 1) runs[runs.length - 1].options.breakLine = true;
    out.push(...runs);
  });
  return out;
}
function text(slide, content, o) {
  const runs = typeof content === "string" ? R(content) : content;
  slide.addText(runs, { isTextBox: true, margin: 0, valign: "top", fontSize: 14, color: INK, objectName: nm("text"), ...o });
}
const mono = (slide, str, o) => text(slide, str, { fontFace: MONO, fontSize: 11, color: RED, charSpacing: 1, ...o });
function kicker(slide, num, section) {
  mono(slide, `${num} — ${section}`, { x: 0.6, y: 0.38, w: 8, h: 0.28, color: RED });
}
function block(slide, x, y, w, h, fill = INK) {
  slide.addShape(S.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { type: "none" }, objectName: nm("block") });
}
function frame(slide, x, y, w, h, color = INK, width = 1) {
  slide.addShape(S.RECTANGLE, { x, y, w, h, fill: { type: "none" }, line: { color, width }, objectName: nm("frame") });
}
const vrule = (slide, x, y, h, color = RULE) => slide.addShape(S.LINE, { x, y, w: 0, h, line: { color, width: 0.75 }, objectName: nm("vrule") });
const hrule = (slide, x, y, w, color = RULE) => slide.addShape(S.LINE, { x, y, w, h: 0, line: { color, width: 0.75 }, objectName: nm("hrule") });
function arrow(slide, x, y, w, h, color = INK, width = 1.25) {
  slide.addShape(S.LINE, { x, y, w, h, line: { color, width, endArrowType: "triangle" }, objectName: nm("arrow") });
}
// columns of equal width separated by hairlines; returns the x of each column
function columns(slide, n, y, h, x0 = 0.6, W = 12.15, gap = 0.5) {
  const w = (W - gap * (n - 1)) / n;
  const xs = [];
  for (let i = 0; i < n; i++) {
    xs.push(x0 + i * (w + gap));
    if (i > 0) vrule(slide, x0 + i * (w + gap) - gap / 2, y, h);
  }
  return { xs, w };
}
// A lattice of small crosses with two basis vectors (grey) and one short vector (red).
function lattice(slide, x0, y0, cols, rows, step) {
  const t = 0.05;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * step, y = y0 + r * step;
    slide.addShape(S.LINE, { x: x - t, y, w: 2 * t, h: 0, line: { color: C.accent6, width: 1 }, objectName: nm("lx") });
    slide.addShape(S.LINE, { x, y: y - t, w: 0, h: 2 * t, line: { color: C.accent6, width: 1 }, objectName: nm("lx") });
  }
  const ox = x0 + 2 * step, oy = y0 + (rows - 3) * step;
  const vec = (dx, dy, color, width) => slide.addShape(S.LINE, {
    x: Math.min(ox, ox + dx * step), y: Math.min(oy, oy + dy * step), w: Math.abs(dx) * step, h: Math.abs(dy) * step,
    flipH: dx < 0, flipV: dy < 0, line: { color, width, endArrowType: "triangle" }, objectName: nm("vector"),
  });
  vec(5, -2, MID, 1.5);     // long, skewed basis vector
  vec(4, -5, MID, 1.5);     // second basis vector
  vec(1, -2, RED, 3.5);     // the short vector hidden in the same lattice
  slide.addShape(S.OVAL, { x: ox - 0.08, y: oy - 0.08, w: 0.16, h: 0.16, fill: { color: PAPER }, line: { type: "none" }, objectName: "origin" });
}
function content(section, num, title) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  kicker(s, num, section.toUpperCase());
  s.addText(title, { placeholder: "title" });
  return s;
}
let noteIdx = 0;
const notes = (s) => s.addNotes(NOTES[noteIdx++]);

// ---------- 1. Title ----------
pres.addSection({ title: "Opening" });
let s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
mono(s, "CRYPTOGRAPHY  /  PHASE 3 SEMINAR  /  DECEMBER 2026", { x: 0.7, y: 0.7, w: 8, h: 0.3, color: RED });
s.addText("Breaking the Threshold", { placeholder: "title" });
s.addText("Testing threshold ML-DSA proposals from NIST's multi-party call", { placeholder: "body" });
hrule(s, 0.7, 5.0, 7.4, C.accent6);
text(s, P([["ASHMIT DHOWN", "2023A7PS0205U"], ["SRIVATHSA H HONYAL", "2023A7PS0198U"]].map(([n, id]) => n.padEnd(22, " ") + id), { paraSpaceAfter: 4 }),
  { x: 0.7, y: 5.2, w: 7.4, h: 0.7, fontFace: MONO, fontSize: 13, color: PAPER });
mono(s, "BITS PILANI, DUBAI CAMPUS", { x: 0.7, y: 6.05, w: 7.4, h: 0.3, color: MID, fontSize: 11 });
lattice(s, 8.9, 0.9, 9, 14, 0.43);
notes(s);

// ---------- 2. The answer ----------
s = content("Opening", "01", "The answer in one slide");
{
  const { xs, w } = columns(s, 3, 1.85, 2.95);
  const items = [
    ["TALUS CAP MARGIN", [["3.1", { color: RED }], [" bits", { fontSize: 30, color: RED }]], "Our best attack needs about 8.6× more signatures than the cap allows for ML-DSA-44. The cap holds, but thinly."],
    ["VS. PUBLISHED ATTACK", [["50,000×", {}]], "Using the hard edges of the noise needs about 2^{15.7} times fewer signatures than least squares."],
    ["KAO P2 KEY LEAK", [["1", {}], [" signature", { fontSize: 30 }]], "Kao's P2 mode leaks the whole key from one signature at full ML-DSA size, for 15 of 15 keys per set."],
  ];
  items.forEach(([lab, big, body], i) => {
    const x = xs[i];
    mono(s, lab, { x, y: 1.85, w, h: 0.3, color: GREY });
    text(s, big.map(([t, o]) => ({ text: t, options: { fontFace: LIGHT, fontSize: 64, color: INK, ...o } })), { x, y: 2.15, w, h: 1.1, valign: "bottom" });
    text(s, R(body), { x, y: 3.5, w, h: 1.3, fontSize: 15 });
  });
}
block(s, 0.6, 5.15, 12.15, 1.4);
mono(s, "ALSO FOUND", { x: 0.95, y: 5.35, w: 4, h: 0.3 });
text(s, R("Mithril's security proof covers only 2^{26} to 2^{37} signatures, not the claimed 2^{50}. This is a gap in the proof, not an attack."),
  { x: 0.95, y: 5.7, w: 11.5, h: 0.7, fontSize: 18, color: PAPER });
notes(s);

// ---------- 3. Signatures ----------
pres.addSection({ title: "Background" });
s = content("Background", "02", "Signatures need a quantum-safe successor");
[["01", "Sign", "The private key signs the message"], ["02", "Send", "Message and signature travel together"], ["03", "Verify", "Anyone checks it with the public key"]].forEach(([n, h, b], i) => {
  const x = 0.6 + i * 4.15;
  mono(s, n, { x, y: 1.85, w: 0.6, h: 0.3 });
  text(s, h, { x: x + 0.6, y: 1.78, w: 3, h: 0.4, fontSize: 20, bold: true, fontFace: HEAD });
  text(s, b, { x: x + 0.6, y: 2.22, w: 2.9, h: 0.6, fontSize: 14, color: GREY });
  if (i < 2) arrow(s, x + 3.6, 2.0, 0.4, 0);
});
hrule(s, 0.6, 3.15, 12.15);
mono(s, "AT RISK", { x: 0.6, y: 3.5, w: 3, h: 0.3 });
text(s, "RSA and ECDSA", { x: 0.6, y: 3.85, w: 5.4, h: 0.55, fontSize: 28, bold: true, fontFace: HEAD });
text(s, P(["Security comes from factoring and discrete logarithms.", "A large quantum computer running Shor's algorithm solves both quickly."], { bullet: true, paraSpaceAfter: 6 }),
  { x: 0.6, y: 4.6, w: 5.4, h: 1.7, fontSize: 16 });
arrow(s, 6.2, 4.85, 0.55, 0, RED, 2.5);
block(s, 7.0, 3.4, 5.75, 3.15);
mono(s, "STANDARD SINCE 2024", { x: 7.35, y: 3.6, w: 4, h: 0.3, color: MID });
text(s, "ML-DSA (FIPS 204)", { x: 7.35, y: 3.95, w: 5.1, h: 0.55, fontSize: 28, bold: true, fontFace: HEAD, color: PAPER });
text(s, P(["Grew out of CRYSTALS-Dilithium.", "Security comes from lattice problems: Module-LWE and Module-SIS.", "No fast quantum attack is known."], { bullet: true, paraSpaceAfter: 6 }),
  { x: 7.35, y: 4.65, w: 5.1, h: 1.8, fontSize: 16, color: PAPER });
notes(s);

// ---------- 4. The box ----------
s = content("Background", "02", "ML-DSA hides the key in a box");
[["PUBLIC KEY", "t = A·s_{1} + s_{2}", "A is public. s_{1} and s_{2} are short: every entry is tiny, like −2 to 2."],
 ["SIGNING", "z = y + c·s_{1}", "y is random noise up to γ_{1}. c has only τ entries equal to ±1."],
 ["THE RULE", "accept only if |z| < γ_{1} − β", "Otherwise throw the answer away and try again. This is rejection sampling."]].forEach(([lab, eq, body], i) => {
  const y = 1.85 + i * 1.6;
  if (i > 0) hrule(s, 0.6, y - 0.18, 6.3);
  mono(s, lab, { x: 0.6, y, w: 3, h: 0.28 });
  text(s, R(eq), { x: 0.6, y: y + 0.3, w: 6.3, h: 0.55, fontSize: 28, fontFace: HEAD, bold: true });
  text(s, R(body), { x: 0.6, y: y + 0.9, w: 6.3, h: 0.5, fontSize: 14, color: GREY });
});
{
  const bx = 7.95, by = 1.85, bs = 4.35, inset = 0.6;
  s.addShape(S.RECTANGLE, { x: bx, y: by, w: bs, h: bs, fill: { color: SOFT }, line: { color: INK, width: 1, dashType: "dash" }, objectName: "outer-box" });
  s.addShape(S.RECTANGLE, { x: bx + inset, y: by + inset, w: bs - 2 * inset, h: bs - 2 * inset, fill: { color: PAPER }, line: { color: INK, width: 1.75 }, objectName: "inner-box" });
  [[1.3, 1.2], [2.4, 1.0], [3.1, 1.9], [1.6, 2.6], [2.7, 3.1], [1.1, 3.3], [3.3, 3.0], [2.2, 2.0], [1.4, 1.9], [2.9, 1.4]].forEach(([dx, dy]) =>
    s.addShape(S.OVAL, { x: bx + dx - 0.065, y: by + dy - 0.065, w: 0.13, h: 0.13, fill: { color: INK }, line: { type: "none" }, objectName: nm("accepted") }));
  [[0.3, 0.9], [4.05, 2.2], [2.0, 0.3], [3.6, 4.05], [0.33, 3.7]].forEach(([dx, dy]) =>
    text(s, "×", { x: bx + dx - 0.15, y: by + dy - 0.2, w: 0.3, h: 0.35, fontSize: 22, bold: true, color: RED, align: "center", valign: "middle" }));
  text(s, R("γ_{1}"), { x: bx + bs - 0.6, y: by + 0.06, w: 0.5, h: 0.3, fontSize: 13, fontFace: MONO, color: GREY, align: "right" });
  text(s, R("γ_{1} − β"), { x: bx + inset + 0.1, y: by + inset + 0.08, w: 1.4, h: 0.3, fontSize: 13, fontFace: MONO, color: INK });
  text(s, R("Inside the inner box every z is equally likely, whatever s_{1} is. The red × answers are thrown away."),
    { x: bx, y: by + bs + 0.15, w: bs, h: 0.5, fontSize: 11, color: GREY });
}
notes(s);

// ---------- 5. Threshold is hard ----------
s = content("Background", "02", "Splitting an ML-DSA key is hard");
[[0.85, 1.95], [1.85, 1.75], [2.85, 1.95], [1.25, 2.8], [2.45, 2.8]].forEach(([px, py], i) =>
  s.addShape(S.OVAL, { x: px, y: py, w: 0.6, h: 0.6, fill: { color: i < 3 ? INK : PAPER }, line: { color: INK, width: 1.25 }, objectName: nm("party") }));
mono(s, "T = 3 OF N = 5 SIGN", { x: 0.6, y: 3.55, w: 3.4, h: 0.28, color: GREY, align: "center" });
text(s, P([["A (T, N) threshold scheme splits the key among N parties.", { bold: true }],
  "Any T of them can sign together, and fewer than T learn nothing. For RSA, ECDSA and Schnorr (FROST) this works smoothly. ML-DSA resists it for three reasons."], { paraSpaceAfter: 6 }),
  { x: 4.4, y: 1.85, w: 8.35, h: 1.6, fontSize: 17 });
hrule(s, 0.6, 4.0, 12.15);
{
  const { xs, w } = columns(s, 3, 4.2, 1.45);
  [["Shares are not short", "Shamir shares of a small secret are large random numbers. ML-DSA needs short values."],
   ["Rounding does not add up", "HighBits(a + b) ≠ HighBits(a) + HighBits(b), so parties cannot round their own pieces."],
   ["Rejection needs everything", "The checks look at the full z and w, which no single party holds."]].forEach(([h, b], i) => {
    text(s, String(i + 1), { x: xs[i], y: 4.12, w: 0.5, h: 0.6, fontSize: 40, fontFace: LIGHT, color: RED });
    text(s, h, { x: xs[i] + 0.55, y: 4.2, w: w - 0.55, h: 0.4, fontSize: 17, bold: true, fontFace: HEAD });
    text(s, b, { x: xs[i] + 0.55, y: 4.62, w: w - 0.55, h: 1.0, fontSize: 14, color: GREY });
  });
}
block(s, 0.6, 5.9, 12.15, 0.75);
text(s, R("Trap: g^{x} hides x because discrete logs are hard. A·x does not hide x. It is linear, and Gaussian elimination undoes it."),
  { x: 0.95, y: 5.9, w: 11.5, h: 0.75, fontSize: 16, color: PAPER, valign: "middle" });
notes(s);

// ---------- 6. Four proposals ----------
s = content("Background", "02", "Four proposals answer NIST's 2026 call");
{
  const w = 2.85, gap = 0.25;
  const schemes = [
    ["Mithril", "PQShield, Brave, Bristol", "Short shares. Each party rejects on its own (hyperball sampling).", "Up to T − 1 corrupt. At most 6 parties.", "About 3 per attempt"],
    ["Quorus", "J.P. Morgan", "MPC-friendly ML-DSA. Adds small noise e_{w} and releases w_{1} even on reject.", "Honest majority. Up to 63 parties.", "16 or 29"],
    ["Trilithium", "Cybernetica (SplitForge)", "Phone and server, helped by a trusted randomness provider.", "One party may cheat. Helper trusted.", "14 per attempt"],
    ["TALUS", "Codebat", "Filters nonces offline (BCC), then signs fast.", "Honest majority, N ≥ 2T − 1.", "2"],
  ];
  schemes.forEach(([name, team, idea, trust, rounds], i) => {
    const hero = i === 3, x = 0.6 + i * (w + gap), y = 1.8, pad = hero ? 0.25 : 0;
    if (hero) block(s, x, y - 0.2, w, 4.8);
    else if (i > 0) vrule(s, x - gap / 2, y, 4.55);
    const fg = hero ? PAPER : INK, sub = hero ? MID : GREY;
    text(s, name, { x: x + pad, y, w: w - 2 * pad, h: 0.5, fontSize: 26, bold: true, fontFace: HEAD, color: fg });
    mono(s, team.toUpperCase(), { x: x + pad, y: y + 0.6, w: hero ? 1.0 : w - 2 * pad, h: 0.3, color: sub, fontSize: 9 });
    if (hero) mono(s, "◆ CORE TARGET", { x: x + pad + 1.05, y: y + 0.6, w: w - 2 * pad - 1.05, h: 0.3, color: RED, fontSize: 9, align: "right" });
    let yy = y + 1.1;
    [["IDEA", idea, 1.25], ["TRUST", trust, 0.8], ["ROUNDS", rounds, 0.35]].forEach(([l, b, hgt]) => {
      mono(s, l, { x: x + pad, y: yy, w: w - 2 * pad, h: 0.25, color: RED, fontSize: 10 });
      text(s, R(b), { x: x + pad, y: yy + 0.27, w: w - 2 * pad, h: hgt, fontSize: 14, color: fg });
      yy += 0.27 + hgt + 0.15;
    });
  });
}
text(s, "All four produce signatures that an unchanged FIPS 204 verifier accepts.", { x: 0.6, y: 6.55, w: 12.15, h: 0.3, fontSize: 13, color: GREY });
notes(s);

// ---------- 7. Two ways to break ----------
s = content("Background", "02", "Threshold designs break in two ways");
{
  const { xs, w } = columns(s, 2, 1.85, 3.8, 0.6, 12.15, 0.6);
  [["Publishing A·x", ["The scheme broadcasts A·s_{1,i} or A·y.", "A is tall and almost always invertible, so x = A^{+}(A·x).", "One signature then gives the key: s_{1} = c^{−1}(z − y)."]],
   ["One noisy equation per signature", ["Each signature gives b = −c·s′ + e, with e up to ±γ_{2}.", "One equation says almost nothing. Many of them average out.", "Least squares needs N ≈ 4γ_{2}^{2}/(3τ), about 2^{28} to 2^{31}."]]].forEach(([h, flow], i) => {
    const x = xs[i];
    text(s, String(i + 1), { x, y: 1.7, w: 0.5, h: 0.7, fontSize: 44, fontFace: LIGHT, color: RED });
    text(s, h, { x: x + 0.55, y: 1.85, w: w - 0.55, h: 0.5, fontSize: 21, bold: true, fontFace: HEAD, valign: "middle" });
    flow.forEach((b, j) => {
      const y = 2.6 + j * 1.05;
      const last = j === 2;
      if (last) block(s, x, y, w, 0.78);
      else frame(s, x, y, w, 0.78, RULE, 0.75);
      mono(s, ["a", "b", "c"][j], { x: x + 0.2, y, w: 0.3, h: 0.78, valign: "middle", color: last ? RED : MID });
      text(s, R(b), { x: x + 0.55, y, w: w - 0.75, h: 0.78, fontSize: 15, color: last ? PAPER : INK, valign: "middle" });
      if (!last) arrow(s, x + w / 2, y + 0.8, 0, 0.23, MID);
    });
  });
}
hrule(s, 0.6, 5.85, 12.15);
mono(s, "REPRODUCED", { x: 0.6, y: 6.05, w: 1.8, h: 0.5, valign: "middle" });
text(s, R("Both broke TALUS v0.1 (Niot, July 2026). On our own build, way 1 recovered s_{1} for 3 of 3 keys and 60 of 60 signatures. Way 2 matched Niot's error formula to 0.97×."),
  { x: 2.4, y: 6.0, w: 10.35, h: 0.6, fontSize: 15, valign: "middle" });
notes(s);

// ---------- 8. Core problem ----------
pres.addSection({ title: "Problem and solution" });
s = content("Problem and solution", "03", "Core problem: is the TALUS cap safe?");
{
  const lx = (v) => 0.9 + (v - 12) * (11.55 / 20);
  const ly = 3.6;
  s.addShape(S.RECTANGLE, { x: lx(13), y: ly - 0.34, w: lx(28) - lx(13), h: 0.24, fill: { color: RED, transparency: 82 }, line: { type: "none" }, objectName: "unknown-zone" });
  s.addShape(S.RECTANGLE, { x: lx(28), y: ly - 0.34, w: lx(31) - lx(28), h: 0.24, fill: { color: MID }, line: { type: "none" }, objectName: "ls-range" });
  s.addShape(S.LINE, { x: lx(12), y: ly, w: lx(32) - lx(12), h: 0, line: { color: INK, width: 1.5 }, objectName: "numberline" });
  for (let v = 12; v <= 32; v += 2) {
    s.addShape(S.LINE, { x: lx(v), y: ly - 0.07, w: 0, h: 0.14, line: { color: INK, width: 1 }, objectName: nm("tick") });
    text(s, R(`2^{${v}}`), { x: lx(v) - 0.35, y: ly + 0.12, w: 0.7, h: 0.3, fontSize: 12, fontFace: MONO, color: GREY, align: "center" });
  }
  s.addShape(S.OVAL, { x: lx(13) - 0.11, y: ly - 0.11, w: 0.22, h: 0.22, fill: { color: INK }, line: { type: "none" }, objectName: "cap-dot" });
  s.addShape(S.OVAL, { x: lx(15.2) - 0.11, y: ly - 0.11, w: 0.22, h: 0.22, fill: { color: PAPER }, line: { color: INK, width: 1.5 }, objectName: "wall-dot" });
  s.addShape(S.LINE, { x: lx(13), y: 2.55, w: 0, h: 0.65, line: { color: INK, width: 0.75 }, objectName: "cap-lead" });
  text(s, P([["TALUS CAP", { fontFace: MONO, fontSize: 11, color: INK, bold: true }], "2^{13} signatures"]), { x: lx(13) - 0.05, y: 1.85, w: 2.2, h: 0.65, fontSize: 15 });
  text(s, P([["AUTHORS' WALL", { fontFace: MONO, fontSize: 11, color: INK, bold: true }], "2^{15.2}"]), { x: lx(15.2) - 0.05, y: 4.1, w: 2.2, h: 0.65, fontSize: 15 });
  text(s, P([["LEAST SQUARES (NIOT)", { fontFace: MONO, fontSize: 11, color: GREY, bold: true }], "2^{28} to 2^{31}"]), { x: lx(28) - 0.05, y: 1.85, w: 2.8, h: 0.65, fontSize: 15 });
  text(s, "Where does a smart attacker land?", { x: lx(17), y: 2.75, w: 5.6, h: 0.45, fontSize: 20, bold: true, fontFace: HEAD, color: RED });
}
hrule(s, 0.6, 4.9, 12.15);
{
  const { xs, w } = columns(s, 3, 5.1, 1.55);
  [["THE DEFENCE", "TALUS v0.22 changes the key after 2^{13} signatures (ML-DSA-44) or 2^{14} (ML-DSA-65, 87)."],
   ["WHY MEASURE IT", "The noise has hard edges because of BCC. Hard edges carry far more information than averaging uses."],
   ["OUR GOAL", "Find N*, the signatures needed for 95% key recovery. Below the cap is a break. Above it is a margin in bits."]].forEach(([h, b], i) => {
    mono(s, h, { x: xs[i], y: 5.1, w, h: 0.28 });
    text(s, R(b), { x: xs[i], y: 5.45, w, h: 1.2, fontSize: 15 });
  });
}
notes(s);

// ---------- 9. Harness ----------
s = content("Problem and solution", "03", "Our solution: a leakage-testing harness");
[["ML-DSA core", "Our own FIPS 204. Passes 81 NIST ACVP vectors. Records every attempt."],
 ["Scheme view", "Keeps only what the scheme publishes."],
 ["Adapter", "Turns what is published into pairs (c, b)."],
 ["Estimators", "Least squares, edge LP, ILP finishing. Never see the secret."],
 ["Scoring", "Compare with the true key. Every run seeded and logged."]].forEach(([h, b], i) => {
  const x = 0.6 + i * 2.5, w = 2.15, y = 1.95, hh = 2.05, dark = i === 0;
  if (dark) block(s, x, y, w, hh); else frame(s, x, y, w, hh);
  mono(s, `0${i + 1}`, { x: x + 0.2, y: y + 0.18, w: 0.6, h: 0.25, color: RED });
  text(s, h, { x: x + 0.2, y: y + 0.45, w: w - 0.4, h: 0.4, fontSize: 18, bold: true, fontFace: HEAD, color: dark ? PAPER : INK });
  text(s, b, { x: x + 0.2, y: y + 0.9, w: w - 0.4, h: hh - 1.0, fontSize: 13, color: dark ? PAPER : GREY });
  if (i < 4) arrow(s, x + w + 0.04, y + hh / 2, 0.27, 0);
});
s.addShape(S.LINE, { x: 2.925, y: 1.75, w: 0, h: 2.5, line: { color: RED, width: 2, dashType: "dash" }, objectName: "secret-boundary" });
mono(s, "SECRETS STOP HERE", { x: 1.6, y: 4.28, w: 2.65, h: 0.28, align: "center" });
hrule(s, 0.6, 4.75, 12.15);
{
  const { xs, w } = columns(s, 2, 4.95, 1.75, 0.6, 12.15, 0.6);
  [["VIEWS WE BUILT", ["Plain ML-DSA (negative control) and a leaky variant (positive control)", "TALUS-BCC, TALUS v0.1 and Mithril (with real Go transcripts)", "Simulators for Quorus, Trilithium and Kao"]],
   ["HOW IT RUNS", ["Python with numpy and scipy, HiGHS for linear programs", "PyTorch on the GPU, about 3× faster, checked against CPU", "One command lists and reruns every table and figure"]]].forEach(([h, items], i) => {
    mono(s, h, { x: xs[i], y: 4.95, w, h: 0.28 });
    text(s, P(items, { bullet: true, paraSpaceAfter: 4 }), { x: xs[i], y: 5.3, w, h: 1.4, fontSize: 14 });
  });
}
notes(s);

// ---------- 10. Estimators ----------
s = content("Problem and solution", "03", "Three estimators, three speeds");
{
  const { xs, w } = columns(s, 3, 1.85, 3.65);
  const titles = [["Least squares: average", "Averages the noise away. Error shrinks like 1/√N, so 100× the data gives only 10× the accuracy. This is Niot's method."],
    ["Edge: use the limits", "The noise never passes a known bound, so each signature cuts the possible secrets. The region shrinks like 1/N. Solved as a linear program."],
    ["ILP: finish with integers", "Secret entries are integers. An integer search inside the region fixes the last uncertain entries. Saves about 1.1 bits more."]];
  titles.forEach(([h, b], i) => {
    const vx = xs[i], vy = 1.85, vw = w, vh = 1.25;
    s.addShape(S.RECTANGLE, { x: vx, y: vy, w: vw, h: vh, fill: { color: SOFT }, line: { type: "none" }, objectName: nm("vis-bg") });
    if (i === 0) {
      [0.35, 0.75, 1.05, 1.4, 1.7, 2.05, 2.45, 2.8, 3.2].forEach((px, k) => s.addShape(S.OVAL, { x: vx + px, y: vy + [0.25, 0.85, 0.45, 0.95, 0.3, 0.75, 0.2, 0.9, 0.5][k], w: 0.12, h: 0.12, fill: { color: MID }, line: { type: "none" }, objectName: nm("sample") }));
      s.addShape(S.LINE, { x: vx + 0.2, y: vy + 0.62, w: vw - 0.4, h: 0, line: { color: INK, width: 2 }, objectName: nm("mean") });
    } else if (i === 1) {
      [[0.25, 2.1], [0.85, 2.35], [0.55, 2.7]].forEach(([o, bw], k) => s.addShape(S.RECTANGLE, { x: vx + o, y: vy + 0.18 + k * 0.28, w: bw, h: 0.14, fill: { color: MID }, line: { type: "none" }, objectName: nm("interval") }));
      s.addShape(S.RECTANGLE, { x: vx + 0.85, y: vy + 0.1, w: 1.5, h: 0.82, fill: { type: "none" }, line: { color: RED, width: 2 }, objectName: nm("intersection") });
      mono(s, "ALL AGREE", { x: vx + 0.85, y: vy + 0.95, w: 1.5, h: 0.25, fontSize: 9, align: "center" });
    } else {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) s.addShape(S.OVAL, { x: vx + 0.3 + c * 0.42, y: vy + 0.2 + r * 0.38, w: 0.09, h: 0.09, fill: { color: MID }, line: { type: "none" }, objectName: nm("int") });
      s.addShape(S.RECTANGLE, { x: vx + 1.12, y: vy + 0.45, w: 0.98, h: 0.6, fill: { type: "none" }, line: { color: INK, width: 1.5 }, objectName: nm("region") });
      s.addShape(S.OVAL, { x: vx + 1.54, y: vy + 0.52, w: 0.17, h: 0.17, fill: { color: RED }, line: { type: "none" }, objectName: nm("pick") });
    }
    text(s, h, { x: xs[i], y: 3.3, w, h: 0.45, fontSize: 19, bold: true, fontFace: HEAD });
    text(s, b, { x: xs[i], y: 3.8, w, h: 1.6, fontSize: 15, color: GREY });
  });
}
block(s, 0.6, 5.75, 12.15, 0.9);
mono(s, "ANALOGY", { x: 0.95, y: 5.75, w: 1.3, h: 0.9, valign: "middle" });
text(s, "Guess a height from readings that are each off by at most 10 cm. A reading of 180 means 170 to 190. A reading of 172 means 162 to 182. Together: 170 to 182. Every reading cuts the range.",
  { x: 2.3, y: 5.75, w: 10.2, h: 0.9, fontSize: 15, color: PAPER, valign: "middle" });
notes(s);

// ---------- 11. Bar chart ----------
pres.addSection({ title: "Results" });
s = content("Results", "04", "Our attack needs 50,000× fewer signatures");
s.addChart(pres.charts.BAR, [{
  name: "log2 signatures needed",
  labels: ["TALUS cap", "Authors' wall", "Edge + ILP (ours)", "Edge, plain rounding", "Least squares (Niot)"],
  values: [13.0, 15.2, 16.1, 17.2, 31.7],
}], {
  x: 0.6, y: 1.75, w: 7.9, h: 4.55, barDir: "bar",
  chartColors: [HEX.dk1, HEX.accent2, HEX.accent1, HEX.accent5, HEX.accent4],
  catAxisOrientation: "maxMin", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 35,
  valGridLine: { style: "none" }, catGridLine: { style: "none" },
  catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 14, catAxisLabelFontFace: "+mn-lt", catAxisLineShow: false,
  showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '"2^"0.0', dataLabelColor: HEX.dk1, dataLabelFontSize: 14, dataLabelFontFace: "+mn-lt", dataLabelFontBold: true,
  barGapWidthPct: 55, showLegend: false, showTitle: false, objectName: "bars-log2N",
});
text(s, R("Signatures needed for 95% key recovery, as a power of 2. ML-DSA-44, full size, 20 trials per point. Least squares never succeeded up to 2^{17.8}; 2^{31.7} is its model value."),
  { x: 0.6, y: 6.35, w: 7.9, h: 0.45, fontSize: 10, color: GREY });
vrule(s, 8.85, 1.85, 4.85);
mono(s, "GAIN OVER LEAST SQUARES", { x: 9.2, y: 1.85, w: 3.55, h: 0.28 });
text(s, R("2^{15.7}"), { x: 9.2, y: 2.15, w: 3.55, h: 1.0, fontSize: 60, fontFace: LIGHT, color: RED });
text(s, "about 50,000 times fewer signatures", { x: 9.2, y: 3.15, w: 3.55, h: 0.65, fontSize: 15, bold: true, valign: "top" });
text(s, P([
  "We land about 1 bit above the authors' own wall, close to the best any method can do.",
  "The integer step alone moves the curve about 1.1 bits left of plain rounding.",
  ["Yet we stay about 3 bits above the cap.", { bold: true, color: RED }],
], { paraSpaceAfter: 10 }), { x: 9.2, y: 4.0, w: 3.55, h: 2.7, fontSize: 15 });
notes(s);

// ---------- 12. Success curve + margin table ----------
s = content("Results", "04", "The cap holds, by only 3 to 3.5 bits");
{
  const series = {
    ls: [[15.871, 0], [16.193, 0], [16.515, 0], [16.836, 0], [17.158, 0], [17.479, 0], [17.801, 0]],
    edge: [[15.871, 0], [16.193, 0], [16.515, 15], [16.836, 75], [17.158, 100], [17.479, 100], [17.801, 100]],
    ilp: [[15.61, 0], [15.75, 25], [15.87, 55], [15.99, 95], [16.1, 100], [16.29, 100]],
    whole: [[15.92, 15], [16.01, 75], [16.1, 90]],
  };
  const xs = [...new Set(Object.values(series).flat().map((p) => p[0]))].sort((a, b) => a - b);
  const col = (pts) => xs.map((x) => { const f = pts.find((p) => p[0] === x); return f ? f[1] : null; });
  const CH = { x: 0.6, y: 1.7, w: 7.5, h: 5.0 };
  const LAY = { x: 0.1, y: 0.05, w: 0.86, h: 0.68 };
  const XMIN = 12, XMAX = 18;
  s.addChart(pres.charts.SCATTER, [
    { name: "X", values: xs },
    { name: "Least squares", values: col(series.ls) },
    { name: "Edge, rounding", values: col(series.edge) },
    { name: "Edge + ILP (one element)", values: col(series.ilp) },
    { name: "Edge + ILP (whole secret)", values: col(series.whole) },
  ], {
    ...CH, layout: LAY,
    chartColors: [HEX.accent4, HEX.accent3, HEX.dk1, HEX.accent1],
    lineSize: 2.25, lineDataSymbol: "circle", lineDataSymbolSize: 6, displayBlanksAs: "span",
    catAxisMinVal: XMIN, catAxisMaxVal: XMAX, catAxisMajorUnit: 1,
    valAxisMinVal: 0, valAxisMaxVal: 100, valAxisMajorUnit: 25,
    valGridLine: { color: "E6E6E4", size: 0.75 }, catGridLine: { style: "none" },
    catAxisLabelColor: HEX.accent2, valAxisLabelColor: HEX.accent2, catAxisLabelFontSize: 12, valAxisLabelFontSize: 12,
    catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
    showValAxisTitle: true, valAxisTitle: "Key recovered (% of 20 trials)", valAxisTitleFontSize: 12, valAxisTitleColor: HEX.accent2, valAxisTitleFontFace: "+mn-lt",
    showCatAxisTitle: true, catAxisTitle: "log2 N (signatures)", catAxisTitleFontSize: 12, catAxisTitleColor: HEX.accent2, catAxisTitleFontFace: "+mn-lt",
    showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.dk1,
    objectName: "success-vs-N",
  });
  const px = (v) => CH.x + CH.w * (LAY.x + LAY.w * (v - XMIN) / (XMAX - XMIN));
  const pTop = CH.y + CH.h * LAY.y, pBot = CH.y + CH.h * (LAY.y + LAY.h);
  [[13, "CAP 2^{13}", INK], [15.2, "WALL 2^{15.2}", GREY]].forEach(([v, lab, c]) => {
    s.addShape(S.LINE, { x: px(v), y: pTop, w: 0, h: pBot - pTop, line: { color: c, width: 1.25, dashType: "dash" }, objectName: nm("ref-line") });
    text(s, R(lab), { x: px(v) + 0.08, y: pTop + 0.05, w: 1.3, h: 0.3, fontSize: 11, fontFace: MONO, bold: true, color: c });
  });
}
{
  const hdr = (t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk1 }, fontFace: MONO, fontSize: 11 } });
  const cell = (t, o = {}) => ({ text: R(t), options: o });
  const big = { bold: true, color: HEX.accent1 };
  s.addTable([
    [hdr("SET"), hdr("CAP"), hdr("OURS, 95%"), hdr("MARGIN")],
    [cell("ML-DSA-44"), cell("2^{13}"), cell("2^{16.09}"), cell("+3.1 bits", big)],
    [cell("ML-DSA-65"), cell("2^{14}"), cell("2^{17.51}*"), cell("+3.5 bits", big)],
    [cell("ML-DSA-87"), cell("2^{14}"), cell("2^{17.51}*"), cell("+3.5 bits", big)],
  ], {
    x: 8.45, y: 1.85, w: 4.3, colW: [1.3, 0.8, 1.15, 1.05], rowH: 0.48, fontSize: 14, fontFace: BODY, color: HEX.dk1,
    border: [{ type: "none" }, { type: "none" }, { type: "solid", pt: 0.75, color: HEX.accent4 }, { type: "none" }],
    valign: "middle", margin: 0.06, objectName: "margin-table",
  });
}
text(s, R("Whole secret, all ring elements. *Extrapolated from measured single elements. For ML-DSA-44 we ran the whole secret (18 of 20 at 2^{16.1}), and it matched the extrapolation."),
  { x: 8.45, y: 4.0, w: 4.3, h: 0.95, fontSize: 11, color: GREY });
block(s, 8.45, 5.25, 4.3, 1.45);
mono(s, "VERDICT", { x: 8.75, y: 5.4, w: 3, h: 0.28 });
text(s, "No break. Only 0.9 to 1.3 bits above the authors' wall, so little room is left.", { x: 8.75, y: 5.72, w: 3.75, h: 0.9, fontSize: 15, bold: true, color: PAPER });
notes(s);

// ---------- 13. Controls ----------
s = content("Results", "04", "Controls: real keys found, no false keys");
{
  const { xs, w } = columns(s, 4, 1.85, 2.8, 0.6, 12.15, 0.4);
  [["NIST TEST VECTORS", "81/81", "Official ACVP vectors for key generation, signing and verification all pass."],
   ["POSITIVE CONTROL", "9/9", "Leaky ML-DSA (second check removed): the secret is recovered every time."],
   ["NEGATIVE CONTROL", "0/18", "Genuine ML-DSA keys: no false key. It only returns −t_{0}, which is public."],
   ["CALIBRATION", "≤ 2%", "Least squares error matches theory at every N (10 trials per N, seed 2033)."]].forEach(([lab, big, b], i) => {
    mono(s, lab, { x: xs[i], y: 1.85, w, h: 0.28, color: GREY });
    text(s, big, { x: xs[i], y: 2.15, w, h: 1.0, fontSize: 58, fontFace: LIGHT, color: i === 2 ? RED : INK });
    text(s, R(b), { x: xs[i], y: 3.3, w, h: 1.3, fontSize: 14 });
  });
}
hrule(s, 0.6, 4.95, 12.15);
mono(s, "END TO END (GATE B)", { x: 0.6, y: 5.15, w: 4, h: 0.28 });
text(s, R("Real ML-DSA-44 signatures through the TALUS view and the unchanged estimator: key found for 2 of 2 keys at 2×10^{5} and 4×10^{5} signatures, 0 of 2 at 10^{5}. This agrees with N*."),
  { x: 0.6, y: 5.5, w: 7.2, h: 1.15, fontSize: 15 });
block(s, 8.15, 5.1, 4.6, 1.6);
mono(s, "LESSON", { x: 8.45, y: 5.25, w: 3, h: 0.28 });
text(s, R("Without the negative control, the −t_{0} output on genuine ML-DSA could have looked like a leak."),
  { x: 8.45, y: 5.58, w: 4.05, h: 1.0, fontSize: 15, color: PAPER });
notes(s);

// ---------- 14. Other routes ----------
s = content("Results", "04", "Other routes past the cap are closed");
mono(s, "ROUTE", { x: 1.35, y: 1.8, w: 3, h: 0.28, color: GREY });
mono(s, "WHY IT FAILS", { x: 4.6, y: 1.8, w: 3, h: 0.28, color: GREY });
mono(s, "VERDICT", { x: 10.45, y: 1.8, w: 2.3, h: 0.28, color: GREY, align: "right" });
[["Key rotation", "A new key is a fresh key generation (v0.22, Sec. 2.3), so leakage does not carry over.", "closed"],
 ["Rejected attempts", "Filtering happens offline. Rare online failures add at most about 0.03 bits.", "≤ 0.03 bits"],
 ["Corrupt insider", "Can remove its own nonce shares, but T honest shares remain. Needs 2^{24.8} to 2^{29.7} signatures.", "+12 to +16 bits"],
 ["Corrupt coordinator", "Sees a useful value only once every 2^{33.1} to 2^{37.3} sessions.", "impractical"],
 ["Lattice finishing", "At the cap about 43% of entries are right. Attack cost only falls from 2^{123.8} to 2^{120.6}.", "still 2^{120}"]].forEach(([h, b, v], i) => {
  const y = 2.15 + i * 0.92;
  hrule(s, 0.6, y, 12.15, i === 0 ? INK : RULE);
  mono(s, `0${i + 1}`, { x: 0.6, y, w: 0.6, h: 0.92, valign: "middle", fontSize: 13 });
  text(s, h, { x: 1.35, y, w: 3.1, h: 0.92, fontSize: 18, bold: true, fontFace: HEAD, valign: "middle" });
  text(s, R(b), { x: 4.6, y, w: 5.6, h: 0.92, fontSize: 14, valign: "middle", color: GREY });
  text(s, R(v), { x: 10.45, y, w: 2.3, h: 0.92, fontSize: 15, fontFace: MONO, bold: true, valign: "middle", align: "right" });
});
hrule(s, 0.6, 2.15 + 5 * 0.92, 12.15, INK);
notes(s);

// ---------- 15. Side findings ----------
pres.addSection({ title: "Side findings" });
s = content("Side findings", "05", "Side findings from the stretch goals");
{
  const { xs, w } = columns(s, 3, 1.85, 4.2);
  [["Mithril", "PROOF GAP, NOT AN ATTACK", INK, [
      "Claims safety for 2^{50} signing queries.",
      "A lemma it copies (Devevey et al., App. A.6) uses exponent n − 1 instead of (n − 1)/2.",
      "Corrected, the theorem covers only 2^{26} to 2^{37}.",
      "Its real Go transcripts show no s_{2} leak (slope 0.004 ± 0.10)."]],
   ["Kao P2", "KEY EXPOSURE", RED, [
      "Every party broadcasts W_{i}. The masks cancel, so ΣW_{i} = A·y is public.",
      "Gaussian elimination gives y. Then s_{1} = c^{−1}(z − y).",
      "Full ML-DSA size: 15 of 15 keys per set, under 0.2 s each.",
      "Hold back one W_{i} and it drops to 0 of 15."]],
   ["Quorus, Trilithium", "ERRATA ONLY", GREY, [
      "No statistical leak found. All 272,664 Quorus signatures verify.",
      "Quorus: a wrong bound (Functionality 6) and a wrong denominator (Lemma 8).",
      "Trilithium: a simulation gap when the server cheats, worth at most about log_{2}(attempts) bits, once."]]].forEach(([name, tag, tagCol, items], i) => {
    text(s, name, { x: xs[i], y: 1.8, w, h: 0.55, fontSize: 26, bold: true, fontFace: HEAD });
    mono(s, "● " + tag, { x: xs[i], y: 2.4, w, h: 0.28, color: tagCol });
    text(s, P(items, { bullet: true, paraSpaceAfter: 6 }), { x: xs[i], y: 2.9, w, h: 3.1, fontSize: 14 });
  });
}
hrule(s, 0.6, 6.2, 12.15);
text(s, "The Mithril and Kao findings are our reading of public documents. Disclosure to the authors is still pending.", { x: 0.6, y: 6.3, w: 12.15, h: 0.35, fontSize: 13, color: GREY });
notes(s);

// ---------- 16. Limits and prototype ----------
pres.addSection({ title: "Wrap-up" });
s = content("Wrap-up", "06", "Limits and the Phase 3 prototype");
mono(s, "LIMITS WE STATE OPENLY", { x: 0.6, y: 1.85, w: 5.5, h: 0.28 });
["The TALUS channel is our model. The v0.22 writeup does not list what each signature releases.",
 "The whole secret was run for ML-DSA-44 only. 65 and 87 are extrapolated.",
 "No lattice-level test of rejected attempts in Quorus and Trilithium.",
 "Our corrected Mithril bound has not been reviewed outside our team."].forEach((b, i) => {
  const y = 2.3 + i * 1.08;
  if (i > 0) hrule(s, 0.6, y - 0.12, 5.75);
  text(s, String(i + 1), { x: 0.6, y: y - 0.08, w: 0.5, h: 0.7, fontSize: 34, fontFace: LIGHT, color: RED });
  text(s, b, { x: 1.2, y, w: 5.15, h: 0.9, fontSize: 15 });
});
block(s, 6.85, 1.85, 5.9, 4.85);
mono(s, "THE PROTOTYPE WILL SHOW", { x: 7.2, y: 2.05, w: 5, h: 0.28 });
text(s, P([
  "One command: a transcript file and a parameter set go in. The margin table comes out (N*, bits above cap and wall) with its controls, trials and seeds.",
  "Uses the values the real TALUS code releases, once its package appears (from March 2027).",
  "Runs the whole-secret ILP for ML-DSA-65 and 87 instead of extrapolating.",
], { bullet: true, paraSpaceAfter: 8 }), { x: 7.2, y: 2.45, w: 5.25, h: 2.7, fontSize: 15, color: PAPER });
block(s, 7.2, 5.3, 5.2, 1.1, PANEL);
text(s, P([["# today: every fast table and figure", { color: MID, fontSize: 11 }], ["$ python -m experiments.reproduce --fast", { color: PAPER, fontSize: 14 }]], { paraSpaceAfter: 4 }),
  { x: 7.45, y: 5.3, w: 4.9, h: 1.1, valign: "middle", fontFace: MONO });
notes(s);

// ---------- 17. Closing ----------
s = pres.addSlide({ masterName: "DARK", sectionTitle: "Wrap-up" });
mono(s, "06 — TAKEAWAYS", { x: 0.7, y: 0.7, w: 6, h: 0.3 });
["The TALUS cap holds in our model, but only by about 3 to 3.5 bits, not the 15 the published attack implied.",
 "Using the hard edges of the noise plus an integer search cuts the signatures needed by about 50,000×. Controls show the tool finds real keys and no false ones.",
 "Side findings: a Mithril proof gap, a one-signature key leak in Kao's P2 mode, and errata in Quorus and Trilithium."].forEach((b, i) => {
  const y = 1.35 + i * 1.3;
  text(s, String(i + 1), { x: 0.7, y: y - 0.1, w: 0.6, h: 0.8, fontSize: 44, fontFace: LIGHT, color: RED });
  text(s, b, { x: 1.4, y, w: 6.9, h: 1.15, fontSize: 17, color: PAPER });
});
hrule(s, 0.7, 5.4, 7.6, C.accent6);
text(s, "Thank you. Questions?", { x: 0.7, y: 5.6, w: 7.6, h: 0.9, fontSize: 44, fontFace: LIGHT, color: PAPER });
lattice(s, 8.9, 0.9, 9, 14, 0.43);
notes(s);

// ---------- write, theme, and clean the package ----------
(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  const out = new JSZip(); // copy files only: folder entries upset cloud viewers
  for (const [f, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue;
    if (/^ppt\/charts\/chart\d+\.xml$/.test(f)) {
      const xml = await entry.async("string");
      out.file(f, xml.replace(/<c:pt idx="\d+"><c:v><\/c:v><\/c:pt>/g, ""), { createFolders: false }); // drop empty scatter points
    } else {
      out.file(f, await entry.async("nodebuffer"), { createFolders: false });
    }
  }
  fs.writeFileSync(OUT, await out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT, "slides with notes:", noteIdx);
})();
