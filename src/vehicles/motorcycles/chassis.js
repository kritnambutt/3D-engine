import { fender, loft } from './shape.js';
const { PI, sin, cos } = Math, tau = 2 * PI, sides = [-1, 1], X = { d: [1, 0, 0] };

function wheel(c, front) {
  const { m, part, low, mx, sport, axle } = c, { width: w, radius: r, rim } = front ? m.front : m.rear;
  const key = front ? 'Front' : 'Rear', origin = axle(front), R = rim * .0127, h = w * .39;
  const detailed = m.id === 'zx10r' || !!c.profile, n = low ? 20 : detailed ? 80 : 52, wire = m.style.spokes >= 30, metal = wire ? 'rimM' : m.id === 'r1' ? 'paint' : 'rimD';
  const tire = part('Tyre' + key), b = part('Rim' + key), d = part('Disc' + key);
  const tread = r - (mx ? .012 : 0), profile = [[R, -h]];
  for (let j = 0, count = low ? 6 : 16; j <= count; j++) {
    const a = PI * (j / count - .5);
    profile.push([tread - (detailed ? (r-R)*.76 : w * .35) * (1 - cos(a)), w * .5 * sin(a)]);
  }
  profile.push([R, h], [R, -h]);
  tire.lathe('rubber', profile, n, origin, X, { crease: .6 });
  const around = (a, x, radius) => [x, origin[1] + radius * cos(a), origin[2] + radius * sin(a)];
  if(detailed && m.id!=='h2r' && !low) {
    // Recess-coloured, swept sipes follow the crown rather than a cylindrical tread.
    for(const s of sides) {
      for(let j=0;j<29;j++){
        const a=(j+(s+1)*.25)*tau/29, pts=[];
        for(let i=0;i<=8;i++){
          const t=i/8, b=.16+1.16*t;
          pts.push(around(a+.16*t-.06*t*t,s*w*.5*sin(b),r-(r-R)*.76*(1-cos(b))-.001));
        }
        tire.pipe('intake',pts,.0024,4);
      }
      const wall=w*.5-h;
      const lip=dr=>[R+dr,s*(h+wall*dr/((r-R)*.24)+.0007)];
      tire.lathe('intake',[lip(.009+s*.001),lip(.009-s*.001)],n,origin,X);
    }
  }
  if (mx) for (let i = 0; i < (low ? 20 : 44); i++) {
    const a = tau * i / (low ? 20 : 44);
    for (const row of low ? [0] : [-1, 0, 1]) {
      const t = a + Math.abs(row) * .055;
      tire.at(around(t, row * w * .31, r - (row ? .015 : .008)),
        q => q.box('rubber', [0, 0, 0], [w * (low ? .76 : .29), .016, .025], 0),
        [1,0,0], [0,cos(t),sin(t)], [0,-sin(t),cos(t)]);
    }
  }
  b.lathe(metal, [[R+.008,-h],[R+.008,h],[R-.006,h],[R-.015,h*.74],[R-.015,-h*.74],[R-.006,-h],[R+.008,-h]], n, origin, X);
  b.tube('rimD', around(0,-h-.016,0), around(0,h+.016,0), .045, .045, low ? 8 : 24);
  if(m.id==='h2r'&&!front) {
    b.tube('iron',around(0,-h,0),around(0,-h-.024,0),.038,.032,n);
    b.tube('rimD',around(0,-h-.024,0),around(0,-h-.031,0),.022,undefined,6);
    if(!low)for(let i=0;i<5;i++)b.tube('silver',around(tau*i/5,-h-.024,.027),around(tau*i/5,-h-.029,.027),.004,undefined,6);
  }
  const count = wire && low ? 12 : m.style.spokes;
  for (let i = 0; i < count; i++) {
    const a = tau * i / count, side = i%2 ? 1 : -1;
    if (wire) b.tube('silver', around(a, side*h, .035), around(a+side*.28, 0, R-.01), low?.004:.0021, undefined, low?3:5, false);
    else for (const s of low || m.id === 'gt650' ? [0] : sides) {
      if(m.id==='h2r' && !front && !low){
        b.pipe('rimD',[around(a,0,.027),around(a+s*.35,-.022,.075),around(a+s*.61,-.05,R-.01)],.012,7,false,.025);
        b.pipe('silver',[around(a,-.026,.027),around(a+s*.35,-.049,.075),around(a+s*.61,-.076,R-.01)],.003,5);
        continue;
      }
      const lean = m.id === 'h2r' ? .29 : .095;
      b.pipe(metal, [around(a,0,.029), around(a+lean*.55+s*.025,0,R*.5), around(a+lean+s*.135,0,R-.008)], s ? .012 : .019, low?4:7, false, h*.56);
    }
  }
  const disc = m.style.discs[front?0:1] / 2000;
  for (const s of front ? (mx || ['scout','gt650'].includes(m.id) ? [1] : sides) : m.id==='h2r'?[1]:[-1]) {
    const x = s*(h+.016), centre = around(0,x,0);
    d.lathe(detailed?'frost':'disc', [[disc-.038,-.003],[disc,-.003],[disc,.003],[disc-.038,.003],[disc-.038,-.003]], n, centre, X);
    if(detailed && front && !low) {
      for(let i=0;i<10;i++){
        const a=i*tau/10;
        for(const dir of sides) d.pipe('rimD',[around(a,x,.032),around(a+dir*.24,x,.081),around(a+dir*.314,x,disc-.036)],.006,6);
        d.tube('rimM',around(a+.314,x,disc-.041),around(a+.314,x+s*.006,disc-.041),.011,undefined,10);
        d.tube('gap',around(a+.314,x,disc-.041),around(a+.314,x+s*.007,disc-.041),.006,undefined,8);
      }
    } else for(let j=0;j<6;j++) {
      const a = j*tau/6;
      d.tube('rimD',around(a,x,.036),around(a+.25,x,disc-.033),.012,.016,low?4:7,false);
      if(!low) d.tube('silver',around(a+.25,x,disc-.038),around(a+.25,x+s*.007,disc-.038),.006,undefined,8);
    }
    if(!low) for(let j=0,count=detailed?90:48;j<count;j++){
      const a = j*tau/count, v=disc-.008-(j%3)*.009;
      d.tube('intake',around(a,x-.0036,v),around(a,x+.0036,v),.0036,undefined,6);
    }
    const a = front ? detailed ? -1.34 : -.92 : .68;
    if(detailed && !low && front) {
      const cal=part('CaliperFront');
      cal.pipe('rimD',[around(-1.25,x+s*.025,.153),around(-1.2,s*.105,.086),around(-1.16,s*.105,.02)],.015,7);
      for(let i=-1;i<=1;i++){
        cal.tube('iron',around(a+i*.22,x,disc-.006),around(a+i*.22,x+s*.032,disc-.006),.023,undefined,10);
        cal.tube('silver',around(a+i*.22,x+s*.032,disc-.006),around(a+i*.22,x+s*.037,disc-.006),.009,undefined,6);
      }
    }
    part('Caliper'+key).at(around(a,x,disc-.012),q=>q.box(m.id==='m1000rr'?'paint2':detailed?'silver':sport?'copper':'rimD',[0,0,0],[.052,.058,.112],.014),
      [1,0,0],[0,cos(a),sin(a)],[0,-sin(a),cos(a)]);
  }
  if (!low && sport) for(const s of sides) {
    const lip=s*(h+.001);
    if(m.id==='m1000rr'){
      for(let j=0;j<3;j++)for(let i=0;i<2;i++)b.lathe(i?'raceRed':'raceBlue',[[R-.004+s*.004,lip],[R-.004-s*.004,lip]],10,origin,X,{from:j*tau/3+i*.47,arc:.45});
      continue;
    }
    b.lathe(m.id==='h2r'?'paint2':m.id==='panigale'?'rimD':m.id==='hayabusa'?'paint2':'paint',detailed?[[R-.003+s*.003,lip],[R-.003-s*.003,lip]]:[[R-.003,s*h],[R+.002,s*h]],n,origin,X);
  }
}

