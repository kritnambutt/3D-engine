import { sub, cross, unit } from '../bag.js';
const { min, max, abs, sin, cos, PI, sign } = Math, TAU = PI * 2, X = { d: [1, 0, 0] }, mix = (a, b, t) => a + (b - a) * t, D = PI / 180;
// ผิวโค้งต่อเนื่องจากหน้าตัดหลายชิ้น: หน้าตัด [z, y, ครึ่งกว้าง, สูงขึ้น, สูงลง, ความเหลี่ยม 2 = รี] ไล่ตามแกน z
export function loft(bag, k, S, { n = 20, m = 5, cut } = {}) { const g = bag.of(k), R = [], cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), L = S.length; for (let i = 0; i < L - 1; i++) for (let j = 0; j < m + (i === L - 2 ? 1 : 0); j++) { const t = j / m, a = S[max(0, i - 1)], b = S[i], c = S[i + 1], d = S[min(L - 1, i + 2)]; R.push([0, 1, 2, 3, 4, 5, 6].map(q => q === 5 ? mix(b[5] ?? 2.4, c[5] ?? 2.4, t) : q === 6 ? cr(a[6] || 0, b[6] || 0, c[6] || 0, d[6] || 0, t) : q > 1 ? max(.002, cr(a[q], b[q], c[q], d[q], t)) : cr(a[q], b[q], c[q], d[q], t))); }
  const [t0, t1] = cut || [0, TAU], shut = !cut, P = R.map(([z, y, w, u, l, e, x]) => Array.from({ length: n + 1 }, (_, j) => { const t = t0 + (t1 - t0) * j / n, c = cos(t), s = sin(t), p = v => sign(v) * abs(v) ** (2 / e); return [x + p(c) * w, y + p(s) * (s > 0 ? u : l), z]; })), id = [], M = P.length;
  for (let i = 0; i < M; i++) { id.push([]); for (let j = 0; j <= n; j++) { const J = v => shut ? (v + n) % n : max(0, min(n, v)), a = P[max(0, i - 1)][j], b = P[min(M - 1, i + 1)][j], c = P[i][J(j - 1)], d = P[i][J(j + 1)]; let N = cross(sub(d, c), sub(b, a)); if (Math.hypot(...N) < 1e-9) N = [0, 0, i ? 1 : -1]; id[i].push(bag.v(g, P[i][j], unit(N))); } }
  const up = R[0][0] > R[M - 1][0]; if (up) for (const row of id) for (const v of row) for (let q = 0; q < 3; q++) g.N[v * 3 + q] *= -1; for (let i = 0; i < M - 1; i++) for (let j = 0; j < n; j++) { const a = id[i][j], b = id[i][j + 1], c = id[i + 1][j + 1], d = id[i + 1][j]; up ? g.T.push(a, c, b, a, d, c) : g.T.push(a, b, c, a, c, d); }
  // ปิดหัวท้าย
  if (shut) for (const [i, f] of [[0, up ? 1 : -1], [M - 1, up ? -1 : 1]]) if (R[i][2] > .008) { const N = [0, 0, f], c = bag.v(g, [R[i][6], R[i][1], R[i][0]], N), v = P[i].map(q => bag.v(g, q, N)); for (let j = 0; j < n; j++) f > 0 ? g.T.push(c, v[j], v[j + 1]) : g.T.push(c, v[j + 1], v[j]); } return bag; }
// บังโคลน: โค้งครอบล้อ มุม 0 = หลัง 90 = บน 180 = หน้า
export const fender = (b, k, R, w, a0, a1, n) => { b.lathe(k, [[R, -w / 2], [R + w * .16, -w * .36], [R + w * .24, 0], [R + w * .16, w * .36], [R, w / 2]], n, [0, 0, 0], X, { from: a0 * D, arc: (a1 - a0) * D, crease: .2 }); b.lathe('plastic', [[R, w / 2], [R + w * .13, w * .34], [R + w * .2, 0], [R + w * .13, -w * .34], [R, -w / 2]], n, [0, 0, 0], X, { from: a0 * D, arc: (a1 - a0) * D, crease: .2 }); };

// A patch sampled in local panel coordinates. Stripes, ducts and lamp inserts follow
// the same surface as their parent panel rather than floating on a flat billboard.
export function patch(b,k,p,dir,n,m) {
  const g=b.of(k), rows=[];
  for(let j=0;j<=m;j++){
    const row=[];
    for(let i=0;i<=n;i++){
      const u=i/n, v=j/m, a=sub(p(u+.001,v),p(u-.001,v)), h=sub(p(u,v+.001),p(u,v-.001));
      const normal=unit(cross(a,h)), flip=normal[0]*dir[0]+normal[1]*dir[1]+normal[2]*dir[2]<0;
      const d=b.v(g,p(u,v),flip?normal.map(x=>-x):normal);
      row.push(d);
      if(i&&j){
        const a=rows[j-1][i-1], e=rows[j-1][i], c=row[i-1];
        if(flip)g.T.push(a,c,e,c,d,e);
        else g.T.push(a,e,c,c,e,d);
      }
    }
    rows.push(row);
  }
}
