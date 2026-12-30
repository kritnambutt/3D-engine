// See panel.js for the reference grid. The side stations use the measured
// axle midpoint. Widths and surface returns are estimates in millimetres.
import { P, shell, panel, bolt, label } from './panel.js';
import { fender, patch } from './shape.js';
const sides=[-1,1];
const points=a=>Array.from({length:a.length/2},(_,i)=>a.slice(2*i,2*i+2));

// Profile rows [material, lift, u0, v0, ...] follow the curvature of the
// substrate. Zero lift gives a structural shell, positive lift gives artwork.
function layers(c,s,body,graphics,depth,rows,thickness) {
  const skin=panel(c,c.part(body),s,depth);
  const ink=panel(c,c.part(graphics),s,depth);
  let layer=0;
  for(const [k,h,...a] of rows) {
    const pts=points(a);
    if(!h)skin(k,pts,-1.8*layer++,thickness);
    else ink(k,pts,h);
  }
  return ink;
}
function saddle(c) {
  const {m,part,profile:p,low}=c, {tank,seat,tail,plate}=p;
  const bmw=m.id==='m1000rr', v4=m.id==='panigale', r1=m.id==='r1', h2=!plate;
  const [u,v]=tail[0], [x,y]=tank[3];
  shell(c,'Tank',bmw?'raceWhite':'paint',tank);
  const top=part('Tank');
  top.tube('rimD',P(1,x,y+6),P(1,x,y-1),.052,undefined,c.n*2);
  top.tube('alu',P(1,x,y-1),P(1,x,y-2),.039,undefined,c.n*2);
  shell(c,'Tail',r1||bmw?'rimD':'paint',tail);
  shell(c,'Seat','leather',seat);
  if(!h2) shell(c,'Seat','leather',[[u+12,v,v+4,34],[u+65,v+1,v+16,96],[u+98,v+9,v+26,99],[u+116,v+34,v+41,77]]);
  if(plate){
    const [a,b]=plate,bracket=part('PlateHolder');
    bracket.pipe('plastic',[P(1,u+89,v+46),P(1,u+56,b-84),P(1,a+37,b-78),P(1,a+13,b-25)],.019,7,false,.025);
    bracket.box('rimD',P(1,a+40,b-80),[.208,.023,.142],.007);
    bracket.box('trim',P(1,a+16,b-29),[.213,.155,.014],.005,q=>[q[0],q[1],q[2]+.54*(q[1]-(572-b)/384)]);
    for(const s of sides)part('Lights').ball('amber',P(s,a+38,b-80,115),[.034,.013,.019],10,6);
  }
  shell(c,'Lights','tail',[[u,v+3,v+7,49],[u+28,v+14,v+25,72],[u+56,v+29,v+35,51]]);
  for(const s of sides) {
    const flank=(a,b)=>188-.004*(a-x)**2-.008*(b-y-55)**2;
    const t=panel(c,top,s,flank);
    const colour=bmw?'paint':h2?'rimD':'paint';
    t(colour,[[tank[0][0],seat[3][1]+16],[x-60,y+39],[x+15,y+16],[x+70,y+22],[tank[6][0]-8,tank[6][1]+6],[x+46,249],[x-51,264]],0,46);
    const tankInk=layers(c,s,'Tank','TankGraphics',flank,p.tankArt,31);
    const wing=(a,b)=>146-.009*(a-312)**2-.003*(b-200)**2;
    panel(c,part('Tail'),s,wing)(r1?'rimD':'paint',[[u+4,v+3],[u+68,v+13],[350,218],[381,251],[305,222]],0,40);
    if(h2)panel(c,part('Tail'),s,wing)('paint',[[248,173],[299,184],[356,233],[382,267],[338,264],[282,223]],1,46);
    const tailInk=layers(c,s,'Tail','TailGraphics',wing,p.tailArt,26);
    if(!low){
      if(bmw)label(tankInk,s,'M',524,189,42,29,.04,7,'rimD');
      else if(v4)label(tankInk,s,'DUCATI',559,178,69,10,.12,6,'raceWhite');
      else if(h2){
        label(tankInk,s,'Kawasaki',551,172,61,9,.12,6);
        label(tailInk,s,'Ninja',275,188,40,9,.18,10,'raceWhite');
      } else {
        const a=r1?597:607,b=r1?195:209;
        top.tube('silver',P(s,a,b,flank(a,b)),P(s,a,b,flank(a,b)+3),.027,undefined,18);
        top.tube('rimD',P(s,a,b,flank(a,b)+3),P(s,a,b,flank(a,b)+4),.023,undefined,18);
        label(tankInk,s,r1?'Y':'H',a-5,b-6,11,11,0,6,'raceWhite');
        for(let j=0;j<3;j++){
          const q=a+23+j*8;
          tankInk('intake',[[q,b-12],[q+4,b-12],[q+13,b-4],[q+11,b-1]],5);
        }
      }
    }
  }
}

