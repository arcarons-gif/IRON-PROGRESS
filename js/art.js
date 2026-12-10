/* art.js — ilustraciones SVG originales: figuras de ejecución y mapa muscular */
const LEN = { torso: 40, ua: 22, fa: 22, th: 30, sh: 30, foot: 11 };
const dv = a => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)];
const addv = (p, l, a) => { const d = dv(a); return [p[0] + l * d[0], p[1] + l * d[1]]; };
const P = p => p.map(v => round(v, 1)).join(' ');

function joints(p) {
  let hip, neck; const d = dv(p.t);
  if (p.n) { neck = p.n; hip = [neck[0] - LEN.torso * d[0], neck[1] - LEN.torso * d[1]]; }
  else { hip = p.h; neck = [hip[0] + LEN.torso * d[0], hip[1] + LEN.torso * d[1]]; }
  const head = addv(neck, 11, p.t);
  const el = addv(neck, LEN.ua, p.ua), wr = addv(el, LEN.fa, p.fa);
  const kn = addv(hip, LEN.th, p.th), an = addv(kn, LEN.sh, p.sh), toe = addv(an, LEN.foot, p.ft ?? 90);
  const j = { hip, neck, head, el, wr, kn, an, toe };
  if (p.th2 !== undefined) { j.kn2 = addv(hip, LEN.th, p.th2); j.an2 = addv(j.kn2, LEN.sh, p.sh2); j.toe2 = addv(j.an2, LEN.foot, p.ft2 ?? 90); }
  if (p.ua2 !== undefined) { j.el2 = addv(neck, LEN.ua, p.ua2); j.wr2 = addv(j.el2, LEN.fa, p.fa2); }
  return j;
}
function glyph(eq, pt, fam) {
  if (!pt) return '';
  const [x, y] = pt;
  if (eq === 'db') return `<g class="eq"><rect x="${x - 10}" y="${y - 2.2}" width="20" height="4.4" rx="2"/><rect x="${x - 11}" y="${y - 7}" width="5" height="14" rx="2"/><rect x="${x + 6}" y="${y - 7}" width="5" height="14" rx="2"/></g>`;
  if (eq === 'bar') return `<g class="eq"><circle cx="${x}" cy="${y}" r="11" fill="none" stroke-width="4"/><circle cx="${x}" cy="${y}" r="2.5"/></g>`;
  if (eq === 'disc') return `<g class="eq"><circle cx="${x}" cy="${y}" r="9" fill="none" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="2"/></g>`;
  if (eq === 'ankle') return `<g class="eq"><rect x="${x - 3}" y="${y - 7}" width="6" height="14" rx="3"/></g>`;
  if (eq === 'cable' && fam.pulley) return `<g class="eq"><line x1="${fam.pulley[0]}" y1="${fam.pulley[1]}" x2="${x}" y2="${y}" stroke-width="1.6" stroke-dasharray="3 2"/><rect x="${x - 6}" y="${y - 2}" width="12" height="4" rx="2"/></g>`;
  return '';
}
function figure(p, fam, eq) {
  const j = joints(p); const L = (a, b, w, o = 1) => `<line x1="${round(a[0], 1)}" y1="${round(a[1], 1)}" x2="${round(b[0], 1)}" y2="${round(b[1], 1)}" stroke-width="${w}" opacity="${o}"/>`;
  let s = '<g class="fig">';
  if (j.kn2) s += L(j.hip, j.kn2, 5, .45) + L(j.kn2, j.an2, 5, .45) + L(j.an2, j.toe2, 4, .45);
  if (j.el2) s += L(j.neck, j.el2, 4.5, .45) + L(j.el2, j.wr2, 4.5, .45);
  s += L(j.hip, j.kn, 6) + L(j.kn, j.an, 5.5) + L(j.an, j.toe, 4.5);
  s += L(j.hip, j.neck, 8);
  s += `<circle cx="${round(j.head[0], 1)}" cy="${round(j.head[1], 1)}" r="7.5" class="hd"/>`;
  s += L(j.neck, j.el, 5) + L(j.el, j.wr, 4.5);
  s += '</g>';
  const at = fam.at || 'wr'; let pt = at === 'hip' ? j.hip : at === 'kn' ? j.kn : at === 'an' ? j.an : at === 'ne' ? [j.neck[0] + (fam.off ? fam.off[0] : 0), j.neck[1] + (fam.off ? fam.off[1] : 0)] : j.wr;
  return s + glyph(fam.eq || eq, pt, fam);
}
const FL = '<line class="fl" x1="8" y1="160" x2="192" y2="160"/>';
const BENCH = (x1, x2, top) => `<rect class="sc" x="${x1}" y="${top}" width="${x2 - x1}" height="8" rx="3"/><rect class="sc" x="${x1 + 8}" y="${top + 8}" width="5" height="${160 - top - 8}"/><rect class="sc" x="${x2 - 13}" y="${top + 8}" width="5" height="${160 - top - 8}"/>`;
/* familias de poses (A = inicio, B = final). Ángulos: 0 = abajo, 90 = derecha, 180 = arriba */
const LYING = { t: 270, th: 70, sh: 355 };
const FAM = {
  press_flat: { shapes: FL + BENCH(55, 150, 124), A: { h: [135, 118], ...LYING, ua: 180, fa: 180 }, B: { h: [135, 118], ...LYING, ua: 125, fa: 180 } },
  press_flat_floor: { shapes: FL, A: { h: [135, 152], t: 270, th: 120, sh: 40, ua: 180, fa: 180 }, B: { h: [135, 152], t: 270, th: 120, sh: 40, ua: 125, fa: 180 } },
  press_incline: { shapes: FL + '<line class="sc" x1="122" y1="127" x2="76" y2="94" stroke-width="7" stroke-linecap="round"/><rect class="sc" x="118" y="126" width="34" height="7" rx="3"/><rect class="sc" x="130" y="133" width="5" height="27"/>', A: { h: [122, 119], t: 235, th: 75, sh: 355, ua: 185, fa: 185 }, B: { h: [122, 119], t: 235, th: 75, sh: 355, ua: 140, fa: 185 } },
  pullup: { shapes: '<line class="sc" x1="55" y1="22" x2="145" y2="22" stroke-width="4" stroke-linecap="round"/><rect class="sc" x="52" y="22" width="4" height="140"/><rect class="sc" x="144" y="22" width="4" height="140"/>', A: { n: [100, 66], t: 180, th: 0, sh: 340, ua: 180, fa: 180 }, B: { n: [92.4, 24], t: 180, th: 5, sh: 335, ua: 10, fa: 170 } },
  row_bar: { shapes: FL, A: { h: [80, 100], t: 135, th: 10, sh: 350, ua: 0, fa: 0 }, B: { h: [80, 100], t: 135, th: 10, sh: 350, ua: 315, fa: 45 } },
  row_uni: { shapes: FL + BENCH(132, 185, 136), A: { h: [90, 100], t: 100, th: 350, sh: 0, ua: 0, fa: 0, ua2: 15, fa2: 15 }, B: { h: [90, 100], t: 100, th: 350, sh: 0, ua: 290, fa: 20, ua2: 15, fa2: 15 } },
  curl: { shapes: FL, A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 0, fa: 0 }, B: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 5, fa: 150 } },
  tri_lying: { shapes: FL + BENCH(55, 150, 124), A: { h: [135, 118], ...LYING, ua: 180, fa: 180 }, B: { h: [135, 118], ...LYING, ua: 180, fa: 300 } },
  squat: { shapes: FL, A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 20, fa: 160 }, B: { h: [78, 126], t: 165, th: 80, sh: 345, ua: 20, fa: 165 } },
  hinge: { shapes: FL, A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 0, fa: 0 }, B: { h: [68, 102], t: 100, th: 15, sh: 350, ua: 0, fa: 0 } },
  bulgarian: { shapes: FL + BENCH(28, 68, 122), A: { h: [108, 100], t: 180, th: 0, sh: 0, th2: 307, sh2: 266, ft2: 270, ua: 0, fa: 0 }, B: { h: [94, 126], t: 172, th: 75, sh: 330, th2: 309, sh2: 214, ft2: 270, ua: 0, fa: 0 } },
  lunge: { shapes: FL, A: { h: [114, 100], t: 180, th: 0, sh: 0, th2: 355, sh2: 355, ua: 0, fa: 0 }, B: { h: [100, 126], t: 180, th: 75, sh: 330, th2: 335, sh2: 265, ft2: 90, ua: 0, fa: 0 } },
  leg_ext: { eq: 'ankle', at: 'an', shapes: FL + '<rect class="sc" x="56" y="117" width="62" height="8" rx="3"/><line class="sc" x1="66" y1="120" x2="60" y2="62" stroke-width="7" stroke-linecap="round"/><rect class="sc" x="84" y="125" width="5" height="35"/>', A: { h: [92, 112], t: 185, th: 90, sh: 0, ua: 40, fa: 100 }, B: { h: [92, 112], t: 185, th: 90, sh: 85, ua: 40, fa: 100 } },
  calf: { shapes: FL, A: { h: [100, 100], t: 180, th: 0, sh: 0, ft: 90, ua: 0, fa: 0 }, B: { h: [100, 92], t: 180, th: 0, sh: 0, ft: 140, ua: 0, fa: 0 } },
  calf_seated: { at: 'kn', shapes: FL + BENCH(70, 142, 136), A: { h: [100, 130], t: 180, th: 90, sh: 0, ft: 90, ua: 40, fa: 90 }, B: { h: [100, 130], t: 180, th: 88, sh: 355, ft: 125, ua: 40, fa: 90 } },
  crunch: { at: 'ne', off: [13, -9], shapes: FL, A: { h: [130, 152], t: 270, th: 120, sh: 40, ua: 150, fa: 250 }, B: { h: [130, 152], t: 235, th: 120, sh: 40, ua: 150, fa: 250 } },
  ohp: { shapes: FL, A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 20, fa: 180 }, B: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 175, fa: 175 } },
  pulldown: { eq: 'cable', pulley: [90, 8], shapes: FL + '<rect class="sc" x="64" y="126" width="56" height="8" rx="3"/><rect class="sc" x="84" y="134" width="5" height="26"/><line class="sc" x1="70" y1="8" x2="140" y2="8" stroke-width="4" stroke-linecap="round"/>', A: { h: [92, 121], t: 190, th: 90, sh: 0, ua: 175, fa: 175 }, B: { h: [92, 121], t: 190, th: 90, sh: 0, ua: 20, fa: 170 } },
  pushdown: { eq: 'cable', pulley: [124, 8], shapes: FL + '<line class="sc" x1="100" y1="8" x2="150" y2="8" stroke-width="4" stroke-linecap="round"/>', A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 0, fa: 100 }, B: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 0, fa: 5 } },
  hip_thrust: { at: 'hip', shapes: FL + BENCH(30, 86, 128), A: { n: [76, 123], t: 250, th: 100, sh: 0, ua: 90, fa: 90 }, B: { n: [76, 123], t: 270, th: 95, sh: 0, ua: 90, fa: 90 } },
  hang_knee: { shapes: '<line class="sc" x1="55" y1="22" x2="145" y2="22" stroke-width="4" stroke-linecap="round"/><rect class="sc" x="52" y="22" width="4" height="140"/><rect class="sc" x="144" y="22" width="4" height="140"/>', A: { n: [100, 66], t: 180, th: 0, sh: 350, ua: 180, fa: 180 }, B: { n: [100, 66], t: 180, th: 115, sh: 20, ua: 180, fa: 180 } },
  row_seated: { eq: 'cable', pulley: [176, 124], shapes: FL + '<rect class="sc" x="60" y="128" width="52" height="8" rx="3"/><rect class="sc" x="150" y="118" width="30" height="42" rx="4"/>', A: { h: [92, 124], t: 170, th: 75, sh: 15, ua: 90, fa: 90 }, B: { h: [92, 124], t: 185, th: 75, sh: 15, ua: 300, fa: 80 } },
  pushup: { shapes: FL, A: { n: [130, 116], t: 116, th: 296, sh: 296, ft: 150, ua: 0, fa: 0 }, B: { n: [147, 146], t: 98, th: 278, sh: 278, ft: 150, ua: 250, fa: 10 } },
  tri_overhead: { shapes: FL, A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 175, fa: 175 }, B: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 175, fa: 330 } },
  stepup: { shapes: FL + '<rect class="sc" x="95" y="135" width="55" height="25" rx="3"/>', A: { h: [80, 100], t: 180, th: 80, sh: 0, th2: 355, sh2: 355, ua: 0, fa: 0 }, B: { h: [112, 75], t: 180, th: 0, sh: 0, th2: 10, sh2: 330, ua: 0, fa: 0 } },
  bridge: { at: 'hip', shapes: FL, A: { h: [118, 152], t: 270, th: 120, sh: 40, ua: 150, fa: 250 }, B: { n: [78, 150], t: 300, th: 95, sh: 0, ua: 150, fa: 250 } },
  leg_raise: { shapes: FL + BENCH(50, 150, 124), A: { h: [130, 118], t: 270, th: 90, sh: 90, ua: 270, fa: 270 }, B: { h: [130, 118], t: 270, th: 180, sh: 180, ua: 270, fa: 270 } },
  face_pull: { eq: 'cable', pulley: [176, 38], shapes: FL + '<rect class="sc" x="170" y="30" width="14" height="130" rx="3"/>', A: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 95, fa: 95 }, B: { h: [100, 100], t: 180, th: 0, sh: 0, ua: 100, fa: 230 } },
};
/* figuras frontales (elevaciones laterales / pájaros) */
function frontFig(kind, ang, eq) {
  const bent = kind === 'rear'; const sy = bent ? 80 : 58, hy = bent ? 112 : 108, head = bent ? [100, 62] : [100, 40];
  let out = '<g class="fig">';
  out += `<line x1="92" y1="${hy}" x2="90" y2="160" stroke-width="6"/><line x1="108" y1="${hy}" x2="110" y2="160" stroke-width="6"/>`;
  out += `<line x1="100" y1="${sy}" x2="100" y2="${hy}" stroke-width="9"/><line x1="83" y1="${sy}" x2="117" y2="${sy}" stroke-width="6"/>`;
  out += `<circle cx="${head[0]}" cy="${head[1]}" r="8" class="hd"/>`;
  const wr = [];
  for (const s of [-1, 1]) {
    const a = ang * Math.PI / 180, a2 = Math.max(ang - 14, 0) * Math.PI / 180, sx = 100 + s * 17;
    const e = [sx + s * Math.sin(a) * 22, sy + Math.cos(a) * 22], w = [e[0] + s * Math.sin(a2) * 22, e[1] + Math.cos(a2) * 22];
    out += `<line x1="${sx}" y1="${sy}" x2="${round(e[0], 1)}" y2="${round(e[1], 1)}" stroke-width="5"/><line x1="${round(e[0], 1)}" y1="${round(e[1], 1)}" x2="${round(w[0], 1)}" y2="${round(w[1], 1)}" stroke-width="4.5"/>`; wr.push(w);
  }
  out += '</g>' + wr.map(w => glyph(eq === 'cable' ? 'db' : eq, w, {})).join('');
  return out;
}
function poseKey(ex) { return ex.pose === 'press_flat' && ex.scene === 'floor' ? 'press_flat_floor' : ex.pose; }
function eqFor(ex) { return ex.load.k === 'db' ? 'db' : ex.load.k === 'bar' ? 'bar' : ex.load.k === 'disc' ? 'disc' : ex.load.k === 'mach' ? 'cable' : 'none'; }
function poseSVG(ex, which) {
  const key = poseKey(ex), eq = eqFor(ex);
  if (key === 'lat_raise') return frontFig('lat', which === 'A' ? 6 : 88, eq);
  if (key === 'fly_rear') return frontFig('rear', which === 'A' ? 6 : 86, eq);
  const fam = FAM[key] || FAM.curl;
  return `<g class="sc-g">${fam.shapes}</g>` + figure(fam[which], fam, eq);
}
const FIGCSS = '.fig line{stroke:var(--tx);stroke-linecap:round}.fig .hd{fill:var(--tx)}.sc,.fl{stroke:var(--line);fill:var(--line)}.fl{stroke-width:2;fill:none}.eq{fill:var(--lime);stroke:var(--lime)}.eq line{stroke:var(--lime)}.sc-g line.sc{fill:none}';
function exSVG(ex, which) {
  return `<svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(ex.n)} — ${which === 'A' ? 'posición inicial' : 'posición final'}"><style>${FIGCSS}</style>${poseSVG(ex, which)}</svg>`;
}
/* animación suave alternando inicio/final (se desactiva con prefers-reduced-motion) */
function exAnim(ex, cls = '') {
  return `<div class="ex-img pose-anim ${cls}"><svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(ex.n)}"><style>${FIGCSS}</style><g class="pa">${poseSVG(ex, 'A')}</g><g class="pb">${poseSVG(ex, 'B')}</g></svg></div>`;
}

