// Draws a character made of layers with WebGL 2: every layer turns where it stands, together or taken apart.
// Units are those of the sculpt: z is up, 0 is the ground, 600 the top of the head, and the face looks along -y.
// The light is the painted light of toon_kit.py (paint()): it belongs to the character, so it turns with her.
import { MeshoptDecoder } from '../../node_modules/meshoptimizer/meshopt_decoder_reference.js'; // plain JavaScript, so no page needs to allow WebAssembly

type Vec = [number, number, number];
type Mat = { shade: Vec; deep: Vec; edge: Vec; at: number; soft: number; gloss: number; kind: number; shine: Vec; shine_k: number };
type Draw = { atom: string; part: string; mat: string; line: Vec; wide: number; thick: number; n: number; i: number; edge: number; net?: number; b: [number, number][] };
type File = { lo: Vec; size: number; draws: Draw[] };
export type Model = { head: { z: number; y: number; ring: number }; clay: Vec; mats: Record<string, Mat>; files: Record<string, File> };
export type Layer = { mesh: string[]; mid: Vec; to: [number, number]; z: number; pieces: number; tris: number };
export type Tab = { view: [number, number]; axis: Vec; stage: [number, number]; near?: [number, number, number, number]; layers: Record<string, Layer> };
type Part = Draw & { lo: Vec; size: number; fill: WebGLVertexArrayObject; count: number; index: Uint32Array; web?: Uint32Array; at: WebGLBuffer[]; wire?: WebGLVertexArrayObject; lines: number; some: Float32Array };
/** What the page wants to see. put: how far each layer is out (0 to 1). fade: how much the others step back for `on`. worn: the clothes are on.
 * how: with its colours, in plain grey clay, or as triangles. bare: the body without clothes is clay (1) instead of painted skin (0). skin: which picture of the skin. */
export type Look = 'skin' | 'clay' | 'wire';
export type View = { tab: string; how: Look; skin: string; yaw: number; pitch: number; scale: number; x: number; y: number; put: Record<string, number>; on: string; fade: number; worn: number; bare: number };

/** The skin is one mesh from the crown to the toes. Where a tab looks at the face, a ball is cut out of it. */
const SKIN = 'Skin', NAILS = ['Nails', 'Toenails']; // the nails are plates of their own and go with the body
const hash = (s: string) => [...s].reduce((n, c) => n + c.charCodeAt(0), 0);
const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Right, up and towards the viewer for a camera `yaw` and `pitch` degrees round the character. */
export const axes = (yaw: number, pitch: number): [Vec, Vec, Vec] => {
  const a = yaw * Math.PI / 180, e = pitch * Math.PI / 180, [ca, sa, ce, se] = [Math.cos(a), Math.sin(a), Math.cos(e), Math.sin(e)];
  return [[ca, sa, 0], [-sa * se, ca * se, ce], [sa * ce, -ca * ce, se]];
};

