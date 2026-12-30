# คลังแอสเซต

เปิด `dist/index.html` เพื่อดูทุกชิ้น หน้านี้สร้างจากโค้ดชุดเดียวกับที่แผนที่และเกมเรียกใช้ แก้ที่นี่แล้วทุกโปรเจกต์เปลี่ยนตามตอนสร้างครั้งถัดไป
เรียกจากโปรเจกต์อื่นด้วย `@kritnambutt/3d-engine-kit/assets/trees.js` (ตัด `src/` ออก)

## แนวคิด: ทุกอย่างประกอบเป็นชั้น เหมือนคน
| ชั้น | ในตึก | ในต้นไม้ | ในคน |
|---|---|---|---|
| `structure` โครงสร้าง | เสา คาน พื้น บันได | ลำต้น กิ่ง | กระดูก ท่าทาง |
| `skin` ผิว | ผนัง หน้าต่าง หลังคา | ใบ ดอก | ร่างกาย ใบหน้า สีหน้า |
| `dressing` ของตกแต่ง | ราว แอร์ ถังน้ำ ป้าย เก้าอี้ | | ผม เสื้อผ้า หมวก |

แต่ละชั้นเป็นกลุ่มแยกชื่อใน GLB จึงปิดหรือเปลี่ยนทีละชั้นใน Blender ได้

