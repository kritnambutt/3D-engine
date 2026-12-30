// Side elevation. Stations in a 1056 x 594 reference grid, ground at
// 543 and 384 units per metre, aligned at the midpoint between axles. Third coordinate = distance from centre in mm.
import { loft } from './shape.js';
const P=(s,u,v,d=0)=>[s*d/1000,(543-v)/384,(u-537)/384];
const sides=[-1,1];
function shell(c,name,k,rows) {
  loft(c.part(name),k,rows.map(([u,a,b,w,e,x=0])=>[(u-537)/384,(543-(a+b)/2)/384,w/1000,(b-a)/768,(b-a)/768,e,x/1000]),c.S);
}
function bolt(c,b,s,u,v,d,r=7) {
  if(c.low)return;
  const p=z=>P(s,u,v,d+z);
  b.tube('rimD',p(-9),p(2),r*.0016,undefined,12);
  b.tube('silver',p(2),p(5),r*.001,undefined,8);
  b.tube('gap',p(5),p(6),r*.00055,undefined,6);
}

// Convex sections share a continuous depth function with their graphics.
// Subdivide the long spans to keep the vinyl tight to curved panels.
function panel(c,b,s,depth) {
  return (k,points,lift=0,returnMm=0)=>{
    const area=points.reduce((a,[x,y],i)=>{
      const [u,v]=points[(i+1)%points.length]; return a+x*v-y*u;
    },0);
    const pts=area*s<0?[...points].reverse():points;
    const pos=([u,v],off=0)=>P(s,u,v,(typeof depth==='number'?depth:depth(u,v))+lift+off);
    const mid=([a,b],[x,y])=>[(a+x)/2,(b+y)/2];
    const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
    function tri(a,d,e) {
      if(!c.low && typeof depth!=='number' && Math.max(dist(a,d),dist(d,e),dist(e,a))>22) {
        const h=mid(a,d),j=mid(d,e),l=mid(e,a);
        tri(a,h,l);tri(h,d,j);tri(l,j,e);tri(h,j,l);return;
      }
      const g=b.of(k);
      for(const pt of [a,d,e]){
        const [u,v]=pt, f=typeof depth==='number'?()=>depth:depth;
        const y=.192*(f(u,v+1)-f(u,v-1)), z=.192*(f(u-1,v)-f(u+1,v)), len=Math.hypot(1,y,z);
        g.T.push(b.v(g,pos(pt),[s/len,y/len,z/len]));
      }
    }
    for(let i=2;i<pts.length;i++)tri(pts[0],pts[i-1],pts[i]);
    if(returnMm){
      b.face('plastic',pts.map(p=>pos(p,-returnMm)).reverse());
      const edge=(p,q)=>{
        if(!c.low && typeof depth!=='number' && dist(p,q)>22) {
          const h=mid(p,q);edge(p,h);edge(h,q);
        } else b.face(k,[pos(q),pos(p),pos(p,-returnMm),pos(q,-returnMm)]);
      };
      pts.forEach((p,i)=>edge(p,pts[(i+1)%pts.length]));
    }
  };
}

// Original line lettering in local panel coordinates. Reverse the layout on
// the opposite flank so the name reads left-to-right on both sides.
const glyph={
  A:'06 20 30 56/14 44',B:'00 06 46 55 54 43 03/00 40 51 52 43',
  C:'51 40 10 01 05 16 46 55',D:'00 06 36 54 52 30 00',E:'50 00 06 56/03 43',
  F:'50 00 06/03 43',G:'51 40 10 01 05 16 46 55 53 33',H:'00 06/50 56/03 53',
  I:'20 26/00 46/06 46',L:'00 06 56',M:'06 00 23 30 50 56',O:'10 40 51 55 46 16 05 01 10',
  P:'06 00 40 51 52 43 03',S:'51 40 10 01 02 13 43 54 55 46 16 05',
  T:'00 50/30 36',U:'00 05 16 46 55 50',V:'00 26 36 50',W:'00 16 33 46 50',
  Y:'00 23 50/23 26','2':'01 10 40 51 52 05 06 56','4':'40 04 54/40 46',
  Z:'00 50 06 56',X:'00 56/06 50','-':'03 53','1':'02 20 26/06 46',
  '0':'10 40 51 55 46 16 05 01 10',R:'06 00 40 51 52 43 03/23 56',
  N:'06 00 56 50',i:'20 21/22 26',n:'06 02/03 12 42 53 56',j:'30 31/32 37 28 08',
  a:'02 42 53 56/54 14 05 16 46 55',K:'00 06/50 04/23 56',
  w:'02 16 33 46 52',s:'52 12 03 14 44 55 46 06',k:'00 06/52 04/24 56',
};
function label(draw,s,text,u,v,w,h,slope,offset,colour='intake') {
  const point=(x,y)=>{
    const t=(x+(6-y)*.31)/(text.length*7+.6), z=s<0?t:1-t;
    return [u+w*z-y*h*.05,v+w*slope*z+y*h/6];
  };
  for(let i=0;i<text.length;i++)for(const line of glyph[text[i]].split('/')){
    const coords=line.split(' ').map(([x,y])=>[i*7+Number(x),Number(y)]);
    for(let j=1;j<coords.length;j++){
      const [x,y]=coords[j-1],[a,b]=coords[j],scale=.66/Math.hypot(a-x,b-y),dx=(b-y)*scale,dy=(x-a)*scale;
      draw(colour,[point(x+dx+dy*.6,y+dy-dx*.6),point(a+dx-dy*.6,b+dy+dx*.6),
        point(a-dx-dy*.6,b-dy+dx*.6),point(x-dx+dy*.6,y-dy-dx*.6)],offset);
    }
  }
}

export {P, shell, panel, bolt, label};
