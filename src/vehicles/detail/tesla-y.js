// Thailand 2025 Model Y Juniper Premium AWD, 19-inch Crossflow 255/45R19; full glass roof.
// Dimensions: https://www.tesla.com/ownersmanual/modely/en_tw/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html
// Wheels: https://shop.tesla.com/product/model-y-19_-crossflow-wheel-and-winter-tire-package
// p = press views 024/025/046/047 (20-inch wheels in 025/046, same body):
// https://autolifethailand.tv/official-price-tesla-model-y-refresh-juniper-thailand-apr-2025/
// m = actual Thai 19-inch Long Range RWD showroom photos (same body and wheels):
// https://commons.wikimedia.org/wiki/File:2025_Tesla_Model_Y_Juniper_Long_Range_RWD.jpg
// https://commons.wikimedia.org/wiki/File:2025_Tesla_Model_Y_Juniper_Long_Range_RWD_(Rear).jpg
// Surface curves are approximate photo-proportioned measurements, not factory CAD.
import { hatch, bulb, shellMirror } from '../detail.js';

const FL = [[0,.719,"s"],[.2,.722,"s"],[.4,.739,"s"],[.6,.762,"s"],[.78,.787,"s"],[.94,.805,"s"],[1.06,.825,"s"],[1.08,.811,"s"],[.94,.781,"s"],[.78,.766,"s"],[.60,.741,"s"],[.4,.718,"s"],[.2,.700,"s"],[0,.697,"s"]];
const DL = [[0,.725,"s"],[.2,.728,"s"],[.4,.745,"s"],[.6,.768,"s"],[.78,.793,"s"],[.94,.811,"s"],[1.068,.831,"s"],[1.087,.805,"s"],[.94,.775,"s"],[.78,.760,"s"],[.60,.735,"s"],[.4,.712,"s"],[.2,.694,"s"],[0,.691,"s"]];
const HEAD = [[.588,.648],[.692,.672],[.811,.70],[2.046,.697,"z"],[2.048,.634,"z"],[2.159,.627,"z"],[.719,.605],[.652,.604]];
const AIR = [[0,.403],[.28,.403],[.49,.393],[.58,.377],[.64,.305],[.67,.247],[.52,.231],[.3,.228],[0,.23]];
const TRIM = [[0,.247,"s"],[.68,.254,"s"],[.90,.275,"s"],[1.20,.296,"s"],[1.46,.28,"s"],[1.46,.15,"s"],[0,.15,"s"]];
// rear indirect lamp: recessed wide dark housing, narrow upper red emitter and lower reflectors
const TAIL = [[0,1.135],[.37,1.135],[.59,1.135],[.73,1.132],[.79,1.10],[.79,1.047],[.70,1.058],[.61,1.062],[.32,1.068],[0,1.068]];
const EMIT = [[0,1.122],[.34,1.122],[.59,1.121],[.69,1.119],[.735,1.109],[.69,1.103],[.60,1.101],[.34,1.1],[0,1.10]];
const TFRAME = [[0,1.177],[.4,1.177],[.65,1.177],[.77,1.165],[-2.27,1.168,'z'],[-2.05,1.189,'z'],[-2.09,1.118,'z'],[-2.19,1.066,'z'],[-2.28,1.043,'z'],[.71,1.029],[.59,1.033],[.5,1.05],[0,1.05]];
const DIFF = [[0,.652],[.25,.645],[.52,.625],[.65,.604],[.76,.54],[.81,.45],[-2.23,.37,"z"],[-1.91,.32,"z"],[-1.88,.16,"z"],[0,.13]];
const RIM = [[0,.669],[.32,.665],[.53,.645],[.65,.624],[.76,.557],[.82,.47],[-2.22,.39,"z"],[-1.92,.334,"z"],[-1.93,.31,"z"],[-2.25,.366,"z"],[.81,.446],[.75,.53],[.63,.595],[.51,.619],[0,.64]];
const REFL = [[.58,.46],[.71,.47],[.77,.47],[.735,.445],[.60,.441]];
// p: side camera and pop-out door handles.
const CAMERA = [[1.18,.934],[1.04,.929],[1.08,.893],[1.13,.899]];
const WHEEL = { hub: 'small', hubR:.046, dish:[.76,1.25], barrel:'rimD',
  // 5 asymmetrical blade pairs with narrow channels and dark perimeter
  strips: [{ n:5, k:'rimM', dx:.006, dp:.013, rows:[[[.15,-.055],[.15,.055]],[[.36,-.12],[.32,.14]],[[.6,-.29],[.56,.29]],[[.85,-.29],[.80,.39]],[[.96,-.10],[.91,.35]]] },
    { n:5, k:'rimD', dx:.008, dp:.01, rows:[[[.20,-.055],[.20,.024]],[[.38,-.033],[.38,.037]],[[.62,.04],[.62,.10]],[[.85,.20],[.84,.26]]] }] };