function runningGear(c) {
  const {m,part,profile:p,low}=c, id=m.id, h2=id==='h2r', v4=id==='panigale', bmw=id==='m1000rr', r1=id==='r1';
  const frame=part('Frame'),arm=part('Swingarm'),engine=part('Engine'),pegs=part('Rearsets'),[cx,cy,material]=p.crank;
  const rear=part('RearFender'),front=part('FrontFender'), ax=537+m.WB*192, colour=bmw?'rimD':'paint';
  rear.at(c.axle(false),q=>fender(q,'plastic',m.rr+.009,m.wr*1.05,h2?121:v4?107:98,155,low?7:20));
  shell(c,'FrontFender',colour,[[ax-91,348,359,53],[ax-51,318,339,76],[ax-7,308,324,79],[ax+39,314,326,64],[ax+72,329,333,23]]);
  const hip=v4?548:480, y=v4?276:h2?282:292;
  for(const s of sides) {
    const q=(a,b,d)=>P(s,a,b,d),bar=(bag,k,pts,r)=>bag.pipe(k,pts.map(pt=>q(...pt)),r,low?5:9);
    const frameDepth=(a,b)=>174-.00062*(a-486)**2+.102*(b-297);
    const plate=panel(c,frame,s,frameDepth);
    const beam=r1?'carbon':v4?'rimM':'trim';
    plate('rimD',[[319,211],[466,242],[hip+28,y-15],[hip,y+37],[394,286]],-29,87);
    plate('trim',[[345,229],[447,249],[hip+9,y-10],[hip-9,y+5],[379,255]],-18,34);
    bar(frame,'trim',[[338,225,130],[388,272,133],[447,283,144],[hip,y+24,150]],.011);
    bar(frame,'rimD',[[390,245,130],[390,270,133],[440,302,140],[hip,y+35,125]],.008);
    for(const [a,b] of [[397,253],[447,271],[458,285]])bolt(c,frame,s,a,b,frameDepth(a,b)-17,7);
    bar(frame,'rimD',[[307,193,97],[366,247,108],[hip,y+32,121],[466,372,115]],.02);
    if(h2){
      plate('carbon',[[449,257],[622,184],[666,193],[598,231],[467,278]],0,32);
      bar(frame,'paint2',[[439,429,159],[474,382,195],[475,283,181],[597,225,148],[685,207,92]],.014);
      bar(frame,'paint2',[[507,268,178],[588,284,169],[606,226,148]],.012);
      bar(frame,'paint2',[[586,285,167],[684,249,152],[690,215,99]],.011);
      for(const [a,b,d] of [[475,283,181],[475,336,186],[474,381,195],[588,284,168]]){
        frame.tube('paint2',q(a,b,d-18),q(a,b,d+14),.019,undefined,c.n);
        bolt(c,frame,s,a,b,d+15,11);
      }
      engine.box('trim',q(581,389,104),[.143,.202,.211],.026);
      engine.box('rimD',q(547,425,66),[.149,.101,.189],.014);
      bar(engine,'rimD',[[583,369,157],[619,393,164],[615,435,115],[594,439,102],[575,424,96]],.013);
      bar(engine,'rimM',[[559,409,160],[548,427,163],[534,436,143]],.012);
      engine.box('rimD',q(611,251,70),[.148,.16,.24],.033);
      engine.box('trim',q(530,421,107),[.127,.079,.168],.019);
      plate('rimD',[[490,286],[575,244],[690,223],[668,299],[537,312]],-70,55);
      plate('iron',[[554,329],[613,306],[657,316],[624,359],[597,349]],-11,42);
      plate('rimD',[[592,328],[635,316],[620,347]],-8);
      engine.tube('alu',q(511,299,131),q(511,299,183),.041,undefined,20);
      engine.tube('rimD',q(511,299,183),q(511,299,186),.028,undefined,20);
      bar(frame,'iron',[[559,326,185],[624,304,190],[696,309,150]],.01);
    } else {
      plate(beam,[[hip-22,y+32],[hip+4,y-6],[671,204],[708,208],[657,262],[hip+36,y+11]],0,61);
      plate('rimD',[[hip-10,y],[648,213],[667,209],[555,268],[hip+8,y+3]],3);
      if(!v4)plate(beam,[[453,327],[hip+4,y-6],[512,301],[495,352],[508,423],[469,431]],0,47);
      else bar(frame,'rimM',[[548,274,175],[510,327,146],[469,379,132]],.014);
      for(const [a,b] of [[hip,y+6],[hip+22,y+26],[485,384]])bolt(c,frame,s,a,b,frameDepth(a,b),b===384?15:9);
    }
    if(bmw) {
      plate('trim',[[474,419],[509,395],[544,423],[511,444],[480,439]],0,45);
      plate('rimD',[[464,394],[492,416],[533,417],[501,437],[466,425]],-16,60);
    }
    if(v4) {
      const casting=panel(c,arm,s,154);
      casting('iron',[[239,411],[343,354],[371,354],[393,362],[334,372],[273,415]],0,43);
      casting('iron',[[243,415],[349,414],[375,404],[349,433],[244,431]],0,38);
      casting('rimM',[[337,359],[388,345],[462,371],[463,412],[344,431],[365,399]],0,51);
      bolt(c,arm,s,288,412,155,8);
    }
    if(!h2&&!v4){
      const link=panel(c,arm,s,162);
      link('trim',[[258,407],[369,353],[412,345],[470,375],[398,388],[275,426]],0,43);
      link('rimD',[[270,425],[355,391],[413,377],[435,407],[386,439]],1);
      bolt(c,arm,s,309,411,162,10);
    }
    if(!h2||s>0)bar(rear,'trim',[[352,322,88],[375,361,126],[396,392,131]],.014);
    const fenderSide=panel(c,front,s,(a,b)=>92-.002*(a-ax)**2+.12*(b-327));
    fenderSide(colour,[[ax-72,327],[ax-10,313],[ax+55,323],[ax+4,351],[ax-28,361]],0,22);
    fenderSide(colour,[[ax-31,342],[ax,338],[ax+24,407],[ax+8,421]],0,27);
    bolt(c,front,s,ax-6,356,98,6);
    bolt(c,front,s,ax+12,398,103,6);
    if(bmw) {
      const duct=panel(c,part('BrakeDucts'),s,147);
      duct('rimD',[[781,311],[834,312],[854,395],[829,413],[805,376]],0,54);
      duct('carbon',[[785,321],[816,338],[827,400],[805,378]],3);
      duct('intake',[[819,323],[833,324],[850,381],[836,367]],3);
      const cal=part('CaliperFront');
      for(const dy of [-10,9]){
        cal.tube('paint2',q(ax-52,410+dy,77),q(ax-52,410+dy,106),.029,undefined,10);
        bolt(c,cal,s,ax-52,410+dy,106,7);
      }
    }
    if(!low){
      const a=cx+49,b=cy+26;
      engine.tube('rimD',q(a,b,107),q(a,b,183),.066,undefined,18);
      engine.tube('trim',q(a,b,183),q(a,b,188),.041,undefined,18);
      engine.tube(material,q(cx,cy,190),q(cx,cy,204),.068,.054,24);
      for(let i=0;i<8;i++)bolt(c,engine,s,cx+35*Math.cos(i*.7854),cy+35*Math.sin(i*.7854),189,6);
      bar(engine,'rimD',[[cx+8,cy-47,170],[cx+54,cy-30,172],[cx+57,cy+4,170]],.012);
      if(!h2){
        bar(pegs,'rimD',[[344,227,123],[313,304,161],[395,262,146]],.008);
        pegs.tube('iron',q(313,304,154),q(313,304,245),.012,undefined,9);
      }
    }
    const heel=panel(c,pegs,s,204);
    heel('silver',[[386,344],[429,354],[449,370],[437,387],[401,372]],0,34);
    heel('rimD',[[398,351],[424,358],[430,365],[403,357]],2);
    bar(pegs,'alu',[[460,366,178],[418,394,221],[467,405,179]],.011);
    pegs.tube('iron',q(420,394,186),q(420,394,283),.013,undefined,9);
    bar(pegs,'rimM',[[412,393,228],[440,413,234],[466,416,249]],.007);
    bolt(c,pegs,s,432,372,205,8);
  }
}

