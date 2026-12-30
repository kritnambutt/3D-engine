import { loft, patch, fender } from './shape.js';
const { sin, cos, PI, abs }=Math, mix=(a,b,v)=>a+(b-a)*v;
const schemes={
  // lower edge of colour sweep, width, leading edge, accent, wing span, lamp slope
  rsv4:[.4,.145,.14,'paint2',.085,.13],
  f3:[.5,.35,.26,'paint',0,.075],
  hayabusa:[.145,.05,.203,'paint2',0,.26],
};
export function sportBody(c) {
  const {part,m,low,n,S}=c, {id,style:t,seat:y}=m, {nose:z,chin:cy,screen:sy,halfWidth:w,tail:l,tip:h,tankWidth:tw,tank:ty}=t;
  const [cut,band,rise,accent,span,slope]=schemes[id], bus=id==='hayabusa', mv=id==='f3';
  const tail=part('Tail'), seat=part('Seat'), tank=part('Tank'), lights=part('Lights'), trim=low?null:part('Trim');
  loft(tank,'paint',[[-.185,y-.024,.051,.029,.046],[-.104,y+.016,.101,.069,.102],[.018,ty-.127,tw*.95,.111,.167,2.9],[.141,ty-.134,tw,.134,.157,2.55],[.253,ty-.127,tw*.92,.112,.122],[.35,ty-.139,.09,.067,.083],[.395,ty-.148,.023,.023,.038]],S);
  tank.tube('alu',[0,ty-.011,.14],[0,ty+.004,.14],.051,undefined,n*2);
  tank.tube('rimD',[0,ty+.004,.14],[0,ty+.007,.14],.036,undefined,n);
  loft(seat,'leather',[[-.545,y+.061,.081,.012,.032],[-.449,y+.016,.153,.036,.061],[-.305,y-.032,.141,.033,.039,3],[-.195,y-.032,.099,.032,.045],[-.095,y-.004,.074,.019,.043]],S);
  loft(tail,'rimD',[[-l,h-.073,.035,.016,.011],[-l+.16,h-.129,.133,.059,.027],[-.418,y-.076,.147,.074,.066],[-.132,y-.096,.102,.075,.095]],S);
  loft(tail,'paint',[[-l,h-.038,.044,.019,.025],[-l+.083,h-.055,bus?.156:.097,.049,.053,3],[-l+.216,h-(bus?.077:.103),bus?.187:.131,bus?.075:.052,.069],[-.463,y-.014,.153,.057,.074],[-.249,y-.076,.092,.014,.022]],S);
  loft(seat,bus?'paint':'leather',[[-l+.04,h-.033,.052,.014,.018],[-l+.138,h-.039,.112,.039,.036],[-l+.247,h-.069,.117,.026,.034],[-l+.314,h-.104,.051,.01,.015]],S);
  lights.box('tail', [0,h-.048,-l-.003],[bus?.188:.094,.029,.018],.009);
  const upper=part('Nose'), lower=part('Belly'), screen=part('Screen');
  loft(lower, bus?'paint':'rimD',[[-.321,.178,.041,.017,.02],[-.217,.217,.166,.062,.069,3],[.082,.237,.198,.095,.102,3],[.294,.278,.191,.099,.117,3],[.373,.321,.116,.079,.057]],S);
  const bend=bus?.307:mv?.257:.211;
  // Full width, swept nose. Keep the steering tunnel open behind its shell.
  const face=(u,v,d=0)=>[u*w*(.82+.19*v+.08*sin(PI*v)), cy+v*.197+.048*u*u-.052*(1-v)*(1-u*u), z-bend*(bus?u*u:Math.sqrt(u*u+.014))-.142*v-.062*(1-v)**4+d];
  patch(upper,'paint',(u,v)=>face(2*u-1,v),[0,0,1],low?10:32,low?4:12);
  patch(upper,'rimD',(u,v)=>face(1.98*u-.99,.99*v,-.005),[0,0,-1],low?8:22,5);
  const shield=(u,v)=>[u*(.164-.052*v),cy+.167+(sy-cy-.167)*v-(.055+.043*v)*u*u,
    z-.175-(bus?.356:.259)*v-(.189-.128*v)*u*u+.02*sin(PI*v)];
  for(const s of [-1,1])patch(screen,'glassF',(u,v)=>shield(u*2-1,v),[0,s,s],low?8:22,low?3:9);
  screen.pipe('rimD',Array.from({length:17},(_,i)=>shield(i/8-1,1)),.004,5);
  const center=bus||mv;
  if(!center){
    patch(upper,'gap',(u,v)=>face((u*2-1)*(.105+.16*v),.157+v*.498,.006),[0,0,1],10,4);
  }else{
    for(const [k,width,off] of [['rimD',.26,.005],['lamp',.199,.01]])patch(lights,k,(u,v)=>face((2*u-1)*width*(.29+.71*sin(v*PI*.86)),.078+v*.747,off),[0,0,1],12,7);
    for(const v of [.285,.508])lights.ball('drl',face(0,v,.01),[.022,.018,.013],n,6);
  }
  for(const s of [-1,1]){
    const side=part(s<0?'FairingR':'FairingL');
    const panel=(u,v,d=0)=>{
      const notch=Math.exp(-((v-.3)**2)/.031);
      const back=-.292+.15*v+.21*v**3+.043*sin(PI*v)
        +(bus?.111:mv?.275:.309)*notch;
      const fore=.352+.048*v+(z-.604)*v**3+.021*cos(2*PI*v);
      const x=w*(.673+.301*sin(PI*v*.89)+.081*sin(PI*u)-.085*(1-u)**3
        +.084*Math.exp(-((v-.51-u*.17)**2)/.012) - .085*Math.exp(-((v-.22)**2)/.014));
      return [s*(x+d),.198+.024*u+(cy-.169+.051*u)*v+.048*sin(PI*v)*u,mix(back,fore,u)+.068*sin(PI*v)];
    };
    const apply=(bag,k,uv,d=.003,steps=12,height=3)=>patch(bag,k,(u,v)=>panel(...uv(u,v),d),[s,0,0],low?5:steps,low?2:height);
    apply(side,mv?'paint2':'paint',(u,v)=>[u,v],0,18,32);
    patch(side,'rimD',(u,v)=>panel(u,v,-.007),[-s,0,0],low?4:12,low?4:22);
    for(const edge of [0,1])patch(side,'rimD',(u,v)=>panel(edge,v,-.007*u),[0,0,edge?1:-1],1,10);
    apply(side,accent,(u,v)=>[u,cut+rise*u+band*v*(.35+.65*u)],.004);
    const slots=bus?3:1;
    for(let j=0;j<slots;j++) {
      const duct=(u,v)=>[.097+(bus?.13*j:0)+u*(bus?.169:.556)+v*(bus?.124:.067),
        (bus?.306:.495)+.174*u+j*.097+v*(bus?.201:t.vent/slots)*(.16+.84*sin(PI*u*.79))];
      apply(side,'intake',duct,.009);
      if(!low)side.pipe('carbon', Array.from({length:16},(_,i)=>panel(...duct(i/15,0),.011)),.007,6);
    }
    // Connect the side panel to the nose and the fuel tank shoulders.
    const bridge=(u,v)=>{
      const a=panel(u,1), b=face(s*.91,.78);
      const target=[s*(.103+.06*u),cy+.089+.046*u,.182+u*(b[2]-.182)];
      return a.map((x,i)=>mix(x,target[i],v));
    };
    patch(side,mv?'paint2':'paint',bridge,[s,1,0],low?5:14,4);
    const cheek=(u,v)=>{
      const a=face(s,v), b=panel(1,.824+.176*v);
      return a.map((x,i)=>mix(x,b[i],u));
    };
    patch(side,'paint',cheek,[s,0,0],5,6);
    patch(upper,'paint',(u,v)=>{
      const a=face(s*u,1), b=shield(s*u,0);
      return a.map((x,i)=>mix(x,b[i],v));
    },[0,1,0],12,2);
    patch(upper,'paint',(u,v)=>{
      const a=shield(s,u), b=face(s,.99-u*.71);
      return a.map((x,i)=>mix(x,b[i],v));
    },[s,0,0],14,4);
    upper.at([s*.147,0,0],q=>loft(q,'paint',[[z-.504,cy+.019,.019,.021,.034],[z-.397,cy+.056,.055,.082,.088],[z-.291,cy+.052,.064,.101,.117],[z-.22,cy+.076,.051,.059,.073],[z-.179,cy+.094,.007,.023,.029]],S));
    if(!low) {
      const f=part('Frame');
      f.pipe('rimD',[[s*.125,.44,-.205],[s*.172,.656,-.116],[s*.141,.738,.062],[s*.073,.817,.346]],.036,8,false,.057);
      f.tube('rimM',[s*.154,.425,-.213],[s*.181,.425,-.213],.029,undefined,12);
      const ductY=.436+t.vent*.3;
      side.pipe('rimD',Array.from({length:14},(_,i)=>panel(i/13,ductY+.229*i/13,.009)),.007,5);
    }
    if(!low)screen.pipe('rimD',Array.from({length:12},(_,i)=>shield(s,i/11)),.005,5);
    const eye=(u,v,d)=>face(s*(.145+u*.811),.186+slope*u+(.041+.314*sin(PI*u*.91))*v,d);
    patch(upper,'gap',(u,v)=>eye(u,v,.009),[s,0,1],12,4);
    if(!center){
      patch(lights,'drl',(u,v)=>eye(u,.658+v*.284,.014),[s,0,1],12,2);
      lights.ball('lamp',eye(.48,.4,.009),[.026,.016,.024],n,6);
      if(id==='rsv4')lights.pipe('drl',[eye(.85,.76,.014),eye(.758,.24,.015),eye(.54,.19,.015)],.005,6);
    }
    if(span){
      const a=face(s*.86,.24,.003), y0=cy+.026, x0=w*.766;
      const tip=[s*(x0+span),y0+.026,a[2]-.116];
      const b=part('Winglets');
      b.pipe('gloss',[[s*x0,y0,a[2]],[s*(x0+span*.81),y0-.016,a[2]-.05],tip],.011,7,false,.052);
    }
    if(!low) {
      trim.pipe('alu',[[s*.157,.386,-.21],[s*.175,.502,-.148],[s*.159,.652,-.15],[s*.157,.386,-.21]],.012,6);
      for(let j=0;j<3;j++)trim.ball('silver',panel(.927,.22+j*.321,.008),.005,7,4);
    }
  }
  if (!low) {
    const bracket=part('PlateHolder'), tip=[0,h-.227,-l-.135];
    bracket.pipe('rimD',[[0,h-.086,-l+.117],[0,h-.153,-l-.043],tip],.019,7,false,.035);
    bracket.at(tip,b=>b.box('trim',[0,0,0],[.158,.093,.008],.003),[1,0,0],[0,.901,.434],[0,-.434,.901]);
    bracket.tube('rimD',[-.129,tip[1]+.059,tip[2]+.063],[.129,tip[1]+.059,tip[2]+.063],.007,undefined,6);
    for(const s of [-1,1]) lights.ball('amber',[s*.129,tip[1]+.059,tip[2]+.063],[.029,.011,.016],8,5);
  }
  if(!low){
    const hugger=part('RearFender');
    hugger.at(c.axle(false),q=>fender(q,'rimD',m.rr+.015,m.wr*1.07,64,143,16));
    for(const s of mv?[1]:[-1,1])hugger.pipe('rimD',[[s*(m.wr/2+.033),m.rr+.093,-m.WB/2+.281],
      [s*(m.wr/2+.021),m.rr+.228,-m.WB/2+.245],[s*m.wr*.446,m.rr+.289,-m.WB/2+.187]],.017,7,false,.032);
  }
}