// m: body-coloured mirror housing, dark lower mount. Published width including mirrors is 2.129 m.
const MIRROR = {x:[.84,1.0645], split:8, k:'paint', sweep:.02,
  sec:[[.765,1.119],[.774,1.18],[.757,1.205],[.723,1.22],[.670,1.224],[.615,1.22],[.586,1.20],[.580,1.168],[.580,1.119],[.591,1.10],[.620,1.092],[.677,1.092],[.724,1.099],[.753,1.11]],
  top:[[0,1.194],[.15,1.215],[.5,1.224],[.8,1.221],[1,1.195]],
  low:[[0,1.12],[.15,1.097],[.5,1.092],[.8,1.096],[1,1.118]],
  deep:[[0,.94],[.2,1],[.6,.98],[.85,.90],[1,.70]],
  foot:[[.76,1.092,.735,.07,.014],[.81,1.098,.715,.075,.019],[.86,1.103,.690,.073,.02],[.92,1.105,.66,.065,.018]], strip:['plastic',.002] };
const poly = (on,k,pts,lod) => ({on,k,pts,...(lod==null?{}:{lod})});
export default {
  wheel: WHEEL, privacy:true, plate:'dark', caliper:'iron', cab:['leather','trim'], dark:1,
  o: { centerScreenOnly:true,
    // Source: 889 front/1011 rear overhang; 167 mm unloaded clearance. Wheel radius from tyre size.
    fo:.8723, rw:.356, wall:.099, tw:.255, gc:.167, arch:.052, archY:[1.04,1.03], clad:.024, cladMat:'trim',
    yN:.80, yC:1.09, bf:1.07, br:1.24, ty:1.24, tail:1.255,
    cb:.395, wl:.80, hh:.07, rq:1.036, ry:.145,
    fl:.04, fw:.23, led:.064, tum:.36, barrel:.05, tilt:.42, crease:.83, sharp:.07, hollow:.009, under:.075,
    rn:.10, rr:.065, rs:.065, rg:.16, wr:.095, wbow:.12, bbow:.13, crown:.045, ku:.055, kuR:.025,
    tf:.015, tr:.022, bwin:.04, blow:1.247,
    zDoor:.845, zBp:-.24, zCp:-1.20, zRd:-1.17, blean:.035, doorY:.30, capT:.10, rail:.08, dloEnd:.90,
    skyZ:[-1.42,.33,.13], skyW:.66, skyMat:'gloss',
    hoodIn:[[1.08,.085],[1.60,.095],[2.1,.11],[2.31,.14]], hoodF:-.055,
    gate:{x:.70,y:.634,wide:9,z:[[.6,-2.02],[1.12,-2.02],[1.20,-1.90],[1.27,-1.68],[1.34,-1.43],[1.44,-1.39],[1.55,-1.39],[1.65,-1.39]],hinge:-1.40,r:.065},
    // Side upper shoulder and scalloped lower door plane; nose and tail creases are separated by trim.
    ridge:[{at:[[.91,.58],[.0,.50],[-.64,.51],[-1.08,.58]],low:[[.91,.32],[.0,.32],[-.64,.32],[-1.08,.36]],z:[1.09,.91,-.8,-1.15],out:-.033,e:.0015},
      {at:[[1.25,.96],[.68,.968],[-.31,1.02],[-1.3,1.09],[-1.85,1.12]],z:[1.5,1.15,-1.45,-2.13],a:.01,up:.07,dn:.11}],
    P:{
      top:[[2.32,.78],[2.18,.805],[1.94,.85],[1.60,.94],[1.28,1.03],[1.05,1.09],[.40,1.10],[-.35,1.13],[-1.30,1.18],[-2.02,1.23],[-2.36,1.252]],
      ws:[[1.09,1.05],[1.21,.90],[1.34,.70],[1.46,.47],[1.554,.25]],
      roof:[[.25,1.554],[.04,1.60],[-.27,1.624],[-.58,1.612],[-.89,1.57],[-1.15,1.532],[-1.42,1.479],[-1.72,1.397]],
      bs:[[1.24,-2.24],[1.29,-2.08],[1.35,-1.865],[1.40,-1.70],[1.479,-1.42]],
      belt:[[1.05,1.07],[.60,1.07],[.15,1.09],[-.48,1.13],[-1.02,1.18],[-1.5,1.24]],
      crease:[[2.1,.775],[1.55,.91],[.85,.99],[.1,1.01],[-.8,1.06],[-1.56,1.12],[-2.22,1.12]],
      nose:[[.167,-.17],[.24,-.07],[.35,-.016],[.5,0],[.63,-.027],[.75,-.014],[.80,-.04]],
      rear:[[.167,.20],[.30,.075],[.43,.025],[.59,0],[.82,.01],[1.04,.022],[1.15,.07],[1.255,.12]],
      plan:[[0,0],[.20,.005],[.43,.018],[.63,.042],[.79,.093],[.91,.19],[1,.37]],
      planR:[[0,0],[.35,.005],[.58,.022],[.77,.065],[.9,.135],[1,.28]],
      bot:[[-2.45,.20],[-2.06,.20],[-1.72,.18],[-1.06,.167],[.0,.167],[1.07,.167],[1.79,.18],[2.10,.195],[2.34,.24]],
      hood:[[0,.79],[.42,.80],[.68,.826],[.78,.86]],
    },
  },
  trim:{flush:1,handle:'none',fin:false,belt:false,spoiler:false,arch:'trim',mir:true},
  face:{none:1,intake:null,plateY:.49,fill:'grille'},
  back:{none:1,low:-1,plateY:.38,plateOn:'body'},
  draw:[
    {...poly('front','drl',FL),snap:true},{...poly('front','plastic',DL,1),snap:true},poly('front','lamp',HEAD),poly('front','trim',[[.84,.645],[2.048,.634,'z'],[2.066,.577,'z'],[2.092,.433,'z'],[2.143,.40,'z'],[.743,.36],[.79,.396],[2.08,.438,'z'],[2.03,.60,'z']],1),poly('front','grille',AIR),poly('front','trim',TRIM),
    {...poly('rear','glass',[[0,1.264],[.34,1.264],[.54,1.275],[.61,1.34],[.60,1.40],[.54,1.46],[.44,1.505],[0,1.51]]),as:'rear'},poly('rear','tailSeg',EMIT),poly('rear','tail',TAIL),poly('rear','gloss',TFRAME),poly('rear','tail',REFL),poly('rear','grey',RIM,1),poly('rear','plastic',DIFF),

    poly('side','gloss',CAMERA,1),
  ],
  dressUp({H,b,U,Z,lod}) {
    shellMirror(H.doorF,MIRROR,lod);
    // Recessed dark lower headlights and narrow DRL; add lens internals at full detail only.
    const at=(x,y)=>U.N(Z.pt('front',[x,y]));
    if (lod < 2) {
      for (const [part,z,y] of [['doorF',.01,.94],['doorR',-1.0,1.0]]) {
        const C=H[part];C.ribbon('gloss',[U.side(z,y),U.side(z-.11,y+.004),U.side(z-.165,y+.008)],.011,.002);
      }
    }
    if (!lod) {
      for(const [x,y] of [[.69,.637],[.77,.651]]) bulb(b,at(x,y),.015,{deep:.02,k:'lamp',rim:'gloss',n:8});
      hatch(b,'piano',at,AIR.map(([x,y])=>[x||-.01,y]),{dir:'h',pitch:.019,w:.0027,h:.003,lift:-.013});
      // Enclosed under-hood front cargo tub, EV has no exposed engine.
      b.face('trim',[[0,.32,1.08],[.53,.32,1.08],[.53,.32,2.05],[0,.32,2.05]],[0,1,0]);
      b.face('trim',[[.53,.32,1.08],[.53,.32,2.05],[.70,.78,2.05],[.70,.92,1.08]],[-1,0,0]);
    }
    // Body coloured tail lip, black roof panel integrated in the mesh.

    if(!lod) {
      const B=[[0,.255,-2.30],[.48,.255,-2.28],[.68,.32,-2.22]];
      b.pipe('trim',B,.007,6);
    }
  },
};