function exhaust(c) {
  const {part,profile:p,m,low,n}=c, h2=m.id==='h2r', v4=m.id==='panigale', r1=m.id==='r1';
  const sil=part('Silencer'),shield=part('HeatShield'),headers=part('Headers'), q=(u,v,d)=>P(-1,u,v,d);
  for(let i=0;i<4;i++) {
    const d=(i-1.5)*59, k=v4&&i<2;
    const route=k?[[459,314,d],[432,335,d],[452,398,d],[471,453,d]]:[
      [596,311,d],[635,326,d],[665-i*4,363,d],[657-i*4,435,d],[646-i*6,462,d],
      [626-i*7,473+i*2,d],[534,478,d*.66],[461,463,d*.53]];
    headers.pipe('exhaust',route.map(a=>q(...a)),.019,n);
  }
  if(!h2){
    headers.box('exhaust',q(451,467,8),[.23,.125,.263],.031);
    headers.box('iron',q(509,448,0),[.286,.086,.281],.019);
    if(m.id==='m1000rr')headers.box('exhaust',q(551,471,0),[.212,.083,.307],.033);
  }
  if(v4) {
    for(const s of sides){
      shell(c,'Silencer','rimM',[[379,449,469,42,3,s*134],[407,429,487,74,3,s*140],[455,414,487,82,3,s*132],[532,450,487,63,3,s*126],[565,479,486,25,3,s*118]]);
      const side=panel(c,shield,s,(u,v)=>223-.005*(u-451)**2-.003*(v-469)**2);
      side('silver',points(p.shield),0,30);
      side('rimM',[[382,453],[434,433],[536,453],[564,485],[404,486]],3);
      for(const j of [-1,1]){
        sil.tube('silver',P(s,410,456,138+j*27),P(s,379,453,139+j*27),.03,undefined,n);
        sil.tube('gap',P(s,379,453,139+j*27),P(s,376,453,139+j*27),.024,undefined,n);
      }
    }
    return;
  }
  const [a,b,x,y,r,t,k]=p.can, end=q(a,b,223),base=q(x,y,196);
  headers.pipe('exhaust',h2?[q(514,475,0),q(494,475,55),q(469,466,128),q(451,456,173),base]:[q(491,468,30),q(456,458,121),q(x+27,y+15,182),base],.034,n);
  sil.lathe(k,[[0,0],[t*.001,0],[r*.001,.74],[r*.001,.94],[r*.00085,1],[0,1]],n*2,base,end);
  const tip=q(a-6,b-4,224);
  sil.tube('rimD',end,tip,r*.00089,undefined,n*2);
  sil.tube('gap',tip,q(a-8,b-5,225),r*.00071,undefined,n*2);
  const outer=panel(c,shield,-1,(u,v)=>224+r-(u-a)*.19-.005*(v-b-(u-a)*(y-b)/(x-a))**2);
  outer(h2?'rimD':r1?'rimF':'silver',points(p.shield),0,31);
  if(!low) {
    bolt(c,shield,-1,x-19,y-2,224+r-(x-19-a)*.19,6);
    sil.lathe('rimM',[[r*.00102,.92],[r*.00102,.96]],n*2,base,end);
    if(!h2)label(outer,-1,m.id==='fireblade'?'HRC':m.id==='r1'?'R1':'M',a+12,b-1,28,9,(y-b)/(x-a),4,'rimM');
  }
  if(h2){
    sil.tube('silver',q(a+3,b,224),q(a-8,b-3,238),.055,.061,n*2);
    sil.tube('gap',q(a-8,b-3,238),q(a-11,b-4,242),.055,undefined,n*2);
  }
  if(r1)panel(c,shield,-1,186)('alu',[[339,394],[390,407],[458,424],[499,463],[402,458],[362,438]],0,49);
  if(!h2)shield.pipe('rimM',[q(314,304,190),q(332,332,210),q(x-16,y-9,210)],.009,7);
}

