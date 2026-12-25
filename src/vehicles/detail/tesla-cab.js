// Tesla Cybercab, US fleet / November 2026 production-intent car (Hamburg display).
// Specifications: Tesla Cybercab Rider Guide, Dimensions and Specifications
// https://www.tesla.com/robotaxi/riderguides/cybercab/en_us/GUID-3229BCDF-16D8-447B-BCED-77E3E067AFBB.html
// Guide exterior diagram (side/front/rear): https://www.tesla.com/robotaxi/riderguides/cybercab/en_us/GUID-669E83C2-E7DE-40F4-9DBD-C9A32E7F6DFF.html
// Actual-car photographs: https://www.actuelectrique.fr/articles/tesla-cybercab-en-exclusivite-le-modele-de-serie-vu-de-pres
// Front/side/rear dimensions are approximate picks from the guide diagram, scaled independently by width/height/length.
// Length 176.2 in reported from Tesla ordering configurator; WB 2890 mm estimated from the side illustration.
// Photos show 215/60 R18 front and fully enclosed gold aero covers; staggered 225/60 R21 rear reported on development car.
// Engine currently shares one wheel radius at both axles; this is a representative radius, not exact staggered fitment.
// No rear window, exterior mirrors, conventional door handles, opening bonnet or driver steering wheel.
// Butterfly door axis is an approximate kinematic fit to the production-car opening direction.
import { spread, onto, trim } from '../detail.js';