## ไฟล์
| ไฟล์ | มีอะไร | หยิบใช้ |
|---|---|---|
| `src/assets/trees.js` | ต้นไม้ 32 แบบ (`TREES`) รวมไม้ป่าทึบ 6 แบบ และเบิร์ชหน้าหนาวไม่มีใบ (`birch-bare`) | `tree('mango')`, ปลูกหลายต้น `forest([{id, x, y, z, s, a}])`, ผู้ชมเคลื่อนที่เร็ว `grove([...])` แล้วเรียก `update(x, z, ทิศที่มอง)` ต้นไกลใช้แบบเบาเอง ต้นเบาไม่ทอดเงา และเงาคมรอบรถใช้เฉพาะต้นที่ใกล้กว่า 100 เมตร  รายการต้นไม้ที่ส่งเข้ามาอ่านกลับได้ที่ `.list` |
| `src/assets/turf.js` | พรมหญ้าใบจริง | `carpet(geometry, { density: 9 })` ปักหญ้าลงบนเมชที่มีอยู่ เรียก `update(x, z)` เมื่อกล้องขยับ |
| `src/assets/buildings.js` | ตึก 8 แบบ (`STYLES`) | `building('shophouse', [[0,0],[16,0],[16,12],[0,12]], {floors: 4, seed: 3})` ผังเป็นเมตร รูปร่างใดก็ได้, หลายหลัง `town([...])` |
| `src/assets/props.js` | รถ ไฟ ป้าย ของริมทาง โครงสร้าง ของในอาคาร (`PROPS`) | `prop('bench')`, หลายชิ้น `scatter([{id, x, y, z, a, s, c}])` วางบนเนินใส่ `up: [x, y, z]` ทิศตั้งฉากกับพื้น ชิ้นนั้นจะเอียงตาม |
| `src/assets/home.js` | ของในห้องและอาคารราชการยุค 1920–50 สิบเจ็ดชิ้น (`HOME`) | `home('bed-iron', {color: 1})`, เปิดโคมไฟ `home('lamp-table', {on: 1})` |
| `src/assets/radios.js` | วิทยุยุค 1930–50 แปดแบบ (`RADIOS`) | `radio('radio-cathedral', {color, on, tune})` |
| `src/assets/toys.js` | ตุ๊กตาหกแบบ (`TOYS`) | `toy('doll-bear', {color: 1})` |
| `src/assets/rail.js` | ราง หินโรยทาง ตู้สินค้า และหัวรถจักรไอน้ำยุค 1920–40 (`RAIL`) | `track([[0, 0], [0, 40]])`, `rail('boxcar', {door: .8})` |
| `src/assets/camp.js` | ถังไฟ กองไฟ คบไฟ ตะเกียง เพิงพัก ที่นอนม้วน (`CAMP`) | `camp('fire-barrel')` |
| `src/assets/nature.js` | หิน ใบไม้ หญ้า 22 แบบ (`NATURE`) | `nature('fern')`, หลายชิ้น `strew([{id, x, y, z, a, s}])`, ทั้งทุ่ง `meadow({x, z, n, mix})` |
| `src/assets/skins.js` | ผิววัสดุ (`SKINS`) | `skin('plaza', {color: 0x888888})` ลายปูเป็นเมตร ไม่ต้องทำ UV |
| `src/assets/booth.js`, `src/assets/ledwall.js` | บูธงานแสดง: พื้น เวที จอ โครงไฟ และภาพบนจอ | `showroom(b, {n, r, look, cars}, z)` |
| `src/assets/wind.js` | ลม: ธง ป้ายผ้า ใบไม้ | ใส่ `Clay.cloth()` ตอนปั้น หรือ `cloth(s)`/`sway(s)` ในวัสดุ |
| `src/vehicles/` | รถ 203 รุ่น มอเตอร์ไซค์ 15 รุ่น รถยุค 1920–40 ห้าทรง | ดู `docs/vehicles.md` |
| `src/characters/` | ตัวละครมีโครงกระดูก เปลี่ยนชุด หน้าตา และอารมณ์ได้ | ดู `docs/characters.md` |
| `src/track/` | สนามลองขับ: แนวถนน ฉากข้างทาง คนขับคอมพิวเตอร์ | ดู `docs/vehicles.md` หัวข้อ "สนามลองขับ" |
| `src/track/street.js` `tunnel.js` `mountain.js` | เมืองจริง อุโมงค์ และถนนภูเขา พร้อมฝนกลางคืน | ดู `docs/scenes.md` |
| `src/track/dirt.js` `dirtroad.js` `rally.js` `wander.js` | ทางดินที่ยุบเป็นร่องล้อ ป่าแรลลี่ และถนนที่คิดเส้นเอง | ดู `docs/scenes.md` |
| `src/assets/shape.js` | เครื่องมือปั้นที่ไฟล์ในบ้าน วิทยุ ตุ๊กตา รถไฟ ค่ายพัก และธรรมชาติใช้ร่วมกัน | `Bag` เก็บชิ้นตามชั้น แล้ว `assemble(...)` |
| `src/struct.js`, `src/kit.js` | ก่ออาคารหลายชั้นพร้อมพื้นที่เดิน | `place(...)`, `kit({...})` |
| `src/look/` | แดด เงา ท้องฟ้า ลายผิว ไฟงานแสดง เงาสะท้อนบนพื้น | `real(...)`, `images(PHOTOS)` |
| `src/look/styles.js` | เลือกสไตล์ภาพทั้งฉาก แล้วปรับแยกรถ คน ตึก ต้นไม้ (`LOOKS`) | ดูหัวข้อ "สไตล์ภาพ" |
| `src/look/fire.js` | เปลวไฟ ควัน และไอน้ำ | `createFire({r, h})`, `createPlume({rise})` |
| `src/look/ink.js` | วาดฉากเป็นการ์ตูนลายเส้น (`INKS`) | ดูหัวข้อ "โหมดลายเส้น" |
| `src/assets/export.js` | แปลงเป็น GLB พร้อม UV และภาพผิว | `toGLB(group)` |

แกน: x ตะวันออก, y ขึ้น, z ใต้ หน่วยเมตร จุดวางอยู่ที่พื้นกลางชิ้น

<!-- page: trees | ต้นไม้และไม้พุ่ม 20 แบบที่พบบ่อยในไทย และไม้ป่าทึบ 6 แบบ ปลูกทีละต้นหรือทั้งป่า | flame-tree -->
## ต้นไม้
![ต้นไม้ทั้ง 20 แบบตามขนาดจริง คนด้านซ้ายสูงราว 1.7 เมตร](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/parts-trees.webp)

```js
import { tree, forest, grove } from '@kritnambutt/3d-engine-kit/assets/trees.js';
scene.add(tree('mango'));
scene.add(forest([{ id: 'coconut', x: 0, y: 0, z: 0, s: 1, a: 0 }, { id: 'banana', x: 6, y: 0, z: 2, s: .9, a: 1.2 }]));   // หลายต้น: ตำแหน่ง ขนาด มุมหัน
```
ชื่อใต้ภาพคือรหัสที่ใช้เรียก ความสูงวัดจากโมเดลที่ `s: 1`