const VERT = `#version 300 es
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aB; layout(location=4) in vec2 aT;
uniform vec3 uLo, uR, uU, uD, uMid, uAt; uniform float uSize, uWide, uTuck; uniform vec4 uView;
out vec3 vP, vN, vC; out vec4 vB; out vec2 vT; flat out float vI; out float vUnder;
void main() {
  // skin under cloth isn't drawn while the clothes are on, and sinks in a little as they start to come off
  vUnder = step(.5, aN.w); vec3 p = uLo + aP.xyz * uSize - aN.xyz * vUnder * uTuck;
  vP = p; vN = aN.xyz; vC = aC.rgb; vB = aB; vT = aT; vI = floor(aC.a * 255. + .5);
  vec3 q = p + normalize(aN.xyz) * uWide - uMid;
  q = vec3(dot(q, uR), dot(q, uU), dot(q, uD)) + uAt;
  gl_Position = vec4((q.xy - uView.zw) * uView.xy, -q.z / 3000., 1.);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec3 vP, vN, vC; in vec4 vB; in vec2 vT; flat in float vI; in float vUnder; out vec4 color;
uniform int uMode, uKind; uniform vec3 uShade, uDeep, uEdge, uShine, uFlat, uD, uSun; uniform vec4 uTone, uNear, uHead; uniform float uAlpha, uShineK, uWorn, uHue, uBack, uClay; uniform vec3 uMud;
uniform float uPaint; uniform sampler2D uPic;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 srgb(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
float rnd(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(rnd(i), rnd(i + vec3(1, 0, 0)), f.x), mix(rnd(i + vec3(0, 1, 0)), rnd(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(rnd(i + vec3(0, 0, 1)), rnd(i + vec3(1, 0, 1)), f.x), mix(rnd(i + vec3(0, 1, 1)), rnd(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float tri(float u, float q) { return abs(mod(u, 2. * q) - q) / q; }
const vec3 KEY = normalize(vec3(-.50, -.62, .60)), FACE = normalize(vec3(-.35, -.80, .48)), HAIR = normalize(vec3(-.22, -.50, .84));
vec3 paint(vec3 base, vec3 n) {
  vec3 m = n; vec3 h = vP - vec3(0., uHead.y, 0.);
  if (uKind == 1) m = normalize(.3 * n + .7 * normalize(vec3(h.xy, max(h.z - uHead.x, 0.)) + 1e-4));
  float fine = noise(vP * vec3(.35, .35, .06)) - .5, at = uTone.x, soft = uTone.y;
  vec2 b = mix(vB.zw, vB.xy, uWorn);
  float j = dot(m, uKind == 2 ? FACE : uKind == 1 ? HAIR : KEY) * .5 + .5 + fine * (uKind == 2 ? .02 : .09);
  float lit = smoothstep(at, at + soft, j) * smoothstep(.42, .54, b.x + fine * .3), band = smoothstep(at - .08, at, j) * (1. - lit);
  float fold = uKind == 2 ? 0. : .9 * (1. - smoothstep(.18, .40, b.y + fine * .2));
  vec3 s = base * uShade, c = mix(mix(s, s * uDeep, fold), mix(base, s, fold * .45), lit);
  c = mix(c, base * uEdge, band * .7);
  if (uTone.z > 0.) c = mix(c, 1. - (1. - c) * (1. - vec3(1., .95, .85)), uTone.z * smoothstep(.93, .95, dot(n, normalize(uD + KEY))));
  if (uShineK > 0.) { // the ring of light on the hair
    float an = atan(h.x, -h.y), u = an * 38. + noise(vec3(an * 5., 0., 0.)) * 7., big = noise(vec3(an * 9., 3., 0.)), d = h.z - uHead.z;
    float lo = -6.4 + tri(u, 2.7) * (big * 5.6 + 1.6), up = 2.2 + tri(u + 1.3, 2.1) * (big * 3.2 + .6);
    float ring = smoothstep(-.15, .25, d - lo) * smoothstep(-.15, .25, up - d) * smoothstep(.38, .43, noise(vec3(u / 1.15, 7., h.z / 34.))) * (1. - .8 * smoothstep(-16., 6., h.y));
    c = mix(c, uShine, ring * uShineK);
  }
  return c;
}
void main() {
  if (vUnder > .5 && uWorn > .7) discard;
  if (uNear.w > 0. && distance(vP, uNear.xyz) > uNear.w) discard;
  if (uMode == 1) { color = vec4(uFlat * uAlpha, uAlpha); return; }
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), c;
  if (uMode == 2) { // triangles: one colour for each piece
    c = uHue < 0. ? vec3(.839, .816, .831) : .96 * mix(vec3(1.), clamp(abs(fract(fract((uHue + vI) * .381966) + vec3(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., 0., 1.), .42);
    c = lin(c) * (.62 + .38 * max(dot(n, uSun), -.4));
  } else {
    vec3 base = uPaint > 0. ? lin(texture(uPic, vT).rgb) : lin(vC); // the skin has a picture, everything else a colour at each point
    c = uBack > 0. && !gl_FrontFacing ? vec3(.055, .028, .036) : uKind == 3 ? base : paint(base, n);
    if (uClay > 0.) { // one plain colour under a soft light from the side of the viewer, so every bump of the shape can be seen
      float up = dot(n, uSun) * .5 + .5, in_ = mix(vB.w, vB.y, uWorn); c = mix(c, uMud * (.10 + .98 * pow(up, 1.7)) * mix(1., smoothstep(-.35, .55, in_), .75) * (uBack > 0. && !gl_FrontFacing ? .25 : 1.), uClay);
    }
  }
  color = vec4(srgb(c) * uAlpha, uAlpha);
}`;

export class Stage {
  gl: WebGL2RenderingContext;
  parts = new Map<string, Part[]>(); // 'hair/tail' -> its meshes
  private u: Record<string, WebGLUniformLocation | null> = {};
  private pics = new Map<string, WebGLTexture>(); // the pictures of the skin that have arrived
  private loads = new Map<string, Promise<void>>();
  private ids?: { frame: WebGLFramebuffer; w: number; h: number; px: Uint8Array; key: string; names: string[] };
  got = 0; // bytes that have arrived

