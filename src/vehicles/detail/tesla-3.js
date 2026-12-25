// Tesla Model 3 Highland, Thailand 2024 RWD, 18-inch Photon wheel / black glass roof.
// p: Tesla Thai owner's manual: 4720 x 1850 x 1440, WB 2875, overhangs 868/977, clearance 138 mm.
// https://www.tesla.com/ownersmanual/model3/en_th/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html
// m: actual white car photos (073-076) and close-ups 003/004/006:
// https://autolifethailand.tv/official-price-tesla-model-3-highland-thailand/
// Side profile 052_1 is a configurator image with optional 19-inch Nova wheels; body shape only.
// Curves are approximate photo-derived measurements, not Tesla CAD.
import {roofY} from '../cabin.js';
import { bulb, onto, spread, seam, shellMirror, mirrorBox } from '../detail.js';
const draw = (on, k, pts, opts = {}) => ({ on, k, pts, ...opts });
const HEAD = [[.455,.66],[.54,.695],[.64,.73],[.73,.755],[1.76,.756,'z'],[1.73,.74,'z'],[1.79,.69,'z'],[.78,.66],[.72,.647],[.61,.65],[.5,.654]];
const DRL = [[.475,.665],[.56,.672],[.65,.686],[.746,.682],[.78,.691],[1.8,.712,'z'],[1.76,.742,'z']];
const INTAKE = [[0,.26],[.37,.26],[.50,.267],[.58,.285],[.60,.306],[.56,.326],[.42,.337],[0,.337]];
// Rear lamp boundaries in the engine's unwrapped rear surface coordinate s;
// using side x alone at the taper could wrongly extend the lamp along the door.
const rearS = pts => pts.map(([x,y]) => [x,y,'s']);
const TAIL = rearS([[.35,.982],[.52,.99],[.72,.986],[.87,.975],[1.055,.951],[1.01,.916],[.93,.882],[.80,.866],[.66,.871],[.52,.886],[.40,.90],[.36,.923],[.53,.915],[.68,.925],[.66,.95],[.40,.955]]);
const TAILRED = rearS([[.375,.968],[.53,.974],[.68,.97],[.752,.968],[.805,.956],[.829,.919],[.81,.89],[.77,.884],[.61,.89],[.438,.907],[.44,.922],[.61,.909],[.735,.903],[.779,.918],[.755,.946],[.65,.953],[.43,.956]]);
const DIFFUSER = [[0,.205],[.40,.205],[.55,.225],[.66,.275],[.72,.34],[.69,.392],[.62,.398],[.55,.362],[.42,.356],[0,.356]];
const CAMERA = [[1.105,.731],[.91,.73],[.962,.69],[1.025,.69]];
const HANDLE = (z,y) => [[z+.09,y+.014],[z+.065,y-.011],[z-.092,y-.014],[z-.109,y-.005],[z-.095,y+.014]];
// Six wide asymmetric aero blades with narrow openings, as photographed in 075.
const wheel = { hub:'small', hubR:.057, nuts:5, dish:[.18,1.4],
  plates:[{ n:1, at:0, half:Math.PI, r:[.12,.98], k:'gloss', dx:-.04 }],
  strips:[{ n:6, k:'trim', dx:.001, dp:.019, rows:[[[.17,-.065],[.18,.04]],[[.40,-.19],[.43,.095]],[[.67,-.31],[.7,.17]],[[.91,-.43],[.97,.23]],[[.984,-.38],[.99,.19]]] }],
};
const shoulder = [[1.12,.81],[.6,.859],[0,.876],[-.65,.91],[-1.2,.93],[-1.82,.99]];
const sill = [[.85,.285],[.43,.31],[-.2,.338],[-.7,.36],[-1.03,.43]];
export default {
  wheel, caliper:'iron', plate:'dark', cab:['leather','trim'],
  o: { centerScreenOnly:true,
    fo:.8643, rw:.33435, wall:.0953, tw:.235, gc:.138, arch:.043, archP:2,
    yN:.68,yC:.965,cb:.4925,wl:.99,hh:.04,bf:.93,br:1.055,tail:1.02,ty:1.055,rq:1.12,ry:.10,
    led:.045,tum:.27,barrel:.09,gt:.075, crease:.73, tilt:.38, sharp:.075, hollow:.012, under:.018,
    fl:.025,fw:.23,tf:.025,tr:.045,bow:.18,rn:.083,rr:.06,rs:.07,rg:.13,wr:.08,ku:.065,kuR:.045,
    crown:.025,wbow:.10,bbow:.15, hc:.032, lip:.34, skyW:.61, skyZ:[-1.25,.40,.07], skyMat:'gloss',
    zDoor:.92,zBp:-.28,zRd:-1.08,dloEnd:.72,dloLean:-.95,doorY:.235,rail:.11,capT:.085,
    hoodIn:.075,hoodR:.06,hoodF:.115,
    dent:[{on:'rear',pts:[[-.31,.865],[.31,.865],[.30,.68],[-.30,.68]],d:.025,r:.08}],
    ridge:[
      // Crease from front wing through handles to rear shoulder and rising lower door fold.
      {at:shoulder,z:[1.2,.85,-1.72,-2.03],a:.009,up:.08,dn:.12},
      {at:sill.map(([z,y])=>[z,y-.045]),z:[.93,.72,-.8,-1.08],a:-.041,up:.12,dn:.10},
      {at:sill,z:[.94,.72,-.8,-1.14],a:.009,up:.10,dn:.08}
    ],
    crest:[
      {on:'top',at:[[2.07,.44],[1.82,.49],[1.48,.55],[1.12,.60]],u:[2.12,1.89,1.24,1.05],a:.012,in:.08,out:.13},
      {on:'front',at:[[.32,.30],[.51,.55],[.66,.77]],u:[.25,.35,.53,.65],a:-.020,in:.12,out:.17},
      {on:'rear',at:[[.37,.45],[.6,.51],[.76,.58]],u:[.30,.42,.64,.80],a:-.02,in:.17,out:.15},
    ],
    P:{
      top:[[2.29,.59],[2.18,.665],[2.04,.73],[1.83,.80],[1.56,.865],[1.25,.92],[.945,.965],[.25,.94],[-.5,.97],[-1.16,1.00],[-1.87,1.04],[-2.25,1.034],[-2.38,1.023],[-2.44,1.015]],
      nose:[[.18,-.09],[.25,-.035],[.345,-.008],[.44,0],[.53,-.005],[.615,-.045],[.68,-.13]],
      rear:[[.18,.18],[.30,.076],[.42,.017],[.52,0],[.67,.014],[.79,.025],[.90,.038],[1.02,.065],[1.14,.083],[1.35,.12]],
      plan:[[0,0],[.24,.002],[.43,.020],[.60,.075],[.73,.16],[.84,.28],[.93,.43],[1,.67]],
      planR:[[0,0],[.25,.001],[.47,.012],[.65,.055],[.78,.115],[.88,.22],[.96,.43],[1,.59]],
      roof:[[.19,1.407],[.04,1.43],[-.25,1.44],[-.52,1.426],[-.82,1.39],[-1.07,1.35],[-1.29,1.30]],
      ws:[[.965,.945],[1.045,.76],[1.14,.57],[1.25,.36],[1.34,.10],[1.40,-.045]],
      bs:[[1.055,-2.02],[1.12,-1.86],[1.19,-1.66],[1.26,-1.44],[1.32,-1.24]],
      bot:[[-2.44,.24],[-2.18,.225],[-1.9,.18],[-1.2,.148],[0,.138],[1.2,.142],[1.83,.168],[2.12,.208],[2.29,.24]],
      belt:[[.945,.933],[.64,.955],[.08,.966],[-.5,.981],[-1.02,1.01],[-1.57,1.045],[-1.88,1.055]],
      // From the windshield base up, the front door ends on the painted pillar (ws - .085); further forward it takes a strip of windshield with it.
      fe:[[.235,.865],[.43,.875],[.67,.88],[.86,.91],[.965,.86],[1.045,.675],[1.14,.485],[1.25,.275],[1.34,.015],[1.40,-.13]],
      bp:[[.235,-.28],[.65,-.28],[.95,-.31],[1.2,-.36],[1.41,-.39]],
      rd:[[.235,-.81],[.30,-.94],[.43,-1.08],[.6,-1.20],[.78,-1.30],[.99,-1.35],[1.08,-1.32],[1.25,-1.10],[1.38,-.92]],
    }
  },
  trim:{ fin:false, mir:true, mirror:'paint', handle:'none', rails:false, spoiler:false, belt:'plastic' },
  face:{none:1,intake:null,plateY:.41,fill:'gap'},
  back:{none:1,low:-1,plateY:.755},
  draw:[
    draw('front','lamp',HEAD), draw('front','plastic',INTAKE),
    draw('rear','tailSeg',TAILRED,{lod:1}),draw('rear','tail',TAIL),draw('rear','tail',[[.43,.33],[.63,.34],[.68,.36],[.45,.35]],{lod:1}),draw('rear','plastic',DIFFUSER),
    draw('side','gloss',CAMERA,{lod:1}),draw('side','plastic',HANDLE(-.146,.805),{lod:1}),draw('side','plastic',HANDLE(-1.111,.843),{lod:1}),
    seam('side',[[1.913,.704],[1.76,.658],[1.67,.625]]),
    seam('side',[[-2.00,.655],[-2.12,.682],[-2.24,.72]]),
  ],
  dressUp({H,U,S,Z,lod}) {
    const point = p => U.N(Z.pt('front',p));
    // Highland's outer rising L-shaped signature in a smoked lens, not the old large swept lamp.
    H.body.ribbon('frost',spread(DRL.map(p=>point(p).p),lod?9:30).map(p=>onto(U,p)),.006,.002);
    if(!lod) for(const p of [[.67,.714],[.735,.717],[.795,.72]]) bulb(H.body,point(p),.013,{deep:.022,k:'led'});
    // Body-coloured small mirror shell with a black mounting/underside.
    shellMirror(H.doorF,mirrorBox({x:[.77,1.045],y:[.97,1.087],z:[.55,.735],foot:[.74,.955,.655],k:'paint'}),lod);
    // Opaque frunk tub: keep the front mechanical/wheel area hidden when bonnet is open.
    if(!lod) {
      // Body-side headliner under the panoramic glass seam: a narrow inner roof edge,
      // not a panel across the door opening.
      const railPoint=(z,t)=>{const hi=S.glassW(z,S.roof(z)-.085)-.045;
        const x=.28+(hi-.28)*t;return [x,roofY(S,x,z)-.027,z];};
      for(let i=0;i<24;i++){const a=.12-i*.058,b=a-.058;
        H.body.face('roof',[railPoint(a,0),railPoint(b,0),railPoint(b,1),railPoint(a,1)],[0,-1,0]);}
      H.body.box('plastic',[.0,.255,1.58],[1.20,.025,.85],.015);
      H.body.box('plastic',[.56,.42,1.56],[.04,.35,.83],.012);
      H.body.box('plastic',[.0,.39,1.56],[1.12,.02,.86],.014);
      H.body.box('plastic',[0,.43,1.99],[1.12,.17,.035],.012);
      H.body.box('plastic',[.56,.54,1.50],[.20,.035,.72],.012);
      H.body.lathe('plastic',[[.38,.10],[.38,0],[.23,0]],24,[.61,.334,1.4375],{d:[1,0,0]},{arc:Math.PI,from:0});
    }
  }
};