- เกินสองสามต้นให้ใช้ `forest` เพราะวาดรวมกันทีเดียว เร็วกว่ามาก
- ผู้ชมที่เคลื่อนที่เร็ว เช่น คนขับรถ ใช้ `grove` กับรายการเดียวกัน แล้วเรียก `woods.update(x, z, yaw)` เมื่อผู้ชมขยับหรือหัน ต้นใกล้วาดเต็ม ต้นไกลใช้แบบเบา ต้นนอกจอไม่วาด `yaw` คือทิศที่มอง ใส่ `null` ถ้ามองรอบตัว

<!-- page: buildings | ตึก 8 แบบ ใช้กับผังรูปใดก็ได้และกี่ชั้นก็ได้ | shophouse -->
## ตึก
![ตึกทั้งแปดแบบ พร้อมจำนวนชั้นและความสูงของตัวอย่าง](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/parts-buildings.webp)

```js
import { building, town } from '@kritnambutt/3d-engine-kit/assets/buildings.js';
scene.add(building('shophouse', [[0, 0], [16, 0], [16, 12], [0, 12]], { floors: 4, seed: 3 }));   // ผังเป็นเมตร รูปใดก็ได้
scene.add(town([
  { style: 'office', p: [[0, 0], [30, 0], [30, 20], [0, 20]], floors: 12, seed: 1 },
  { style: 'house', p: [[40, 0], [50, 0], [50, 9], [40, 9]], floors: 2, seed: 2 },
]));
```
| แบบ | คืออะไร |
|---|---|
| `shophouse` | ห้องแถว 3 ถึง 5 ชั้น |
| `apartment` | อพาร์ตเมนต์มีระเบียง |
| `condo` | คอนโดสูง |
| `university` | อาคารเรียนมีครีบกันแดดแนวนอน |
| `office` | สำนักงานผนังกระจก |
| `hall` | โรงกีฬาหลังคาลอน |
| `retail` | ห้างค้าปลีกขนาดใหญ่ |
| `house` | บ้านสองชั้นหลังคากระเบื้อง |

`seed` เปลี่ยนรายละเอียดเล็กๆ เช่น กันสาด เลขเดิมได้ตึกเดิมเสมอ

<!-- page: props | ของริมทาง เสาไฟ ป้าย ของในอาคาร และชิ้นโครงสร้าง 59 ชิ้น | food-stall -->
## ของริมทางและของในอาคาร
![ของทั้ง 59 ชิ้น พร้อมรหัสและความสูง](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/parts-props.webp)

```js
import { prop, scatter } from '@kritnambutt/3d-engine-kit/assets/props.js';
scene.add(prop('bench'));
scene.add(scatter([{ id: 'cone', x: 0, z: 0 }, { id: 'plastic-chair', x: 4, z: 1, a: .6, c: 0xa31418 }]));
```
ชื่อใต้ภาพคือรหัสที่ใช้เรียก ใน `scatter` ใส่ `a` มุมหัน `s` ขนาด `c` สี และ `up: [x, y, z]` ทิศตั้งฉากกับพื้น ชิ้นนั้นจะเอียงตามเนิน

รถในชุดนี้เป็นแบบเบาสำหรับฉากหลัง รถที่เปิดประตูและขับได้อยู่ใน `docs/vehicles.md`

<!-- page: rooms | ของในบ้านและที่ทำการยุค 1920 ถึง 1950 วิทยุแปดแบบ และตุ๊กตาหกแบบ | radio-cathedral -->
## ห้องยุคเก่า วิทยุ และตุ๊กตา
![ห้องที่จัดด้วยของชุดนี้](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/assets-rooms.webp)