function sidework(c,s) {
  const {part,profile:p,low,m}=c, bmw=m.id==='m1000rr', h2=m.id==='h2r',v4=m.id==='panigale',r1=m.id==='r1';
  const end=s<0?'R':'L', name='Fairing'+end, side=part(name);
  // A distinct change in curvature at the V4 shoulder and H2R airbox.
  const depth=(u,v)=>249-.00145*(u-675)**2-.004*Math.max(0,u-764)**2-.0026*(v-309)**2
    +(v4?14*Math.cos((v+.48*u-607)*.046):h2?10*Math.cos((v+.32*u-510)*.065):0);
  // Tuck each flank under the nose, keeping its graphics on the same surface.
  const tuck=(u,v)=>Math.max(0,u-p.nose[0]+86)*(h2?.38:v4?.48:.65)*Math.max(0,Math.min(1,(302-v)/31));
  const panels=p.panels.map(([k,h,...a])=>[k,h,...a.map((u,i)=>i%2?u:u-tuck(u,a[i+1]))]);
  const ink=layers(c,s,name,'Decals'+end,depth,panels,42);
  const pan=(u,v)=>221-.0014*(u-580)**2-.0056*(v-413)**2;
  const graphics=layers(c,s,'Belly','BellyGraphics',pan,p.belly,51);
  const rim=(k,pts,mm=6)=>side.pipe(k,points(pts).map(([u,v])=>{u-=tuck(u,v);return P(s,u,v,depth(u,v)-mm*.55)}),mm/1000,6);
  if(!low){
    for(const row of p.labels){
      const [text,u,v,w,h,t,k]=row;
      label(ink,s,text,u-tuck(u,v),v,text==='HRC'?25:w,h,t,10,k);
    }
    if(p.lowerText){
      const [text,u,v,w,h,t,k]=p.lowerText;
      label(graphics,s,text,u,v,w,h,t,7,k);
    }
    for(const row of panels.filter(row=>!row[1]).slice(0,3)) {
      const u=row[2]+7,v=row[3]+1;
      bolt(c,side,s,u,v,depth(u,v),5);
    }
    if(bmw){
      for(let i=0;i<3;i++){
        const x=617+i*25,y=311-i*3;
        ink('intake',[[x,y],[x+32,y+9],[x+39,y+18],[x+33,y+39],[x+23,y+15]],5);
        rim('carbon',[x,y,x+25,y+12,x+31,y+29],8);
      }
      side.tube('silver',P(s,769,298,depth(769,298)),P(s,769,298,depth(769,298)+10),.029,undefined,18);
      side.tube('paint2',P(s,769,298,depth(769,298)+10),P(s,769,298,depth(769,298)+11),.022,undefined,18);
      rim('rimD',[545,293,629,277,709,250,759,245],9);
    } else if(v4){
      rim('paint',[579,343,602,302,648,264,718,249,797,222],10);
      rim('paint',[624,342,672,314,727,279,761,270],8);
      rim('paint',[710,253,748,266,795,278],9);
    } else if(h2){
      rim('paint',[636,273,697,247,751,257,784,267],7);
      rim('rimD',[700,244,786,213,836,234],7);
    } else if(r1){
      rim('rimD',[635,344,649,279,684,269,695,282,694,311],9);
      rim('paint',[669,248,734,246,790,246,835,257],8);
    } else {
      rim('paint2',[632,254,666,249,719,253,779,261,833,277]);
      rim('rimD',[640,354,635,318,683,304,702,302],6);
      for(let i=0;i<3;i++)ink('rimD',[[571+i*10,302-i*6],[581+i*10,296-i*6],[579+i*10,301-i*6]],4);
    }
    const rad=part('Radiator');
    rad.box('intake',P(s,676,380,82),[.166,.258,.024],.007);
    for(let i=0;i<19;i++)rad.tube('trim',P(s,681,335+5*i,1),P(s,681,335+5*i,161),.003,undefined,5);
  }
}