const P = (on, k, pts, extra={}) => ({ on, k, pts, ...extra });
const frontBand = [[0,.604],[.22,.604],[.43,.614],[.55,.629],[.67,.650],[.74,.673],[.77,.684]];
const frontLens = [[0,.583],[.24,.584],[.43,.595],[.55,.609],[.67,.626],[.74,.640],[.77,.653],[.78,.686],[.74,.688],[.67,.669],[.55,.644],[.43,.625],[.22,.615],[0,.615]];
const glassFrame = [[.90,.930],[.82,.999],[.69,1.10],[.52,1.199],[.31,1.296],[.12,1.347],[-.15,1.36],[-.36,1.344],[-.65,1.305],[-.91,1.253],[-1.19,1.211],[-1.30,1.195],[-1.21,1.151],[-1.06,1.123],[-.83,1.096],[-.52,1.071],[-.22,1.045],[.16,1.01],[.53,.971]];
const mainGlass = [[.78,.952],[.70,1.033],[.53,1.153],[.34,1.263],[.10,1.327],[-.13,1.342],[-.36,1.326],[-.51,1.301],[-.49,1.244],[-.44,1.161],[-.42,1.088],[.08,1.027],[.44,.99]];
const quarterGlass = [[-.59,1.287],[-.80,1.249],[-1.04,1.209],[-1.235,1.19],[-1.17,1.159],[-1.01,1.138],[-.78,1.112],[-.51,1.087],[-.55,1.20]];
const intake = [[0,.186],[.28,.186],[.58,.194],[.69,.212],[.656,.294],[.49,.298],[.21,.297],[0,.297]];
const tailBlack = [[0,.85],[.26,.85],[.55,.851],[.72,.852],[.785,.858],[.79,.921],[.73,.926],[.43,.928],[0,.927]];
const tailLower = [[0,.795],[.30,.796],[.57,.798],[.72,.801],[.793,.812],[.79,.863],[.70,.857],[.44,.853],[0,.853]];
const wheel = {
  dish:[.64,1.4], hub:'covered', barrel:'gloss',
  plates:[
    {n:8, half:Math.PI/8+.001, r:[0,.79], k:'paint', dx:.029},
    {n:8, half:Math.PI/8+.001, r:[.79,1.032], k:'paint', dx:.024},
    {n:8, half:Math.PI/8+.001, r:[.00,.095], k:'rimF', dx:.034},
  ],
};
function details({H,U,Z,S,d,lod,line,mix}) {
  const f=q=>U.N(Z.pt('front',q)), r=q=>U.N(Z.pt('rear',q));
  const on=(L,fn,n)=>spread(L.map(q=>fn(q).p),n).map(p=>onto(U,p));
  const b=H.body;
  // Full-width cargo sill liner covers the chassis below the low rear hatch opening.
  if (!lod) {
    for (let i=0;i<10;i++) {
      const a=.72*i/10,c=.72*(i+1)/10, lo=.36,hi=.585;
      const p=(x,y)=>[x,y,S.rear(y)+S.bowR(x)+.05];
      b.face('liner',[p(a,lo),p(a,hi),p(c,hi),p(c,lo)],[0,0,-1]);
      b.face('liner',[p(c,lo),p(c,hi),p(a,hi),p(a,lo)],[0,0,1]);
    }
  }
  // Thin continuous white LED follows black dark lamp housing.
  trim(H,Z,'frost',on(frontBand,f,lod?14:32),.0035,-.004,{lift:-.012,snug:true});
  if (!lod) {
    for (const y of [.235,.26,.285]) b.ribbon('trim',line(14,t=>f([.56*t,y])),.003,-.021,{lift:-.029,snug:true});

    const cam=U.side(1.087,.775);
    b.ball('gloss',cam.p,[.012,.011,.011],12,8);
    const button=U.side(-.548,1.253);
    H.doorF.ball('gloss',button.p,[.014,.014,.014],12,8);
  }
  // Dark upper shelf with continuous indirect red illumination directly beneath.
  trim(H,Z,'tailSeg',on([[0,.819],[.28,.821],[.52,.822],[.69,.824],[.775,.83]],r,lod?12:24),.013,.002,{snug:true});
  if (!lod) {
    trim(H,Z,'gloss',on([[0,.365],[.25,.365],[.55,.367],[.78,.374]],r,18),.005,.002);
    const camera=r([0,.881]);
    H.gate.ball('gloss',camera.p,[.012,.012,.007],14,8);
  }
}
export default {
  seats:2, wheel, caliper:'iron', plate:'dark', cab:['leather','trim'],
  o: { centerScreenOnly:true,
    doors:2, fixedHood:true, noSteeringWheel:true, butterfly:{at:[.94,.92],axis:[.85,-.45,.27],angle:1.56}, rw:.375, wall:.077, tw:.225, gc:.144, fo:.751,
    cb:.378, wl:.84, hh:.045, yN:.625, yC:.924, bf:.94, br:1.08, tail:.945,
    rq:1.39, ry:.095, ty:.944, tb:.10, sky:0,
    arch:.049, archY:[.96,1.06], archP:2, clad:0, sill:.125, fl:.021, fw:.16,
    led:.06, tum:.26, barrel:.13, gt:.04, gtMax:1.2, crease:.81, tilt:.23, sharp:.065, hollow:.008, under:.025,
    tf:.044,tr:.023,rn:.085,rr:.056,rs:.082,rg:.125,wr:.08,ku:.07,kuR:0,crown:.042,wbow:.10,bbow:.08,
    zDoor:1.065,zBp:-.38,zCp:-9, doorY:.347, bpR:.023, capT:.047, rail:.048, dloEnd:1.04,
    hoodIn:.095,hoodF:.056,hoodR:.04,linerE:.10,linerY:.24,towerIn:.45,snug:1,
    gate:{x:[[.31,.78],[.65,.80],[.93,.81],[1.1,.71],[1.30,.62],[1.41,.51]],y:.405,wide:9,z:[[.32,-1.95],[.94,-1.95],[1.1,-1.54],[1.25,-1.0],[1.34,-.66]],hinge:-.72,r:.035},
    // Hood ridges sweep towards A pillars; lower door has wide black rocker, high rear shoulder and defined rear bumper.
    crest:[{on:'top',at:[[1.13,.60],[1.45,.54],[1.78,.48],[2.04,.41]],u:[2.13,2.01,1.36,1.08],a:.013,in:.10,out:.085,p:1.4}],
    ridge:[
      {at:[[1.2,.844],[.73,.90],[-.20,.971],[-.9,1.008],[-1.54,1.02],[-2.12,.968]],z:[1.34,1.02,-1.93,-2.2],a:.009,up:.075,dn:.065,p:1.6},
      {at:[[1.05,.336],[.45,.326],[-.42,.35],[-1.03,.366]],low:[[1.05,.21],[.45,.21],[-.42,.22],[-1.03,.25]],z:[1.07,.96,-.91,-1.06],out:-.22,e:.00016},
    ],
    P:{
      top:[[2.16,.59],[2.04,.67],[1.8,.777],[1.55,.85],[1.26,.912],[1.067,.924],[.50,.951],[-.35,1.02],[-.95,1.061],[-1.44,1.01],[-1.87,.96],[-2.19,.947],[-2.30,.937]],
      nose:[[.12,-.10],[.18,-.025],[.25,0],[.34,-.01],[.47,-.012],[.58,-.019],[.66,-.045]],
      rear:[[.14,.12],[.22,.06],[.32,.028],[.4,.025],[.57,.028],[.75,.026],[.85,.016],[.945,.02]],
      plan:[[0,0],[.24,.005],[.46,.021],[.63,.067],[.78,.144],[.88,.254],[.95,.392],[1,.57]],
      planR:[[0,0],[.35,.004],[.66,.018],[.8,.037],[.91,.063],[.97,.115],[1,.32]],
      roof:[[.227,1.363],[.075,1.395],[-.12,1.408],[-.34,1.397],[-.54,1.37],[-.75,1.335],[-.92,1.312],[-1.13,1.27]],
      ws:[[.924,1.067],[1.02,.90],[1.14,.73],[1.24,.55],[1.32,.38],[1.363,.227]],
      bs:[[.944,-2.23],[1.01,-2.02],[1.10,-1.72],[1.20,-1.34],[1.313,-.92]],
      belt:[[1.067,.94],[.68,.953],[.12,1.003],[-.43,1.05],[-.84,1.078],[-1.16,1.104],[-1.34,1.12]],
      crease:[[1.9,.66],[1.42,.81],[.8,.867],[0,.922],[-.8,.983],[-1.5,1.009],[-2.24,.926]],
      bot:[[2.16,.23],[1.91,.17],[1.60,.152],[1.08,.171],[.2,.18],[-.5,.177],[-1.07,.17],[-1.60,.166],[-2.07,.204],[-2.30,.293]],
      fe:[[.348,.99],[.55,1.06],[.68,1.10],[.8,1.01],[.94,.90],[1.12,.64],[1.27,.42],[1.36,.21]],
      bp:[[.34,-.36],[.54,-.46],[.74,-.53],[.94,-.61],[1.07,-.65],[1.23,-.66],[1.36,-.68]],
    },
  },
  trim:{mir:true,handle:'none',belt:false,fin:false,spoiler:false,arch:'gap',wiper:false},
  face:{none:1,intake:null,plateY:.45,fill:'gap'},
  back:{none:1,low:-1,plateY:.295,plateOn:'body'},
  draw:[
    P('front','lamp',frontLens),
    P('front','intake',intake),
    P('front','plastic',[[0,.105],[.42,.105],[.60,.115],[.72,.135],[.79,.19],[.79,.26],[.6,.222],[.42,.213],[0,.208]]),
    P('side','amber',[[1.89,.299],[1.917,.31],[1.894,.49],[1.865,.47]],{lod:1}),
    P('side','glass',mainGlass), P('side','glass',quarterGlass), P('side','gloss',glassFrame,{as:'dlo'}),
    P('side','gloss',[[1.13,.789],[1.07,.80],[1.07,.746]],{lod:1}),
    P('side','tail',[[ -1.99,.408],[-2.21,.434],[-2.21,.459],[-1.99,.434]],{lod:1}),
    P('side','plastic',[[2.1,.30],[1.89,.30],[1.1,.32],[.3,.334],[-.45,.355],[-1.1,.37],[-1.92,.43],[-2.29,.449],[-2.30,.08],[-1.08,.08],[.3,.08],[1.7,.08],[2.15,.08]]),
    P('rear','tail',tailLower), P('rear','gloss',tailBlack),
    P('rear','frost',[[.19,.389],[.59,.388],[.64,.365],[.2,.365]],{lod:1}),
    P('rear','tail',[[.65,.365],[.79,.371],[.83,.397],[.67,.397]],{lod:1}),
    P('rear','trim',[[0,.205],[.31,.205],[.65,.211],[.724,.23],[.732,.332],[.61,.337],[.22,.337],[0,.334]]),
    P('rear','plastic',[[0,.12],[.5,.12],[.72,.14],[.81,.19],[.84,.36],[.76,.38],[.24,.385],[0,.385]]),
    P('rear','paint',[[0,.96],[.78,.96],[.80,1.08],[.72,1.25],[.56,1.39],[0,1.44]],{as:'rear'}),
  ],
  dressUp:details,
};
