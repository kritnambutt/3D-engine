import { unit, sub, add } from '../bag.js';

export function power({ m, profile, mx, sport, part, n, low }) {
  const { layout, cc }=m.engine, v=layout.startsWith('V'), cruiser=layout==='V2', twin=layout==='parallel twin';
  const cylinders=mx?1:twin||cruiser?2:layout==='I3'?3:4;
  const b=part('Engine'), rad=part('Radiator'), pipe=part('Headers'), sil=part('Silencer');
  const zx=m.id==='zx10r';
  const width=mx?.155:cruiser?.21:twin?.263:.324, base=profile?(543-profile.crank[1])/384:zx?.477:mx?.453:cruiser?.326:.366, z=profile?(profile.crank[0]-537)/384:zx?-.019:mx?.05:.017;
  const metal=cruiser?'rimD':m.id==='gt650'?'rimM':'trim', cover=profile?profile.crank[2]:zx?'rimD':sport?'copper':m.id==='glide'?'chrome':'rimD';
  b.tube(metal,[-width/2,base,z],[width/2,base,z],mx?.114:.147,undefined,n*2);
  b.box(metal,[0,base-.023,z-.088],[width*.94,mx?.19:.226,.291],.053);
  for (const s of [-1,1]) {
    const pt=(x,y=0,d=0)=>[s*(width/2+x),base+y,z+d];
    b.tube(cover,pt(-.01),pt(.027),mx?.079:.11,mx?.068:.094,n*2);
    b.tube(profile?cover:metal,pt(.027),pt(.032),mx?.054:.078,undefined,n*2);
    b.tube('rimM',pt(-.02,-.018,-.139),pt(.02,-.018,-.139),.056,.049,n);
    if(!low) for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=mx?.063:.089;
      b.tube('silver',pt(.022,r*Math.sin(a),r*Math.cos(a)),pt(.033,r*Math.sin(a),r*Math.cos(a)),.005,undefined,6);
    }
  }
  const length=mx?.26:cruiser?.364:twin?.332:.315;
  for(const side of v?[-1,1]:[1]){
    const a=side*(cruiser?.492:v?.67:mx?.13:twin?.17:.388), w=cruiser?.18:v?.217:width;
    b.at([0,base,z],q=>{
      q.box(metal,[0,length*.56,0],[w*.87,length*.84,.148],.022);
      if(!low) for(let i=0;i<10;i++)q.box(cruiser?'silver':twin?'iron':'rimD',[0,length*(.37+i*.052),0],[w,.005,.158],.002);
      q.box(cover,[0,length,0],[w,.071,.164],.018);
      q.box(m.id==='glide'?'chrome':'rimD',[0,length+.041,0],[w*.86,.023,.142],.01);
    },[1,0,0],[0,Math.cos(a),Math.sin(a)],[0,-Math.sin(a),Math.cos(a)]);
  }
  if(cruiser) {
    b.tube(cover,[-.106,base+.164,0],[-.203,base+.164,0],.1,.083,n*2);
    b.tube('rimM',[-.203,base+.164,0],[-.21,base+.164,0],.057,undefined,n);
  }
  if(layout.includes('supercharged'))b.tube('silver',[.01,.575,-.133],[.164,.575,-.133],.082,.065,n*2);
  if(!sport) {
    // Intake boots, transmission covers and hoses fill the space between the heads and the cradle.
    b.box('rimD',[0,base+.169,-.106],[width*.92,.153,.162],.031);
    for(const s of [-1,1]){
      const x=width*.453*s;
      b.tube('rimM',[x,base+.233,-.17],[x,base+.238,.045],.035,undefined,n);
      b.tube('rimD',[x,base-.078,-.108],[x+s*.041,base-.078,-.108],.065,.061,n);
      b.tube('silver',[x+s*.04,base-.078,-.108],[x+s*.045,base-.078,-.108],.028,undefined,n);
      if(!low) {
        b.pipe('rimD',[[x,base+.262,.068],[x,base+.293,.21],[x,base+.196,.272],[x,base+.094,.302]],.015,8);
        b.pipe('iron',[[x*.88,base+.031,.129],[x,base+.134,.147],[x,base+.273,.065]],.009,6);
        b.pipe('rimD',[[x*.97,base+.124,-.181],[x*.941,base+.226,-.204],[x*.93,m.seat-.046,-.097]],.016,7);
      }
    }
  }
  const rh=mx?.21:m.id==='gt650'?.093:.258, ry=mx?.706:m.id==='gt650'?.571:.521;
  rad.box('rimD',[0,ry,.325],[width+.02,rh,.05],.012);
  if(!low) for(let j=-8;j<=8;j++)rad.box('trim',[width*j/18,ry,.352],[.006,rh*.94,.006],0);
  if(zx||profile)return; // Individual collectors, guards and silencers follow body profiles.
  const style=m.style.pipe, h=style==='high', metalPipe=cruiser&&style!=='tour'?'rimD':'exhaust';
  for(let i=0;i<cylinders;i++) {
    const x=(i-(cylinders-1)*.5)*.062, y=mx?.337:sport?.194:.158;
    const path=cruiser? [[-.077,.56,i?.197:-.157],[-.15,.49,i?.241:-.193],[-.17,.236,i?.159:-.164],[-.18,.196,-.312]]
      :mx? [[-.03,.648,.171],[-.101,.596,.255],[-.129,.526,.07],[-.142,.683,-.234],[-.14,.746,-.414]]
      :h? [[x,.603,.081],[-.105,.608,.258],[-.184,.598+i*.063,.165],[-.186,.602+i*.063,-.377]]
      :[[x,.589,.079],[x,.589,.182],[x,.574,.237],[x,.538,.26],[x,.351,.269],[x,.264,.247],[x,y+.031,.179],[x*.7,y,.065],[x*.64,y,-.217]];
    pipe.pipe(metalPipe,path,cruiser?.028:.02,n);
  }
  // Each row is a muffler centre line, shell radius and material.
  const cans={
    can:[[.19,.267,-.327,.22,.574,-.857,.074,'rimM']],
    titanium:[[.191,.244,-.326,.214,.539,-.794,.069,'silver']],
    short:[[.178,.236,-.246,.218,.395,-.579,.081,'rimM']],
    long:[[.186,.229,-.292,.227,.534,-.84,.089,'rimD']],
    dual:[[.199,.234,-.253,.23,.454,-.913,.091,'chrome']],
    belly:[[.142,.203,-.051,.197,.225,-.289,.056,'exhaust']],
    triple:[0,1,2].map(j=>[.173,.194+.043*j,-.219,.21,.281+j*.063,-.434-.026*j,.029,'silver']),
    mx:[[.14,.746,-.399,.144,.892,-.875,.049,'alu']],
    twin:[[.156,.162,-.247,.177,.214,-.866,.046,'rimD']],
    low:[[.177,.198,-.278,.192,.211,-.956,.069,'rimD']],
    megaphone:[[.165,.195,-.305,.19,.36,-.871,.055,'chrome']],
    high:[0,1].map(j=>[.189,.604+j*.067,-.329,.189,.648+j*.067,-.919,.033,'silver']),
    tour:[[.19,.168,-.241,.214,.175,-1.185,.055,'chrome']],
  }[style];
  for(const s of ['megaphone','dual','belly','twin','tour'].includes(style)?[-1,1]:[-1]){
    for(const [x,y,a,u,v,d,r,k] of cans){
      const start=[s*x,y,a], end=[s*u,v,d], dir=unit(sub(end,start));
      if(!mx&&!h)pipe.pipe(metalPipe,[[cruiser?-.173:s*.05,cruiser?.195:sport?.195:.162,-.186],[s*x,y,a+.045],start],Math.min(.033,r*.71),n);
      sil.lathe(k,[[0,0],[r*.61,0],[r,.15],[r,.9],[r*.72,1],[r*.55,1]],n*2,start,end);
      sil.tube('gap',end,add(end,dir,.003),r*.56,undefined,n);
      if(!low)for(const t of [.17,.87])sil.lathe('rimM',[[r+.002,t-.012],[r+.002,t+.012]],n*2,start,end);
      if(h&&!low)for(let j=0;j<9;j++)sil.ball('rimD',[-.222,y+.004*j,a-.127-j*.042],[.004,.012,.016],8,5);
    }
  }
}