function cockpit(c){
  const {part,profile:p,low,m}=c, [tip,top,bottom,w,bend,sx,sy]=p.nose;
  const bmw=m.id==='m1000rr', h2=m.id==='h2r', v4=m.id==='panigale',r1=m.id==='r1', honda=m.id==='fireblade';
  const screen=part('Screen'),nose=part('Nose'),lights=part('Lights'),colour=h2?'rimD':'paint';
  const bubble=(u,v)=>P(u,tip-33+(sx-tip+33)*v-(57-21*v)*u*u,top-16+(sy-top+16)*v+(15+27*v)*u*u,157-29*v);
  const line=(fn,n=14)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  shell(c,'Nose','plastic',[[675,230,261,95],[720,221,273,147],[tip-73,top+5,bottom+5,174],[tip-28,top+13,bottom-6,96],[tip-13,top+18,bottom-14,55]]);
  for(const s of sides){
    const face=(u,v,d=0)=>P(s,tip-bend*u*u*.64-22*(1-v)**2-7*v+7*Math.sin(v*3)+d,
      top+(bottom-top)*v-(v4?29:17)*u*u+12*u*v,w*u*(.91+.10*Math.sin(v*3)));
    const paint=(bag,k,F,dir=[s,0,1],ny=4)=>patch(bag,k,F,dir,low?7:21,low?2:ny);
    paint(screen,'glassF',(u,v)=>bubble(2*u-1,v),[0,s,s],10);
    paint(nose,colour,(u,v)=>face(u,v),[s,0,1],10);
    // Wrap the edge of the airbox back to the flanks behind the lenses.
    paint(nose,colour,(u,v)=>{
      const a=face(1,v),b=P(s,tip-106-20*v,top-7+v*79,222);
      return a.map((x,i)=>x+(b[i]-x)*u);
    },[s,0,1]);
    const deck=(u,v,d=0)=>{
      const a=bubble(s*u,0),b=face(u,0);
      return a.map((x,i)=>x+(b[i]-x)*v+(i===1?d:0));
    };
    paint(nose,colour,deck,[0,1,0]);
    const edge=(u,v)=>{const a=bubble(s,u);return [a[0]+s*.014*v,a[1]-.060*v,a[2]+.041*v]};
    paint(nose,colour,edge,[s,0,0]);
    paint(nose,colour,(u,v)=>{
      const a=edge(u*.7,1),b=face(1-u*.27,.12+.62*u);
      return a.map((x,i)=>x+(b[i]-x)*v);
    },[s,0,0]);
    screen.pipe('rimD',line(t=>bubble(s,t)),.004,6);
    if(!v4){
      const port=(u,v,d)=>face(u*(h2?.42-.31*v:r1?.38-.25*v:.245-.13*v)*(.86+.14*Math.sin(v*4)),.025+.85*v,d);
      paint(nose,'gap',(u,v)=>port(u,v,2));
      nose.pipe('rimD',line(t=>port(1,t,3)),.006,6);
      if(!low)for(let j=1;j<9;j++)nose.pipe('plastic',line(t=>port(.98*t,j/10,3),5),.0018,4);
    }
    if(!h2){
      const eye=(u,v,d)=>face((v4?.08:.255)+u*(v4?.86:.70),.68-(r1?.31:v4?.44:bmw?.20:.34)*u+v*(r1?.08:v4?.12:bmw?.26:.24)*(.58+.6*Math.sin(Math.PI*u)),d);
      paint(nose,'gap',(u,v)=>eye(u,v,3));
      paint(lights,'lamp',(u,v)=>eye(.03+u*.91,.15+v*.62,4));
      paint(lights,'drl',(u,v)=>eye(.04+u*.89,.08+v*.18,5));
      if(r1||bmw){
        const v=r1?.86:.69;
        lights.ball('rimD',face(.53,v,4),r1?.036:.026,12,7);
        lights.ball('lamp',face(.53,v,10),r1?.026:.016,12,7);
      }
      const mirror=part('Mirrors'), u=sx+42, v=sy+53;
      mirror.pipe('rimD',[edge(.49,.8),P(s,u+17,v+23,235),P(s,u,v,323)],.015,8);
      mirror.ball('rimD',edge(.49,.8),[.035,.032,.035],10,6);
      shell(c,'Mirrors','rimD',[[u-22,v-8,v+9,38,3,s*326],[u-8,v-18,v+16,60,3,s*339],[u+20,v-9,v+14,49,3,s*344],[u+25,v,v+9,27,3,s*345]]);
      mirror.ball('mirror',P(s,u-22,v,334),[.054,.029,.011],12,6);
    }
    if(bmw||honda){
      paint(nose,bmw?'raceBlue':'raceWhite',(u,v)=>deck(.27+.54*u,.1+.74*v,.002),[0,1,0]);
      paint(nose,bmw?'raceRed':'paint2',(u,v)=>deck(.44+.16*u,.1+.74*v,.004),[0,1,0]);
    }
    if(!r1){
      const wing=part('Winglets'), k=v4?'paint':honda?'paint2':'rimD';
      const u=tip-(honda?116:v4?55:h2?63:31),v=honda?317:v4?282:h2?272:306;
      const span=honda?275:bmw?344:323;
      // Closed loop with a swept chord, two skins and a vertical end fence.
      const foil=(z,t,high=0)=>P(s,u+19-36*z-54*t+13*high,v+(h2?-19:6)*z-11*t-25*high+4*Math.sin(z*Math.PI),158+(span-158)*z);
      for(const high of h2?[0]:[0,1]){
        for(const sign of sides)paint(wing,k,(z,t)=>foil(z,t,high),[0,sign,0]);
        for(const i of [0,1])wing.pipe(k,line(t=>foil(t,i,high)),.006,6);
      }
      if(!h2)for(const sign of sides)
        paint(wing,k,(a,b)=>foil(1,a,b),[sign,0,0]);
      if(h2) {
        const upper=(u,v)=>P(s,803-52*u-44*v,213-59*u-25*v,115+208*u);
        for(const sign of sides)paint(wing,'rimD',upper,[0,sign,0]);
        wing.pipe('carbon',line(t=>upper(t,0)),.009,7);
      }
    }
  }
  screen.pipe('silver',line(t=>bubble(2*t-1,1),24),.0025,6);
}
export function raceBody(c) {
  saddle(c);runningGear(c);exhaust(c);cockpit(c);
  const radiator=c.part('Radiator');
  radiator.box('intake',P(1,658,372),[.372,.467,.071],.019);
  if(!c.low)for(let j=0;j<28;j++)
    radiator.box('trim',P(1,672,298+j*5),[.35,.005,.004],0);
  if(c.m.id!=='h2r'){
    const lip=c.part('Belly'), finish=c.m.id==='m1000rr'?'rimD':'paint';
    const bottom=c.m.id==='r1'?484:486;
    for(const s of sides){
      patch(lip,finish,(u,v)=>P(s,672+15*u-11*v,403+(bottom-403)*v,94+u*(105-32*v)),[s,0,1],6,6);
      if(c.m.id==='r1') {
        panel(c,lip,s,179)('trim',[[609,432],[668,436],[658,481],[622,485]],0,28);
        lip.pipe('exhaust',[[s*.156,.166,.195],[s*.158,.185,.264],[s*.156,.238,.302],[s*.142,.323,.289]],.027,9);
      }
    }
    const [a,b,x,y]=({m1000rr:[525,428,697,495],fireblade:[398,467,687,493],r1:[487,435,621,460],panigale:[482,425,683,488]})[c.m.id];
    const k=c.m.id==='panigale'||c.m.id==='fireblade'?'paint':'rimD';
    if(c.m.id!=='r1')shell(c,'Belly',k,[[621,441,459,144],[660,429,476,169],[x-3,424,y-3,169]]);
    else shell(c,'Belly','paint',[[641,436,451,138],[672,422,472,169],[681,436,487,162]]);
    shell(c,'Belly',k,[[a,b,b+8,99],[(a+x)*.5,b-20,y-8,165],[x-20,b-14,y,152],[x,b+1,y-1,135]]);
    if(c.m.id==='r1')shell(c,'Belly','paint',[[637,482,488,110],[663,413,491,153],[684,428,493,145]]);
  }
  for(const s of sides)sidework(c,s);
}