```js
import { home } from '@kritnambutt/3d-engine-kit/assets/home.js';
import { radio } from '@kritnambutt/3d-engine-kit/assets/radios.js';
const lamp = home('lamp-table', { on: 1 }), set = radio('radio-keys', { on: 1, tune: .4 });
lamp.userData.power(0);                       // ปิดไฟ ความสว่าง 0 ขึ้นไป
set.userData.tune(.7);                        // เลื่อนเข็มหน้าปัด 0 ถึง 1
```
- `color` เลือกชุดสีลำดับที่ 0 ขึ้นไป รายการอยู่ใน `colors` ของแต่ละแบบ
- โคมไฟและหน้าปัดเรืองแสงเองแต่ไม่ได้ส่องสว่างห้อง ให้วางไฟเพิ่มที่ `lamp.userData.lightAt`
- `shelf-wall` `curtain-pair` `clock-wall` `door-double` `window-sash` และ `lamp-goose` ด้านหลังอยู่ที่ z = 0 วางชิดผนังได้เลย ฟูกของ `bed-iron` สูง .46 ม. หัวเตียงอยู่ด้าน −z
- `lamp-hang` ยอดก้านอยู่ที่ y = .95 ยกขึ้นไปให้ยอดก้านชนเพดาน
- `clock-wall` ตั้งเวลาด้วย `home('clock-wall', { time: [10, 25] })` หรือ `clock.userData.time(10, 25)` ตอนหลัง
- `door-double` ไม่มีตัวหนังสือบนกระจกฝ้า ตำแหน่งกระจกสองบานอยู่ใน `door.userData.panes` เป็น `[x, y, z, กว้าง, สูง]` ใช้วางป้ายเอง

<!-- page: railway | ราง ตู้สินค้า หัวรถจักรไอน้ำ และค่ายพักพร้อมไฟที่ขยับได้ | loco-switcher -->
## รถไฟและค่ายพักยุค 1930
![รถไฟและค่ายพัก กลางวัน กลางคืน และสไตล์แฟ้มคดี](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/assets-rail.webp)