/* ---------- mapa muscular ---------- */
const MR = { // mitad derecha del cuerpo (x>50); se refleja para la izquierda
  front: [
    ['trapecio', 'M51 29 L58 31 L66 35 L58 38 L51 34 Z'],
    ['pecho', 'M51 40 C58 36 68 37 72 43 C73 51 66 57 51 56 Z'],
    ['hombro_ant', 'M70 36 C75 33 80 36 80 42 C80 47 76 49 72 46 C70 43 69 40 70 36 Z'],
    ['hombro_lat', 'M80 38 C84 38 87 42 87 47 C86 51 83 50 81 47 C80 44 80 41 80 38 Z'],
    ['biceps', 'M78 52 C82 50 87 53 87 61 C86 69 82 72 79 70 C76 66 76 58 78 52 Z'],
    ['antebrazo', 'M79 73 C83 72 88 75 89 82 L91 96 L87 98 L82 96 L79 84 Z'],
    ['abdomen', 'M51 58 L63 58 C64 70 64 85 61 99 L51 101 Z'],
    ['aductores', 'M52 108 L58 108 L60 128 L53 130 Z'],
    ['cuadriceps', 'M58 108 C65 108 71 112 71 122 L68 152 C63 155 58 153 56 148 L58 128 Z'],
    ['gemelos', 'M57 158 C62 157 68 160 68 170 L65 190 L59 190 L57 172 Z'],
  ],
  back: [
    ['trapecio', 'M51 28 L60 31 L67 36 L63 52 L51 66 Z'],
    ['hombro_post', 'M69 36 C75 33 81 36 81 43 C80 48 76 49 72 46 C70 43 69 40 69 36 Z'],
    ['espalda_media', 'M52 54 L62 52 L64 62 L58 68 L52 68 Z'],
    ['dorsal', 'M52 70 L58 69 L66 62 L70 54 C72 62 70 76 62 90 L52 94 Z'],
    ['triceps', 'M78 52 C82 50 87 53 87 61 C86 69 82 72 79 70 C76 66 76 58 78 52 Z'],
    ['antebrazo', 'M79 73 C83 72 88 75 89 82 L91 96 L87 98 L82 96 L79 84 Z'],
    ['lumbar', 'M51 94 L60 93 L60 106 L51 108 Z'],
    ['gluteos', 'M51 108 C60 104 71 108 71 118 C69 127 58 129 51 125 Z'],
    ['isquios', 'M52 130 C60 128 69 130 70 138 L67 158 C62 161 56 160 53 156 Z'],
    ['gemelos', 'M55 162 C61 160 68 164 68 174 L65 192 L58 192 L55 176 Z'],
  ]
};
const SIL = 'M50 22 L58 25 L72 30 C80 32 87 37 88 47 L91 74 L93 98 L89 102 L84 100 L81 82 L78 64 C76 70 73 76 72 84 L71 104 C73 112 73 126 72 142 L70 170 L69 196 L59 198 L58 172 L56 150 L53 128 L50 114 Z';
function muscleMap(opt = {}) {
  // opt.p / opt.s: arrays de ids (destacar); opt.heat: {id: 0..1}
  const P1 = new Set(opt.p || []), P2 = new Set(opt.s || []), heat = opt.heat || null;
  const style = id => {
    if (heat) { const v = heat[id]; return v > 0 ? ` style="fill:var(--lime);fill-opacity:${(0.2 + 0.8 * Math.min(1, v)).toFixed(2)}"` : ''; }
    return '';
  };
  const cls = id => heat ? 'mpath' : P1.has(id) ? 'mpath mp1' : P2.has(id) ? 'mpath mp2' : 'mpath';
  const side = (name, label) => {
    const half = MR[name].map(([id, d]) => `<path class="${cls(id)}"${style(id)} d="${d}"><title>${MUSCLES[id]}</title></path>`).join('');
    return `<g><text x="50" y="8" text-anchor="middle" font-size="7" fill="var(--tx3)" font-weight="600">${label}</text>
      <path class="mbody" d="${SIL}"/><path class="mbody" d="${SIL}" transform="matrix(-1 0 0 1 100 0)"/>
      <circle class="mbody" cx="50" cy="14" r="8.5" transform="translate(0 4)"/>
      <g>${half}</g><g transform="matrix(-1 0 0 1 100 0)">${half}</g></g>`;
  };
  return `<div class="row" style="align-items:flex-start;gap:6px"><svg class="muscle-svg" viewBox="0 0 100 205" aria-label="Mapa muscular frontal">${side('front', 'FRONTAL')}</svg><svg class="muscle-svg" viewBox="0 0 100 205" aria-label="Mapa muscular posterior">${side('back', 'POSTERIOR')}</svg></div>`;
}
