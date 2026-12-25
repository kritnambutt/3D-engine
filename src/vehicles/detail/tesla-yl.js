// Tesla Model Y L 2025/26 China Long Range AWD, six-seat, 19" Mecha covers.
// Dimensions/overhang/ground clearance: Tesla China Owner's Manual, Model Y L
// https://www.tesla.cn/ownersmanual/modely/en_cn/Owners_Manual.pdf#page=211
// Profile estimated from wheelbase-scaled side photographs and checked against the
// front/rear/wheel photographs in these two contemporary launch reports:
// https://carnewschina.com/2025/08/19/tesla-officially-launched-its-six-seater-model-y-l-in-china-priced-at-47120-usd/
// https://unwire.hk/2025/08/27/tesla-modelyl-china-launch/life-tech/auto/
// All geometry is original; no source images are bundled. Widthwise curves are estimates.
import { loft, seam, bulb, mm as M } from '../detail.js';

const poly = (on, k, pts, lod, as) => ({ on, k, pts: M(pts), ...(lod == null ? {} : { lod }), ...(as ? { as } : {}) });
const DLO = '1000,1095 885,1200 720,1345 535,1450 335,1525 120,1575 -180,1592 -430,1588 -660,1568 -895,1536 -1120,1489 -1360,1437 -1610,1365 -1810,1320 -1700,1250 -1500,1205 -1230,1170 -860,1150 -450,1120 -20,1101 560,1088';
const FRONT = '950,1113 815,1209 640,1352 455,1450 225,1538 -140,1573 -197,1130 360,1110';
const REAR = '-258,1135 -210,1571 -420,1567 -665,1547 -912,1514 -1140,1468 -1195,1182 -875,1169 -585,1152';
const QUARTER = '-1255,1193 -1205,1450 -1435,1397 -1751,1325 -1650,1274 -1490,1226';
const DRL = '0,756 320,755 520,768 675,795 702,807 765,831 1998,849z 1920,852z 1968,826z 760,801 685,774 520,744 320,735 0,736';
const DRLedge = '0,775 340,773 540,783 675,812 765,844 1920,863z 1840,858z 1940,818z 762,785 680,750 540,727 340,716 0,718';
const LAMP = '548,581 655,591 745,622 770,620 2070,625z 2000,572z 765,549 635,542 548,546';
const REARRED = '0,1103 280,1100 440,1100 610,1099 658,1094 682,1077 680,1041 610,1038 440,1037 280,1037 0,1038';
const REARMAIN = '0,1138 350,1137 590,1136 700,1132 740,1104 741,1022 655,1000 495,1010 440,1015 0,1015';
const REARSIDE = '-2410,1132z -2225,1132z -2115,1136z -2005,1142z -2045,1095z -2155,1032z -2220,1015z -2335,1017z -2410,1029z';
const BUMP = '0,578 310,581 535,579 636,559 690,490 734,410 770,342 830,342 2420,342z 2150,260z 1980,195z 1980,160z 0,160';
// Seven broad, angular Mecha cover spokes, dark graphite panels with a machined border.
const cap = [[[.22,-.16],[.22,.16]], [[.37,-.27],[.37,.27]], [[.52,-.30],[.52,.30]], [[.77,-.20],[.77,.20]], [[.96,-.19],[.96,.19]]];
const wheel = {
  hub: 'small', hubR: .05, pocket: [.033,.008], dish: [.87,1.5],
  plates: [{ n: 7, at: 0, half: Math.PI/7, r: [.14,.97], k:'trim', dx: -.001 }],
  strips: [
    { n:7, k:'rimF', dx:.006, dp:.018, rows:cap },
    { n:7, k:'rimM', dx:.01, dp:.021, rows:cap.map(([a,b]) => [[a[0],a[1]*.42],[b[0],b[1]*.42]]) },
  ],
};
export default {
  wheel, privacy:true, plate:'dark', cab:['leather','trim'], rows:3, caliper:'iron',
  o: { centerScreenOnly:true, captainMiddle:true,
    // 896 mm front and 1040 mm rear overhang. Source lists 255/45R19 front
    // and 275/45R19 rear; engine currently has a shared rolling radius/tread width.
    fo:.896/(4.976/4.7), rw:.35605, wall:.101, tw:.255, trackR:1.624, gc:.169,
    cb:.36, wl:.97, hh:.052, yN:.794, yC:1.082, rq:1.38, ry:.081, ty:1.23, tail:1.25,
    bf:1.087, br:1.185, arch:.047, archY:[1.03,1.045], archP:2.04,
    clad:.029, cladMat:'trim', fl:.029, fw:.36, led:.07, tum:.34, barrel:.055,
    gt:.055, crease:.79, tilt:.22, sharp:.052, hollow:.018, under:.095,
    tf:.065, tr:.05, rn:.112, rr:.095, rs:.10, rg:.09, wr:.045, ku:.028,
    crown:.030, wbow:.14, bbow:.065, rail:.055, skyW:.64, skyMat:'gloss',
    skyZ:[-1.30,.24,.14], doorY:.27, zDoor:1.02, zBp:-.237, zCp:-1.22, zRd:-1.24,
    hoodIn:.13, hoodF:.048, hoodR:.045, linerE:.02, dloEnd:.73, dloLean:-.55,
    lay:{ dx:.40, z2:-.56, z3:-1.48 }, // China left-hand drive; third-row position estimated.
    gate:{x:[[.56,.63],[.75,.68],[1.20,.70],[1.40,.66],[1.58,.61],[1.70,.58]],y:.59,wide:9,z:[[.59,-2.06],[1.10,-2.13],[1.23,-2.20],[1.39,-1.65],[1.53,-1.22],[1.60,-1.17],[1.70,-1.17]],hinge:-1.17},
    // Shoulder character line fades into rear haunch. Lower door sculpt and bonnet creases.
    ridge:[
      {at:[[1.05,.97],[.63,1.00],[0,1.04],[-.6,1.075],[-1.2,1.10],[-1.92,1.115]],z:[1.10,.74,-1.24,-2.02],a:.012,up:.07,dn:.08,p:1,cut:.004},
      {at:[[.94,.48],[.42,.47],[-.3,.50],[-.8,.54],[-1.15,.58]],z:[.95,.68,-.9,-1.22],a:.017,up:.07,dn:.09,p:1,cut:.004},
    ],
    crest:[{on:'top',at:[[1.26,.65],[1.55,.56],[1.82,.48],[2.04,.41],[2.26,.38]],u:[1.18,1.42,2.02,2.29],a:.008,in:.18,out:.06,p:1,cut:1}],
    P:{
      // Side-view coordinates read from the real car and scaled by the 3040 mm wheelbase.
      top:[[2.416,.738],[2.35,.79],[2.22,.823],[2.03,.865],[1.76,.927],[1.45,.982],[1.16,1.082],[.7,1.12],[0,1.13],[-.7,1.18],[-1.37,1.21],[-1.94,1.25],[-2.38,1.25],[-2.56,1.20]],
      ws:[[1.082,1.16],[1.19,.99],[1.31,.78],[1.42,.56],[1.52,.34],[1.616,.19]],
      roof:[[.19,1.616],[0,1.65],[-.25,1.668],[-.51,1.664],[-.79,1.647],[-1.08,1.61],[-1.18,1.587],[-1.65,1.47]],
      bs:[[1.185,-2.35],[1.25,-2.27],[1.32,-2.10],[1.4,-1.87],[1.48,-1.72],[1.587,-1.18]],
      nose:[[.17,-.22],[.25,-.06],[.37,-.023],[.5,0],[.65,-.01],[.735,-.022],[.794,-.073],[.85,-.20]],
      rear:[[.17,.31],[.25,.16],[.35,.045],[.53,.016],[.68,.01],[.82,0],[1,.023],[1.14,.075],[1.23,.085],[1.30,.12]],
      plan:[[0,0],[.18,.002],[.38,.02],[.56,.063],[.71,.12],[.84,.21],[.93,.33],[1,.58]],
      planR:[[0,0],[.20,.006],[.44,.025],[.63,.065],[.77,.13],[.90,.255],[1,.55]],
      belt:[[1.16,1.082],[.85,1.075],[.4,1.081],[0,1.098],[-.48,1.123],[-.94,1.151],[-1.4,1.181],[-1.9,1.28]],
      bot:[[-2.56,.37],[-2.42,.27],[-2.15,.22],[-1.9,.19],[-1.3,.217],[1.3,.217],[1.9,.192],[2.15,.22],[2.37,.26],[2.416,.31]],
    }
  },
  trim:{ flush:1, handle:'none', mirror:'paint', belt:false, fin:false, rails:false, spoiler:false, step:0 },
  face:{none:1,intake:null,plateY:.441,fill:'gap'},
  back:{none:1,low:-1,plateY:.395,plateOn:'body'},
  draw:[
    poly('side','glass',FRONT,1),poly('side','glassP',REAR,1),poly('side','glassP',QUARTER,1),
    poly('side','gloss',DLO,null,'dlo'),
    poly('front','frost',DRL),poly('front','gloss',DRLedge),
    poly('front','lamp',LAMP),poly('front','grille','0,365 370,365 535,387 600,383 633,330 579,285 400,267 0,267'),
    poly('front','trim','0,286 330,287 560,290 710,317 2160,324z 2070,292z 1980,255z 1980,145z 0,145'),
    poly('rear','tailSeg',REARRED),poly('rear','tail',REARMAIN),
    poly('rear','tailSeg','-2350,1103z -2175,1098z -2095,1110z -2155,1068z -2225,1044z -2340,1056z',1),
    poly('rear','gloss',REARSIDE),
    poly('rear','gloss','0,1146 350,1146 590,1144 700,1142 748,1108 766,1020 711,990 460,1006 0,1006'),
    poly('rear','rimD','0,1042 380,1042 452,1015 620,1002 675,1017 661,1038 450,1062 0,1062',0),
    poly('rear','tail','505,558 655,553 680,526 530,529',1),
    poly('rear','trim',BUMP),
    poly('side','trim','1810,303 1200,328 0,328 -1250,326 -1880,303 -1910,140 1850,140'),
    poly('side','gloss','1215,875 1153,850 1125,839 1095,859 1153,896 1223,900',1), // fender camera
    seam('side',M('-2000,1010 -1920,1014 -1900,1120 -2000,1140')),
  ],
  dressUp({b,H,U,Z,d,lod,line}){
    if(!lod) {
      for (const [x,y] of [[.62,.555],[.70,.574]]) bulb(b,U.front(x,y),.013,{deep:.015,k:'lamp',rim:'frost',n:8});
      b.box('trim',[.565,.765,1.67],[.38,.038,.66],.02);
      b.face('trim',[[0,.68,1.31],[.45,.68,1.31],[.45,.68,2.06],[0,.68,2.06]],[0,1,0]);
      b.face('trim',[[.45,.68,1.31],[.45,.765,1.31],[.45,.765,2.06],[.45,.68,2.06]],[-1,0,0]);
      // Original frunk liner hides the front suspension when the bonnet is raised.
      const T=[1.21,1.42,1.70,1.95,2.08,2.18,2.25];
      loft(b,'trim',T.map((z,i)=>{const x=[.58,.59,.59,.56,.48,.35,.09][i],X=Math.min(x+.1,.72), y=U.top(X,z).p[1]-.045; return [[x,.54,z],[x,y-.07,z],[X,y,z]];}),{c:[0,.58,1.7],cut:[1]});
      loft(b,'trim',T.map((z,i)=>{const inner=[.46,.45,.44,.43,.38,.29,.08][i],outer=[.72,.75,.75,.72,.65,.46,.14][i],y=U.top(outer,z).p[1]-.05;return [[inner,.56,z],[inner,y-.085,z],[outer,y,z]];}),{c:[0,.68,1.7],cut:[1]});
      b.face('trim',[[0,.54,1.21],[.58,.54,1.21],[.48,.54,2.08],[.09,.54,2.25],[0,.54,2.25]],[0,1,0]);
      b.face('trim',[[0,.54,2.25],[.09,.54,2.25],[.09,.68,2.25],[0,.68,2.25]],[0,0,-1]);
    }
    for(const [part,z,y] of [['doorF',.04,.977],['doorR',-1.02,1.028]]) {
      H[part].ribbon('gloss',line(lod?3:8,t=>U.side(z-.19*t,y+.008*t)),.012,.003);
    }
    // Model Y L's distinct low spoiler at the bottom edge of the rear screen.
    const R=line(lod?6:20,t=>{const x=t*.70,z=-2.34+.18*t*t,y=1.279-.02*t*t;
      const q=U.rear(x,y-.035).p;return [[x,q[1]+.008,q[2]+.018],[x,y,z],[x,y+.008,z-.042],[x,y-.006,z-.048],[x,q[1]-.012,q[2]]];
    });
    loft(H.gate,'gloss',R,{cut:[2,3],c:[0,1.23,-2.15]});
  },
};