```js
import { rail, track } from '@kritnambutt/3d-engine-kit/assets/rail.js';
import { camp } from '@kritnambutt/3d-engine-kit/assets/camp.js';
import { flicker } from '@kritnambutt/3d-engine-kit/look/fire.js';
const way = track([[0, -40], [0, 10], [4, 30], [14, 50]]);   // จุด [x, z] หรือ [x, y, z]
const loco = rail('loco-switcher', { on: 1, steam: 1 }), box = rail('boxcar', { door: [.9, 0] });
const barrel = camp('fire-barrel');
scene.add(way, loco, box, barrel);
// ทุกเฟรม t เป็นวินาที s เป็นระยะบนรางหน่วยเมตร
way.userData.put(loco, s); way.userData.put(box, s - loco.userData.couple - box.userData.couple);
loco.userData.step(t); barrel.userData.step(t);
light.intensity = 20 * flicker(t);                            // PointLight วางที่ barrel.userData.lightAt
```
- `put(รถ, ระยะ)` วางรถบนราง หมุนแคร่ล้อตามโค้ง และหมุนล้อกับก้านสูบให้ตรงกับระยะที่วิ่ง ถ้าวางเองให้ยกรถขึ้น `TOP` (.485 ม.) แล้วเรียก `userData.roll(ระยะ)`
- ตู้สินค้าเข้าไปข้างในได้ พื้นอยู่ที่ `userData.floorY` (1.14 ม. จากผิวราง) เลื่อนประตูด้วย `userData.door(0–1, 1 หรือ -1)`
- หัวรถจักร: `power(0–1)` ไฟหน้าและไฟเตา `steam(0–1)` ไอน้ำ `wind(x, z)` ทิศที่ไอลอยไป
- หัวรถจักรใช้ขนาดของ USRA 0-6-0 ปี 1918 จาก [Wikipedia](https://en.wikipedia.org/wiki/USRA_0-6-0) เฉพาะความยาว กว้าง สูง ล้อขับ ช่วงล้อ และกระบอกสูบ ส่วนที่เหลือและตู้สินค้าเป็นค่าประมาณ ไม่มีชื่อหรือตราบริษัทรถไฟ
- `track` ปรับ `ballast` 0–1 (0 = หมอนวางบนดิน) และ `color` 0–2 (หินเทา ขี้เถ้า หินน้ำตาล) ราง 100 ม. ราว 8.5 แสนสามเหลี่ยม ฉากไกลให้ลด `ballast`
- ของที่มีไฟเรียก `step(t)` ทุกเฟรม เวลาเดียวกันได้ภาพเดียวกันเสมอ จึงเรนเดอร์คลิปทีละเฟรมได้ เปลวไฟคงสีส้มในสไตล์แฟ้มคดี หมึกหม่น และอนิเมะ ส่วนมังงะเป็นขาวเทา
- `shack` เดินเข้าได้ ช่องประตูกว้าง .8 ม. ไฟในเพิงวางที่ `lightAt` ส่วน `torch` จับที่ y = .2
- เปลว ควัน และไอน้ำไม่ติดไปกับไฟล์ GLB
- แก้แล้วรัน `pnpm run check:rail` ราวห้าวินาที

<!-- page: nature | หิน ใบไม้ หญ้า และพืชคลุมดิน 22 แบบ | rock-moss -->
## หิน ใบไม้ และหญ้า
![ทุ่งหญ้า หิน และใบไม้ร่วง](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/assets-nature.webp)

```js
import { nature, strew, meadow } from '@kritnambutt/3d-engine-kit/assets/nature.js';
scene.add(nature('rock-moss'));
scene.add(meadow({ x: [-9, 9], z: [-14, 2], n: 900, mix: { 'grass-tall': 5, 'grass-dry': 2 }, y: groundHeight, skip: onPath }));
```
- `y(x, z)` คืนความสูงพื้น `skip(x, z)` คืน `true` ตรงที่ไม่ให้มีหญ้า ไม่ใส่ `color` จะสุ่มสีให้ สนามหญ้าควรใส่ `color: 0` ไม่อย่างนั้นสีจะเป็นตาราง
- หญ้าโอนตามลมกลางเดียวกับธงและต้นไม้
- หญ้าสูง 1,500 กอกับสนามหญ้า 1,500 แผ่นเป็นหลายล้านสามเหลี่ยม ใช้กับฉากใกล้ ฉากกว้างให้ลด `n` หรือปูเฉพาะส่วนที่กล้องเห็น

ฉากกว้างหรือสนามยาวเป็นกิโลเมตรใช้พรมหญ้าแทน ใบหญ้าขึ้นแน่นใกล้กล้องแล้วบางลงจนเหลือแค่ผิวพื้น
```js
import { carpet } from '@kritnambutt/3d-engine-kit/assets/turf.js';
const turf = carpet(lawn.geometry, { density: 9, size: (x, z, y) => onPath(x, z) ? 0 : 1 }); // 1 = ตัดสั้น 3 = หญ้ายาว
scene.add(turf.root); turf.update(camera.position.x, camera.position.z);                       // เมื่อกล้องขยับ
```

<!-- page: surfaces | ผิววัสดุ 23 แบบ ลายเป็นเมตร ไม่ต้องทำ UV | rooftile -->
## ผิววัสดุ
![ผิวทั้ง 23 แบบบนลูกกลม พร้อมความกว้างของลายหนึ่งรอบ](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/parts-surfaces.webp)

ผิวหนึ่งชิ้นคือวัสดุของ Three.js ที่ลายมีขนาดเป็นเมตร ใส่กับรูปทรงใดก็ได้โดยไม่ต้องทำ UV
```js
import { skin } from '@kritnambutt/3d-engine-kit/assets/skins.js';
import { PHOTOS } from '@kritnambutt/3d-engine-kit/look/photos.js';
import { images } from '@kritnambutt/3d-engine-kit/look/surface.js';
images(PHOTOS);                                                // ครั้งเดียว ก่อนสร้างผิว
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), skin('plaza', { color: 0x888888 }));
floor.rotation.x = -Math.PI / 2;
```

<!-- page: styles | ดูฉากเดียวกันในทุกสไตล์ แล้วปรับแยกรถ คน ตึก และต้นไม้ -->
## สไตล์ภาพ (`src/look/styles.js`)
เลือกชื่อเดียวแล้วโมเดลทุกชิ้นในฉากเปลี่ยนหน้าตาพร้อมกัน ไม่ต้องแก้โมเดล ภาพข้างล่างใช้โมเดล ไฟ และมุมกล้องเดียวกันทุกภาพ

<!-- component: Looks -->
![ฉากเดียวกันสามฉากในห้าสไตล์: สมจริง แฟ้มคดี หมึกหม่นมีสี มังงะขาวดำ และอนิเมะเซล](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/styles-compare.webp)
<!-- /component -->

| ชื่อ | หน้าตา | เหมาะกับ |
|---|---|---|
| `real` | ภาพปกติของ engine ผิวและแสงจริง | แผนที่ เกม ภาพสินค้า |
| `case` | แฟ้มคดี: ลายเส้นวาดมือโทนน้ำตาล ขอบภาพปาดหมึก | คลิปเล่าคดี เรื่องย้อนยุค |
| `dread` | หมึกหม่นมีสี: เงาอมน้ำเงินเขียว หมอก และลำแสง | เรื่องสยองหรือระทึกขวัญ |
| `manga` | มังงะขาวดำ: หมึกดำบนกระดาษ แรเงาด้วยเส้นขีด | การ์ตูน ภาพนิ่ง |
| `anime` | อนิเมะเซล: สีแบนสองถึงสามชั้น เส้นขอบบาง หน้าคนสว่างเสมอ | เรื่องเบาๆ ฉากกลางวัน |

### ใช้และปรับแยกชนิด
ปรับแยกได้ว่ารถ คน ตึก ต้นไม้ หรือของอื่นจะเป็นแบบไหน
```js
import { createStyle } from '@kritnambutt/3d-engine-kit/look/styles.js';
const style = createStyle(renderer, 'case');              // real case dread manga anime
style.tune('car', { line: 1.6, color: 2, tone: 0 });      // เฉพาะรถ: เส้นหนา สีสด ไม่ย้อมน้ำตาล
style.tune(['building', 'plant'], { color: 0, tone: .9 }); // ตึกกับต้นไม้เป็นน้ำตาลเกือบล้วน
style.render(scene, camera, seconds);                     // แทน renderer.render ทุกเฟรม
```
| ปรับได้ | ช่วง | ผล |
|---|---|---|
| `line` | 0–2 | ความหนาเส้นขอบ เป็นตัวคูณ 1 = ตามสไตล์ |
| `hatch` | 0–2 | ความเข้มเส้นแรเงา เป็นตัวคูณ |
| `color` | 0–2 | ความสดของสี เป็นตัวคูณ (`manga` ไม่มีสีให้ปรับ) |
| `tone` | 0–1 | ย้อมเข้าหาโทนน้ำตาล 0 = สีจริง 1 = น้ำตาลล้วน เปลี่ยนสีที่ย้อมด้วย `style.set({ toneC: 0x86684a })` |

- **ชนิดของชิ้น:** `car` (รวมมอเตอร์ไซค์) `person` `building` `plant` `thing` ตัวสร้างใน engine บอกชนิดมาให้แล้ว ของที่ปั้นเองใส่ `group.userData.kind = 'car'` ไม่ใส่ถือเป็น `thing`
- **ฉากในคลิป:** ใส่หมอก เบลอ และระยะชัดด้วย `style.use('case', { fog: .03, dof: [4, 6] })` หรือ `style.set({...})` ค่าทั้งหมดอยู่ในหัวข้อถัดไป เรียก `style.cut()` ทุกครั้งที่ตัดฉาก
- **เก็บค่าไว้ใช้ต่อ:** `style.tunes` คือค่าที่ปรับทั้งหมด เก็บเป็น JSON แล้วส่งกลับด้วย `createStyle(renderer, 'case', { tunes })` ส่วน `style.reset('car')` คืนค่าเดิม
- หน้าคลังมีปุ่ม "สไตล์" ให้ลองทุกชิ้น จำค่าแยกตามชนิดไว้ในเบราว์เซอร์ และปิดหมอกกับขอบหมึกไว้ให้เห็นทั้งชิ้น
- เป็นภาพที่วาดตอนแสดงผล ไฟล์ GLB ที่บันทึกยังเป็นสีจริง การปรับแยกชนิดเพิ่มการวาดอีกหนึ่งรอบต่อเฟรม
- เพิ่มสไตล์หรือตัวสร้างใหม่แล้วรัน `pnpm run check:styles` แล้วเพิ่มชื่อใน `site/src/components/Looks.astro` กับ `tools/site-shots.mjs` และเรนเดอร์ภาพเทียบด้วย `pnpm run site:images`

![ฉากเดียวกันที่ปรับรถ คน ตึก แยกกัน](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/styles.webp)

<!-- page: ink | วาดทั้งฉากเป็นลายเส้น พร้อมหมอก ลำแสง ระยะชัด และภาพเบลอตามการเคลื่อนไหว -->
## โหมดลายเส้น (`src/look/ink.js`)
เปลี่ยนทั้งฉากเป็นการ์ตูนโดยไม่ต้องแก้โมเดล วัสดุ หรือไฟ เรียก `ink.render` แทน `renderer.render`
```js
import { createInk, INKS } from '@kritnambutt/3d-engine-kit/look/ink.js';
const ink = createInk(renderer, INKS.manga);
ink.render(scene, camera, seconds);           // ทุกเฟรม เวลาเป็นวินาที ใช้ทำเส้นสั่น
ink.set({ ...INKS.anime });                   // เปลี่ยนแบบหรือปรับค่าเมื่อไรก็ได้
```
| แบบ | หน้าตา |
|---|---|
| `manga` | หมึกดำบนกระดาษ แรเงาด้วยเส้นขีดที่เกาะผิว เงาดำทึบ และเส้นขาวในที่มืด |
| `dread` | หมึกสยองแบบมีสี: โทนหม่น เงาอมน้ำเงินเขียว หมอก และลำแสง |
| `case` | แฟ้มคดี: ลายเส้นวาดมือโทนน้ำตาล เงาน้ำตาลเข้ม กระดาษเหลืองเก่า ขอบปาดหมึก ใช้กับเรื่องเล่าคดีหรือยุคเก่า |
| `anime` | สีแบนสองถึงสามชั้น เส้นขอบบาง แสงฟุ้ง หน้าคนสว่างเสมอ และเงาบนผิว ผม ผ้า มีสีของตัวเอง |

- **แสงคือตัวแรเงา:** ฉากที่มีไฟดวงเดียวและแสงรอบข้างน้อยจะได้เงาดำจัดแบบมังงะสยอง ฉากที่สว่างเท่ากันทั้งห้องจะเกือบขาวล้วน ปรับช่วงด้วย `black` และ `white` (ความสว่างที่เป็นดำทึบและขาวล้วน)
- **สีเดียวในภาพขาวดำ:** `keep: [.45, .62]` เก็บเฉพาะสีที่สดเกินช่วงนี้ เพิ่ม `hue: [0, .05]` เพื่อเก็บแค่โทนเดียว เช่น แดง
- **เส้น:** `line` ความหนาเส้นขอบ `hatch` ความเข้มเส้นแรเงา `boil` จำนวนครั้งต่อวินาทีที่เส้นสั่น (0 = นิ่ง) `edge` ขอบภาพแบบปาดหมึก
- **จังหวะอนิเมะ:** `focus: [x, y, แรง]` เส้นพุ่งเข้าหาจุด `invert: 1` หรือ `2` เฟรมกระแทกขาวดำ `glow` แสงฟุ้ง
- **หน้าสว่างและสีเงา (เฉพาะ `anime`):** `face: 1` หน้าคนเป็นแผ่นสว่างเดียว ไม่มีเงาจมูกหรือเงาผมพาด ฉากมืดหน้าก็หรี่ลงทั้งแผ่น (0 = ปิด) `shade: { skin, hair, cloth, dark, gear }` สีของเงา แยกตามผิว ผม ผ้า ผ้าสีเข้ม และของแข็ง (`null` = เงาสีเดียวกันทั้งฉาก) คนที่ยืนในเงาตึกหน้าก็ยังสว่าง และเส้นในผมจางลงเองเมื่ออยู่ไกล ต้องใช้แพ็กเกจรุ่นที่ใหม่กว่า 0.6.0
- **บังคับรายชิ้น:** `mesh.userData.ink = 'paper'` ขาวเสมอแม้อยู่ในเงา เช่น หน้าต่างที่เปิดไฟ `'color'` เก็บสีจริง `'ink'` ดำทึบ เส้นบนหน้าตัวละครติดป้าย `'ink'` ให้แล้วใน `rig.js`
- **โมเดลของคุณเอง:** ตัวละครของ engine ติดป้ายหน้าและสีเงาให้แล้ว โมเดลอื่นใส่ `mesh.userData.shade = 'skin' | 'hair' | 'cloth' | 'gear'` และ `mesh.userData.face = 1` ที่ก้อนหน้าซึ่งหันไปทาง +z ถ้าหน้ากับคอเป็นก้อนเดียวกัน ดูวิธีที่หัวไฟล์ `look/bright.js` วงแสงบนผมคือ `HAIR_RING` ในไฟล์เดียวกัน
- วาดฉากซ้ำสองถึงสี่รอบต่อเฟรม จึงช้ากว่าปกติ ใส่ในฉากใหญ่แล้ววัดความลื่นก่อนใช้จริง

### หมอก แสง และเลนส์ (`src/look/lens.js`)
ใส่เพิ่มได้ทุกแบบผ่าน `ink.set({...})` ค่าที่ไม่ใส่คือปิด (`dread` เปิดหมอก ลำแสง และแสงฟุ้งมาให้แล้ว)

| ค่า | ผล |
|---|---|
| `fog: .05` | ความหนาของหมอกต่อเมตร `fogTop: 3` หมอกบางลงตามความสูง (0 = หนาเท่ากันหมด) `fogC` สีหมอก |
| `beam: 1` | ลำแสงในหมอกจากสปอตไลต์และหลอดไฟที่แรงสุด 6 ดวง สปอตไลต์ 3 ดวงแรกมีเงาคนและของตัดลำแสง และลำแสงมีสีตาม `light.map` เช่น กระจกสี ปิดหรือลดรายดวงด้วย `light.userData.beam = 0` |
| `dof: [ระยะ, 9]` | หน้าชัดหลังเบลอ ระยะเป็นเมตรหรือ `Vector3` ของจุดที่อยากให้ชัด ตัวหลังคือรัศมีเบลอมากสุดเป็นพิกเซลที่ความสูง 1080 |
| `blur: .6` | ภาพเบลอตามการเคลื่อนไหวของกล้อง ของ และแขนขาตัวละคร เลขคือสัดส่วนของเฟรมที่หน้ากล้องเปิด เรียก `ink.cut()` ทุกครั้งที่ตัดฉาก |
| `mute: .5` | ลดความสดของสี `cool` สีในเงา `high` สีส่วนสว่าง |
| `bend: .1` | เลนส์กว้างโค้งแบบกล้องวงจรปิด `tape: .8` ภาพจากเทป `hole: .9` ช่องกลมแบบตาแมว |

เคลื่อนไหวให้ลื่นต้องขยับทุกเฟรม เรียก `c.step(1 / 24)` ที่ 24 เฟรมต่อวินาที ถ้าขยับตัวละครทุกสองเฟรมจะเห็นเป็นภาพ stop motion

![ตัวละครเดียวกันในสามแบบ](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/ink-styles.webp)

![หน้าคนสี่คนในสไตล์อนิเมะ ก่อนและหลังทำให้หน้าสว่างเสมอ](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/characters-anime-light.webp)

![หน้าชัดหลังเบลอใต้เตียง แสงไฟฉายผ่านบานเกล็ด วิ่งในหมอก และแสงกระจกสี](https://raw.githubusercontent.com/kritnambutt/3D-engine/main/docs/images/ink-lens.webp)

<!-- page: assets -->
## เพิ่มชิ้นใหม่
- ต้นไม้ / ตึกแบบใหม่: เพิ่มหนึ่งบรรทัดในตาราง `TREES` หรือ `STYLES`
- ของชิ้นเล็ก: เพิ่มใน `PROPS` โดยปั้นด้วย `Clay` (`box`, `tube`, `quad`)
- ของในห้อง วิทยุ ตุ๊กตา รถไฟ ค่ายพัก ของธรรมชาติ: เพิ่มใน `HOME` `RADIOS` `TOYS` `RAIL` `CAMP` หรือ `NATURE` แต่ละแบบปั้นใน `make(b, ...)` แล้วใส่ชิ้นลงชั้นด้วย `b.put('structure' | 'skin' | 'dressing', วัสดุ, รูปทรง, x, y, z)` ชื่อ `id` ต้องไม่ซ้ำกับชิ้นใดในคลัง
- ผิวใหม่จาก Meshy: วาง zip ลงโฟลเดอร์ ตั้งชื่อไฟล์เป็นชื่อผิว แล้วรัน `python tools/skins.py <โฟลเดอร์>` จากนั้นเพิ่มใน `SKINS`
- รัน `pnpm run build` หน้าคลังจะมีชิ้นใหม่เอง แล้วรัน `node tools/assets.mjs` ถ้าต้องการไฟล์ GLB
- ผิว `alu` (แผ่นอะลูมิเนียมเงินมีร่องแผ่น) ใช้กับผนังเมทัลชีตของอิมแพ็ค ปรับขนาดแผ่นด้วย `joint: [กว้าง, สูง, ร่อง, ความต่างสีต่อแผ่น]` ผิวเป็นสองหน้า อย่าวางหน้าซ้อนกันพอดีเพราะจะกะพริบ