export function chassis(c) {
  const { m, low, mx, sport, part, axle, head, pivot, classic, n, S } = c;
  const { id, seat:y, rf, rr, WB } = m, z=WB/2, [,,hz]=head, fy=head[1];
  wheel(c,true); wheel(c,false);
  const f=part('Frame'), fork=part('Fork'), arm=part('Swingarm'), shock=part('Suspension'), bars=part('Handlebar'), drive=part('FinalDrive');
  const zx=id==='zx10r', custom=zx||!!c.profile, trellis=id==='f3', dark=classic?'rimD':'trim', alloy=mx?'alu':dark;
  const leg=m.wf/2+.046, twin=['scout','gt650','scrambler','glide'].includes(id);
  for(const s of sides) {
    const px=s*(m.wr/2+.037), legAt=t=>[s*leg,rf+(fy-rf)*t,z+(hz-z)*t];
    fork.tube('damper',legAt(-.025),legAt(1.04),.022,.022,n);
    if(custom && id!=='r1') {
      fork.tube('rimD',legAt(.32),legAt(1.04),.031,.028,n);
      fork.tube('rimD',legAt(-.025),legAt(.104),.032,.029,n);
      fork.tube('silver',legAt(.104),legAt(.32),.023,.023,n);
    } else fork.tube(sport||mx||id==='scrambler'?'spring':id==='glide'?'chrome':'rimD',legAt(classic?0:.43), legAt(classic?.58:1.04),.032,.028,n);
    for(const t of [0,.76,1]) fork.tube('rimD',legAt(t-.026),legAt(t+.022),.033,undefined,n);
    if (id!=='panigale' && (s===1 || !['f3','h2r'].includes(id))) {
      arm.pipe(alloy,[[px,rr,-z],[px,rr+.109,-z+.32],[s*.111,pivot[1],pivot[2]]],.033,low?5:9,false,.052);
      arm.tube(alloy,[px,rr,-z],[s*.103,pivot[1]-.04,pivot[2]],.023,.034,n);
    }
    const top=[s*.066,fy-.036,hz], hip=[s*.115,pivot[1],pivot[2]], end=[s*.087,y+(sport?.107:mx?.01:-.09),sport?-.644:-.535];
    const beam=trellis?'paint2':alloy;
    if(!custom)f.pipe(beam,[top,[s*.156,fy-.143,.092],hip],trellis?.017:classic?.023:.042,n,false,trellis?.017:classic?.023:.061);
    if(!custom)f.pipe(alloy,[hip,end,[s*.113,y-.096,-.08]],.018,n);
    if(trellis) f.pipe(beam,[hip,[s*.156,y-.035,-.054],[s*.157,.55,.082],[s*.141,.78,.198],[s*.138,.645,.255],top],.014,n);
    if(classic||mx) f.pipe(alloy,[top,[s*.124,.44,.32],[s*.133,mx?.326:.175,.235],[s*.13,mx?.317:.167,-.158],hip],mx?.029:.019,n);
    if(twin||s===1) {
      const a=twin?[px,rr+.02,-z+.064]:[0,pivot[1],pivot[2]-.16], b=twin?[px,y-.068,-.464]:[0,y-.084,-.132];
      shock.tube('damper',a,b,.02,undefined,n);
      if(!low) shock.spring(sport?'spring':'rimM',a,b,.034,.006,10);
    }
    if(custom) continue;
    const peg=[s*.205,sport?.381:mx?.35:.266,sport?-.258:mx?-.11:['scout','glide'].includes(id)?.24:-.158];
    if(!low){
      const rest=[s*.155,peg[1]+.046,peg[2]];
      f.tube('rimD',hip,rest,.018,undefined,n);
      f.pipe('silver',[peg,[s*.212,peg[1]-.019,peg[2]+.095],[s*.236,peg[1]-.017,peg[2]+.128]],.007,6);
      if(classic)f.pipe('rimD',[[s*.087,fy-.084,hz],[s*.131,.595,.322],[s*.131,.316,.278],[s*.131,.201,.197],[s*.131,.179,-.147],hip],.016,7);
    }
    f.tube('iron',hip,peg,.022,.015,n);
    f.tube('rubber',peg,[peg[0]+s*.081,peg[1],peg[2]],.016,undefined,n);
  }
  fork.tube('rimM',[-leg-.01,rf,z],[leg+.01,rf,z],.018,undefined,n);
  for(const t of [1,.76]) fork.box('rimD',[0,rf+(fy-rf)*t,z+(hz-z)*t],[2*leg+.05,.035,.075]);
  f.tube('rimD', [0,fy-.16,hz+.069],head,.063,undefined,n);
  arm.tube(alloy,[-.16,...pivot.slice(1)],[.16,...pivot.slice(1)],.046,undefined,n);
  const x=m.wr/2+.022, belt=m.drive==='belt', radius=belt?.128:.109;
  drive.tube('rimM',[x-.01,rr,-z],[x+.01,rr,-z],radius,undefined,low?12:32);
  drive.pipe(belt?'rubber':'iron',[[x,rr+radius,-z],[x,pivot[1]+.035,pivot[2]+.08],[x,pivot[1]-.048,pivot[2]+.08],[x,rr-radius,-z],[x,rr,-z-radius]],.009,5,true,belt?.019:.008);
  if(!low) {
    for(const s of sides) {
      if(id!=='h2r'||s>0) arm.tube('rimM',[s*(m.wr*.5+.044),rr,-z],[s*(m.wr*.5+.081),rr,-z],.023,undefined,6);
      fork.tube('silver',[s*leg,rf,z],[s*(leg+.042),rf,z],.015,undefined,6);
      if(!mx)fork.pipe('rimD',[[s*.051,fy,hz],[s*.106,fy-.113,hz+.021],[s*.134,rf+.246,z-.135],[s*.107,rf+.071,z-.138]],.005,6);
    }
  }
  const w=sport?.343:mx?.405:id==='glide'?.456:.398, rise=sport?-.028:id==='glide'?.19:id==='scout'?.1:id==='gt650'?.008:.122;
  for(const s of sides) {
    const hand=[s*w,fy+rise,hz-(sport?.046:mx?.028:.142)], p=[s*(w-.123),hand[1]+.014,hand[2]+.039];
    bars.pipe('rimD',[[0,fy,hz],[s*.095,fy+rise,hz],p,hand],.014,n);
    bars.tube('rubber',p,hand,.023,undefined,n);
    if(!low) {
      bars.box('trim',p,[.05,.055,.052]);
      bars.pipe('silver',[p,[p[0],p[1],p[2]+.062],[hand[0],hand[1],hand[2]+.074]],.006,6);
      bars.pipe('rubber',[p,[s*.145,fy+.069,hz+.06],[s*.056,fy-.123,hz]],.005,6);
    }
    if(custom||mx) continue;
    const mirrors=part('Mirrors'), start=sport?[s*.157,.934,.598]:p, tip=sport?[s*.336,1.061,.49]:[s*(w-.023),hand[1]+.144,hand[2]+.047];
    mirrors.tube('rimD',start,tip,.011,.008,n);
    mirrors.ball('gloss',tip,[.071,.041,.04],n,low?4:9);
    mirrors.ball('mirror',[tip[0],tip[1],tip[2]-.019],[.065,.035,.024],n,low?4:8);
  }
  if(mx)return;
  const dash=part('Instruments');
  dash.box('rimD',[0,fy+.047,hz+.072],[.19,.105,.052],.02);
  dash.box('screen',[0,fy+.047,hz+.044],[.161,.071,.008],.004);
  {
    if(custom)return;
    const b=part('FrontFender');
    b.at(axle(true),q=>fender(q,id==='h2r'?'carbon':'paint',rf+.015,m.wf*1.18,classic?24:37,classic?151:143,low?8:26));
    for(const s of sides) {
      const y=rf+(rf+.019)*.91;
      b.tube('paint',[s*leg,rf+.081,z-.04],[s*(m.wf*.48),y,z-(rf+.019)*.42],.025,.036,n);
      if(!low)b.pipe('rimD',[[s*leg,rf+.092,z-.041],[s*leg,rf+.201,z-.093],[s*(m.wf*.45),y,z-.146]],.009,6);
    }
  }
}