  constructor(public canvas: HTMLCanvasElement, public model: Model, public tabs: Record<string, Tab>, private url: Record<string, string>, private arrived: () => void) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true })!, p = gl.createProgram()!;
    for (const [type, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'WebGL');
    gl.useProgram(p);
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i)!; this.u[name] = gl.getUniformLocation(p, name); }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL);
  }

  // ---------- loading ----------
  files(tab: string) { return [...new Set(Object.values(this.tabs[tab].layers).flatMap(l => l.mesh.map(m => m.split('/')[0])))]; }
  load(tab: string) { return Promise.all(this.files(tab).map(f => { let p = this.loads.get(f); if (!p) this.loads.set(f, p = this.fetch(f)); return p; })); }
  ready(tab: string) { return Object.values(this.tabs[tab].layers).every(l => this.of(l).length); }
  /** Fetches a picture of the skin. */
  async wear(name: string) {
    if (this.pics.has(name)) return;
    const gl = this.gl, img = new Image(); img.src = this.url[`skin-${name}`]; await img.decode();
    const pic = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, pic); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); this.pics.set(name, pic);
  }
  private async fetch(name: string) {
    const gl = this.gl, { lo, size, draws } = this.model.files[name];
    if (name === 'body') await this.wear('own');
    const back = await fetch(this.url[name]); if (!back.ok) throw new Error(`${name}: ${back.status}`);
    const file = new Uint8Array(await back.arrayBuffer()), made = new Map<string, Part[]>();
    for (const d of draws) {
      const vao = gl.createVertexArray()!, at: WebGLBuffer[] = [], some = new Float32Array(Math.min(d.n, 240) * 3); gl.bindVertexArray(vao);
      const read = (k: number, n: number, step: number, how: 'decodeVertexBuffer' | 'decodeIndexBuffer' | 'decodeIndexSequence') => { const [from, len] = d.b[k], out = new Uint8Array(n * step); MeshoptDecoder[how](out, n, step, file.subarray(from, from + len)); return out; };
      for (let k = 0; k < 4; k++) {
        const data = read(k, d.n, k ? 4 : 8, 'decodeVertexBuffer'), b = gl.createBuffer()!; at.push(b);
        gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, k === 0 ? gl.UNSIGNED_SHORT : k === 1 ? gl.BYTE : gl.UNSIGNED_BYTE, true, 0, 0);
        if (!k) { const p = new Uint16Array(data.buffer), n = some.length / 3; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) some[i * 3 + a] = lo[a] + p[Math.floor(i * d.n / n) * 4 + a] / 65535 * size; }
      }
      if (d.b[6]) { const b = gl.createBuffer()!; at.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, read(6, d.n, 4, 'decodeVertexBuffer'), gl.STATIC_DRAW); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.UNSIGNED_SHORT, true, 0, 0); } // where the point lies on the picture of the skin
      const index = new Uint32Array(read(4, d.i, 4, 'decodeIndexBuffer').buffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null);
      const key = `${name}/${d.atom}`; const web = d.net ? new Uint32Array(read(5, d.net, 4, 'decodeIndexSequence').buffer) : undefined;
      made.set(key, [...made.get(key) ?? [], { ...d, lo, size, fill: vao, count: d.i, index, web, at, lines: 0, some }]);
      if (performance.now() % 50 > 30) await new Promise(r => setTimeout(r)); // leaves the page time to scroll
    }
    for (const [k, v] of made) this.parts.set(k, v);
    this.got += file.length; this.arrived();
  }
  of(l: Layer) { return l.mesh.flatMap(m => m.endsWith('/*') ? [...this.parts].filter(([k]) => k.startsWith(m.slice(0, -1))).flatMap(([, p]) => p) : this.parts.get(m) ?? []); }

  /** Every edge once, or the four-sided net the body was sculpted with. Made the first time the triangles are asked for. */
  private edges(p: Part) {
    const gl = this.gl, seen = new Set<number>(), out: number[] = [], t = p.index;
    if (!p.web) for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { const a = t[i + k], b = t[i + (k + 1) % 3], key = a < b ? a * p.n + b : b * p.n + a; if (!seen.has(key)) { seen.add(key); out.push(a, b); } }
    p.wire = gl.createVertexArray()!; gl.bindVertexArray(p.wire);
    p.at.slice(0, 4).forEach((b, k) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, k === 0 ? gl.UNSIGNED_SHORT : k === 1 ? gl.BYTE : gl.UNSIGNED_BYTE, true, 0, 0); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.web ?? new Uint32Array(out), gl.STATIC_DRAW); gl.bindVertexArray(null); p.lines = p.web?.length ?? out.length;
  }

  // ---------- where things are ----------
  /** The middle of a layer on the stage, seen with these axes: at its own place in the character, or where it goes when she is apart. */
  place(tab: string, key: string, put: number, [r, u, d]: [Vec, Vec, Vec]): Vec {
    const t = this.tabs[tab], l = t.layers[key], off = l.mid.map((m, i) => m - t.axis[i]), n = Object.keys(t.layers).length;
    return [dot(off, r) * (1 - put) + l.to[0] * put, dot(off, u) * (1 - put) + l.to[1] * put, dot(off, d) * (1 - put) + (l.z - n / 2) * 60 * put];
  }
  /** Half the width and height that a layer, or the whole character, needs on the stage from every side. */
  room(tab: string, key = ''): [number, number] {
    const t = this.tabs[tab]; let w = 0, h = 0;
    for (const k of key ? [key] : Object.keys(t.layers)) {
      const l = t.layers[k], c = key ? l.mid : t.axis;
      for (const p of this.of(l)) for (let i = 0; i < p.some.length; i += 3) { if (t.near && p.part === SKIN) continue; w = Math.max(w, Math.hypot(p.some[i] - c[0], p.some[i + 1] - c[1])); h = Math.max(h, Math.abs(p.some[i + 2] - c[2])); }
      if (t.near && k === 'skin') { w = Math.max(w, t.near[3]); h = Math.max(h, t.near[3]); }
    }
    return [w, h];
  }
  /** How far a layer reaches above its middle. */
  top(tab: string, key: string, u: Vec) {
    const t = this.tabs[tab], l = t.layers[key]; let y = -1e9;
    for (const p of this.of(l)) for (let i = 0; i < p.some.length; i += 3) { if (t.near && p.part === SKIN && Math.hypot(p.some[i] - t.near[0], p.some[i + 1] - t.near[1], p.some[i + 2] - t.near[2]) > t.near[3]) continue; y = Math.max(y, (p.some[i] - l.mid[0]) * u[0] + (p.some[i + 1] - l.mid[1]) * u[1] + (p.some[i + 2] - l.mid[2]) * u[2]); }
    return y;
  }

  // ---------- drawing ----------
  private put(v: View, keys: string[], alpha: number, how: 'look' | 'depth' | 'ids', w: number, h: number) {
    const { gl, u, model } = this, t = this.tabs[v.tab], ax = axes(v.yaw, v.pitch), wire = v.how === 'wire';
    gl.uniform3fv(u.uR, ax[0]); gl.uniform3fv(u.uU, ax[1]); gl.uniform3fv(u.uD, ax[2]); gl.uniform4f(u.uView, 2 * v.scale / this.canvas.width, 2 * v.scale / this.canvas.height, v.x, v.y);
    gl.uniform4f(u.uHead, model.head.z, model.head.y, model.head.ring, 0); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uWorn, v.worn); gl.uniform3fv(u.uMud, model.clay);
    const sun = [-.35, .56, .75]; gl.uniform3f(u.uSun, ...[0, 1, 2].map(i => sun[0] * ax[0][i] + sun[1] * ax[1][i] + sun[2] * ax[2][i]) as Vec); gl.viewport(0, 0, w, h);
    for (const key of keys) {
      const l = t.layers[key], at = this.place(v.tab, key, v.put[key], ax); gl.uniform3fv(u.uAt, at); gl.uniform3fv(u.uMid, l.mid);
      for (const p of this.of(l)) {
        const ink = p.part.startsWith('Ink_'), skin = p.part === SKIN, m = model.mats[p.mat], body = skin || NAILS.includes(p.part), clay = v.how === 'clay' ? 1 : body ? v.bare : 0, cut = t.near && body; if (ink && v.how !== 'skin') continue;
        if (p.part === 'Toenails' && v.worn > 0) continue; // in the boots: a thin closed plate can't sink in along its normals, its underside would come out on top
        const set = () => { gl.uniform3fv(u.uAt, at); gl.uniform3fv(u.uMid, l.mid); gl.uniform3fv(u.uLo, p.lo); gl.uniform1f(u.uSize, p.size); gl.uniform1f(u.uTuck, 4 * v.worn); gl.uniform4f(u.uNear, ...(cut ? t.near! : [0, 0, 0, 0]) as [number, number, number, number]); gl.uniform1f(u.uWide, 0); };
        const go = (mode: number, vao = p.fill, type: number = gl.TRIANGLES, n = p.count) => { gl.uniform1i(u.uMode, mode); gl.bindVertexArray(vao); gl.drawElements(type, n, gl.UNSIGNED_INT, 0); };
        const lines = () => {
          if (!p.wire) this.edges(p);
          gl.uniform3f(u.uFlat, .157, .141, .188); gl.uniform1f(u.uAlpha, alpha * Math.min(.85, Math.max(.07, p.edge * v.scale / (14 * Math.min(2, devicePixelRatio || 1))))); // small triangles get thin lines
          gl.depthMask(false); go(1, p.wire, gl.LINES, p.lines); gl.depthMask(true); gl.uniform1f(u.uAlpha, alpha);
        };
        set();
        if (how === 'ids') { gl.uniform3f(u.uFlat, (keys.indexOf(key) + 1) / 255, 0, 0); go(1); continue; }
        if (p.wide && !wire && clay < 1 && !(cut && v.tab === 'eye')) { gl.uniform1f(u.uWide, Math.max(p.wide, .8 / v.scale) * (1 - clay)); gl.uniform3f(u.uFlat, ...p.line.map(x => x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055) as Vec); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); go(1); gl.disable(gl.CULL_FACE); gl.uniform1f(u.uWide, 0); }
        gl.uniform1i(u.uKind, m.kind); gl.uniform3fv(u.uShade, m.shade); gl.uniform3fv(u.uDeep, m.deep); gl.uniform3fv(u.uEdge, m.edge); gl.uniform4f(u.uTone, m.at, m.soft, m.gloss, 0); gl.uniform3fv(u.uShine, m.shine); gl.uniform1f(u.uShineK, m.shine_k); gl.uniform1f(u.uBack, cut ? 1 : 0); gl.uniform1f(u.uPaint, skin ? 1 : 0); if (skin) gl.bindTexture(gl.TEXTURE_2D, this.pics.get(v.skin) ?? this.pics.get('own')!); gl.uniform1f(u.uHue, skin ? -1 : hash(p.part)); gl.uniform1f(u.uClay, clay);
        if (wire) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); }
        go(wire ? 2 : 0); gl.disable(gl.POLYGON_OFFSET_FILL);
        if (wire && how === 'look') lines();
      }
    }
  }

  draw(v: View) {
    const gl = this.gl, { width: w, height: h } = this.canvas, keys = Object.keys(this.tabs[v.tab].layers);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!v.on || v.fade <= 0) return this.put(v, keys, 1, 'look', w, h);
    const rest = keys.filter(k => k !== v.on);
    gl.colorMask(false, false, false, false); this.put(v, rest, 1, 'depth', w, h); gl.colorMask(true, true, true, true); // so that only the front of what steps back shows
    this.put(v, rest, 1 - .84 * v.fade, 'look', w, h);
    gl.clear(gl.DEPTH_BUFFER_BIT); this.put(v, [v.on], 1, 'look', w, h);
  }
  /** The layer at a point of the canvas, or the nearest one within `reach`. */
  hit(v: View, x: number, y: number, reach: number) {
    const gl = this.gl, keys = Object.keys(this.tabs[v.tab].layers), k = 3, w = Math.ceil(this.canvas.width / k), h = Math.ceil(this.canvas.height / k), key = JSON.stringify(v);
    if (!this.ids || this.ids.w !== w || this.ids.h !== h) {
      const frame = gl.createFramebuffer()!, color = gl.createRenderbuffer(), depth = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      this.ids = { frame, w, h, px: new Uint8Array(w * h * 4), key: '', names: keys };
    }
    const ids = this.ids;
    if (ids.key !== key) { gl.bindFramebuffer(gl.FRAMEBUFFER, ids.frame); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.put(v, keys, 1, 'ids', w, h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, ids.px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); ids.key = key; }
    const cx = Math.round(x / k), cy = h - 1 - Math.round(y / k), r = Math.round(reach / k); let best = 0, far = 1e9;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j, a = cx + i, b = cy + j; if (d > r * r || d >= far || a < 0 || b < 0 || a >= w || b >= h) continue; const n = ids.px[(b * w + a) * 4]; if (n) { best = n; far = d; } }
    return best ? keys[best - 1] : '';
  }
}
