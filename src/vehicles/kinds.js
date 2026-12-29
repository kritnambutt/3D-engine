// รายชื่อชิ้นส่วนของรถและลำดับที่ประกอบ เป็นตารางล้วน ใช้ร่วมกันทั้งตัวแยกชิ้น (assembly.js) หน้าแยกชิ้น 3D และตารางในเว็บเอกสาร

// ---------- ขั้นการประกอบ ----------   ev race = ข้อความที่ต่างไปในรถไฟฟ้าและรถแข่ง
export const STEPS = [
  { id: 'under', th: 'ช่วงล่าง', en: 'Chassis', ths: 'เริ่มจากเฟรม แล้วใส่ปีกนก สปริง เบรก และล้อทีละมุม', ens: 'It starts with the frame. Arms, springs, brakes and wheels go on corner by corner.' },
  { id: 'power', th: 'เครื่องยนต์', en: 'Engine', ths: 'เครื่อง เกียร์ และเพลาเป็นคนละชิ้น วางลงบนเฟรม', ens: 'Engine, gearbox and shafts are separate pieces that sit on the frame.', ev: { th: 'แบตและมอเตอร์', en: 'Battery and motors', ths: 'รถไฟฟ้าใช้ก้อนแบตใต้พื้นกับมอเตอร์ที่เพลาแทนเครื่องยนต์', ens: 'An electric car has a battery under the floor and motors at the axles instead of an engine.' } },
  { id: 'cage', th: 'โครงเก๋ง', en: 'Body frame', ths: 'พื้นรถและโครงข้างขึ้นบนช่วงล่าง ด้านบนยังเปิดไว้ให้ใส่ห้องโดยสาร', ens: 'The floor and the two side frames go on top. The roof stays open so the cabin can go in.', race: { th: 'พื้นห้องขับ', en: 'Cockpit floor', ths: 'รถแข่งไม่มีเสาและคานแบบรถบ้าน เฟรมท่อรับแรงแทน เหลือแค่พื้นกับผนังห้องขับ', ens: 'A race car has no pillars or roof beams. The tube frame does that job, so only the cockpit floor goes in.' } },
  { id: 'cabin', th: 'ห้องโดยสาร', en: 'Cabin', ths: 'แผงหน้าปัด จอ คอนโซล คันเกียร์ พวงมาลัย และเบาะ ใส่ลงมาทีละชิ้น', ens: 'Dashboard, screens, console, gear selector, steering wheel and seats go in one by one.', race: { ths: 'มีเบาะเดียว พวงมาลัย และหน้าปัดเข็ม ไม่มีคอนโซล จอ หรือผ้าบุ', ens: 'One seat, a steering wheel and dials. No console, screens or trim.' } },
  { id: 'shell', th: 'ตัวถังและหลังคา', en: 'Body and roof', ths: 'หลังคามีสามชั้น ผ้าบุ คานเหล็ก และแผ่นนอก ประตูกับฝาทุกบานแยกจากตัวถัง', ens: 'The roof has three layers: headliner, steel beams and outer panel. Every door and lid is its own piece.', race: { ths: 'เปลือกตัวถัง หลังคา ประตู และฝาหน้า เป็นคนละชิ้น สีและแถบกลางรถเป็นเนื้อสีของชิ้นนั้น', ens: 'Shell, roof, doors and front lid are separate. The paint and centre stripe are part of each panel.' } },
  { id: 'fit', th: 'กระจก ไฟ ป้าย', en: 'Glass and lights', ths: 'ของที่ติดบนตัวถัง ถอดหรือเปลี่ยนได้โดยไม่แตะตัวถัง', ens: 'Everything mounted on the body. Each piece comes off without touching the body.' },
  { id: 'sticker', th: 'สติกเกอร์', en: 'Stickers', ths: 'แต่ละแผ่นลอยเหนือสีรถ 2 มม. และเกาะบานของตัวเอง เปลี่ยนลายได้โดยไม่แตะตัวถัง', ens: 'Each sticker sits 2 mm above the paint on its own panel, so the design can change without touching the body.' },
];

// ---------- ชนิดของชิ้น ----------
// near = ระยะที่ลอยออกมาตอนถึงขั้นของตัวเอง   far = ระยะตอนแยกทั้งคัน   [ข้าง (คูณ + ให้ซ้าย − ให้ขวา), ขึ้น, หน้า] เมตร   order = ลำดับที่ใส่ในขั้นนั้น 0 ถึง 1   file = ไฟล์ที่ปั้น
const kind = (step, th, en, file, near, far, order, ths, ens) => ({ step, th, en, file, near, far, order, ths, ens });
export const KINDS = {
  frame: kind('under', 'เฟรม', 'Frame', 'chassis.js', [0, 0, 0], [0, 0, 0], 0, 'คานหลักใต้ท้องรถ ทุกชิ้นในช่วงล่างยึดกับชิ้นนี้', 'The main beams under the car. The whole chassis mounts to them.'),
  arm: kind('under', 'ปีกนกและแขนยึด', 'Suspension arms', 'chassis.js', [.16, .02, 0], [.2, .02, 0], .1, 'คุมให้ล้อขยับขึ้นลงตรงแนว', 'Keep the wheel in line as it moves up and down.'),
  axle: kind('under', 'เพลาท้าย', 'Rear axle', 'chassis.js', [0, .05, -.62], [0, .05, -.8], .1, 'กระบะใช้เพลาแข็ง รถเล็กใช้คานบิด', 'A solid axle on pickups, a twist beam on small cars.'),
  antiroll: kind('under', 'เหล็กกันโคลง', 'Anti-roll bar', 'chassis.js', [0, .05, .62], [0, .05, .7], .15, 'โยงล้อซ้ายกับขวา ลดอาการเอียงตอนเข้าโค้ง', 'Links the left and right wheels so the car leans less in corners.'),
  rack: kind('under', 'แร็คพวงมาลัย', 'Steering rack', 'chassis.js', [0, .42, .2], [0, .3, .5], .2, 'ดันล้อหน้าไปซ้ายขวาตามพวงมาลัย', 'Pushes the front wheels left and right with the steering wheel.'),
  leaf: kind('under', 'แหนบ', 'Leaf springs', 'chassis.js', [.12, .46, 0], [.12, .4, 0], .2, 'แผ่นเหล็กโค้งที่กระบะใช้แทนสปริงขดด้านหลัง', 'Curved steel strips that pickups use at the back instead of coil springs.'),
  knuckle: kind('under', 'ดุมล้อ', 'Wheel hub', 'chassis.js', [.34, 0, 0], [.4, 0, 0], .25, 'จุดที่ล้อ เบรก และปีกนกมาเจอกัน', 'Where the wheel, brake and arms meet.'),
  damper: kind('under', 'โช้กอัพ', 'Shock absorber', 'chassis.js', [.1, .36, 0], [.14, .34, 0], .3, 'หยุดไม่ให้สปริงเด้งต่อ', 'Stops the spring from bouncing on.'),
  spring: kind('under', 'สปริง', 'Spring', 'chassis.js', [.1, .78, 0], [.14, .7, 0], .35, 'รับน้ำหนักรถและยืดหดตามพื้นถนน', 'Carries the weight of the car and moves with the road.'),
  disc: kind('under', 'จานเบรก', 'Brake disc', 'parts.js', [.6, 0, 0], [.72, 0, 0], .45, 'หมุนไปพร้อมล้อ', 'Turns with the wheel.'),
  caliper: kind('under', 'คาลิปเปอร์เบรก', 'Brake caliper', 'parts.js', [.62, .3, 0], [.74, .3, 0], .55, 'บีบจานเบรก อยู่กับที่ไม่หมุนตามล้อ', 'Grips the disc. It stays put while the wheel turns.'),
  rim: kind('under', 'ล้อแม็ก', 'Rim', 'parts.js', [1.62, 0, 0], [1.75, 0, 0], .85, 'ลายล้อเลือกด้วยค่า wheel ของรุ่น', 'The design is set by wheel in the model.'),
  tyre: kind('under', 'ยาง', 'Tyre', 'parts.js', [1.12, 0, 0], [1.22, 0, 0], .7, 'ขนาดตามยางของแต่ละรุ่น', 'Sized for each model.'),

  engine: kind('power', 'เครื่องยนต์', 'Engine', 'parts.js', [0, 1, .1], [0, .72, 1.1], .1, 'จำนวนสูบและทิศที่วางตามรุ่น', 'Cylinder count and layout follow the model.'),
  battery: kind('power', 'ก้อนแบตเตอรี่', 'Battery pack', 'parts.js', [0, .62, 0], [0, .42, 0], .1, 'แผ่นกว้างใต้พื้นรถ', 'A wide pack under the floor.'),
  motor: kind('power', 'มอเตอร์ไฟฟ้า', 'Electric motor', 'parts.js', [0, .7, 0], [0, .55, 0], .3, 'ขับล้อที่เพลาของตัวเอง', 'Drives the wheels at its own axle.'),
  gearbox: kind('power', 'ชุดเกียร์', 'Gearbox', 'parts.js', [0, .84, -.2], [0, .62, .45], .3, 'ต่อกับเครื่องยนต์ ส่งแรงไปที่เพลา', 'Joined to the engine. It sends power to the shafts.'),
  transfer: kind('power', 'ชุดแบ่งกำลังขับสี่', 'Transfer case', 'chassis.js', [0, .7, -.42], [0, .56, .1], .4, 'แบ่งแรงไปล้อหน้า มีเฉพาะรถขับสี่', 'Sends power to the front wheels too. Four-wheel drive only.'),
  hybrid: kind('power', 'แบตเตอรี่ไฮบริด', 'Hybrid battery', 'chassis.js', [0, .8, 0], [0, .6, 0], .5, 'แบตก้อนเล็กของรถไฮบริด', 'The small battery in a hybrid.'),
  diff: kind('power', 'เฟืองท้าย', 'Differential', 'parts.js', [0, .56, 0], [0, .42, 0], .5, 'ให้ล้อซ้ายกับขวาหมุนคนละความเร็วได้ตอนเลี้ยว', 'Lets the left and right wheels turn at different speeds in a corner.'),
  prop: kind('power', 'เพลากลาง', 'Propeller shaft', 'parts.js', [0, .44, 0], [0, .32, 0], .55, 'ส่งแรงจากเกียร์ไปที่เฟืองท้าย', 'Carries power from the gearbox to the differential.'),
  shaft: kind('power', 'เพลาขับ', 'Drive shafts', 'parts.js', [.3, .34, 0], [.3, .2, 0], .6, 'ส่งแรงไปที่ล้อแต่ละข้าง', 'Carry power out to each wheel.'),
  hv: kind('power', 'สายไฟแรงสูง', 'High-voltage cables', 'chassis.js', [0, 1.02, 0], [0, .72, 0], .6, 'สายสีส้มระหว่างแบตกับมอเตอร์', 'The orange cables between battery and motors.'),
  radiator: kind('power', 'หม้อน้ำ', 'Radiator', 'chassis.js', [0, .5, .55], [0, .5, 1.5], .7, 'อยู่หน้าสุด หลังกระจังหน้า', 'At the very front, behind the grille.'),
  exhaust: kind('power', 'ท่อไอเสีย', 'Exhaust', 'chassis.js', [-1.35, 0, 0], [-1.7, 0, -.5], .75, 'ท่อและหม้อพักใต้ท้องรถ', 'Pipe and silencer under the car.'),
  tank: kind('power', 'ถังน้ำมัน', 'Fuel tank', 'chassis.js', [1.35, .1, 0], [1.7, .1, -.5], .75, 'อยู่ระหว่างเพลาหน้ากับเพลาหลัง', 'Sits between the two axles.'),

  floor: kind('cage', 'พื้นรถและผนังกั้นห้องเครื่อง', 'Floor and firewall', 'cabin.js', [0, .85, 0], [0, .86, 0], .1, 'พื้น ผนังกั้นห้องเครื่อง และซุ้มล้อหลัง เป็นอ่างชิ้นเดียว', 'Floor, firewall and rear wheel arches in one tub.'),
  pillar: kind('cage', 'โครงข้างและเสา', 'Side frame and pillars', 'chassis.js', [.75, .85, 0], [1.15, .95, 0], .45, 'เสาและขอบประตูของรถหนึ่งข้าง', 'The pillars and door frame of one side.'),
  cross: kind('cage', 'คานขวางหน้า', 'Front cross beams', 'chassis.js', [0, 1.3, .25], [0, 1.15, .5], .7, 'ยึดโครงซ้ายกับขวาเข้าหากันที่หน้ารถ', 'Tie the two side frames together at the front.'),

  pedals: kind('cabin', 'แป้นเหยียบ', 'Pedals', 'cabin.js', [-.35, .95, 1.15], [0, .95, .9], .05, 'อยู่ใต้แผงหน้าปัดฝั่งคนขับ', 'Under the dashboard on the driver’s side.'),
  column: kind('cabin', 'แกนพวงมาลัย', 'Steering column', 'chassis.js', [-.1, 1.15, .85], [0, 1, .6], .1, 'ต่อจากพวงมาลัยลงไปที่แร็ค', 'Runs from the steering wheel down to the rack.'),
  dash: kind('cabin', 'แผงหน้าปัด', 'Dashboard', 'cabin.js', [0, 1.2, 1], [0, 1.2, .5], .2, 'ยาวเต็มความกว้างรถ จอทุกจอเป็นคนละชิ้น', 'Runs the full width of the car. Every screen is its own piece.'),
  cluster: kind('cabin', 'จอคนขับ', 'Driver display', 'cabin.js', [0, 1.62, .85], [0, 1.5, .28], .3, 'บอกความเร็วและเกียร์', 'Shows speed and gear.'),
  screen: kind('cabin', 'จอกลาง', 'Centre screen', 'cabin.js', [0, 1.62, .85], [0, 1.5, .28], .35, 'จอตรงกลางแผงหน้าปัด', 'The display in the middle of the dashboard.'),
  console: kind('cabin', 'คอนโซลกลาง', 'Centre console', 'cabin.js', [0, 1.12, .3], [0, 1.02, .05], .45, 'อยู่ระหว่างเบาะหน้าสองตัว', 'Between the two front seats.'),
  shifter: kind('cabin', 'คันเกียร์', 'Gear selector', 'cabin.js', [0, 1.45, .3], [0, 1.25, .05], .55, 'วางบนคอนโซลกลาง เป็นคนละชิ้นกับคอนโซล', 'Sits on the centre console as its own piece.'),
  seat3: kind('cabin', 'เบาะแถวสาม', 'Third row', 'parts.js', [.16, 1.2, -1.35], [.1, 1.1, -.7], .58, 'มีในรถเจ็ดที่นั่งขึ้นไป', 'In cars with seven seats or more.'),
  seatR: kind('cabin', 'เบาะหลัง', 'Rear seats', 'parts.js', [.16, 1.2, -.8], [.15, 1.1, -.4], .6, 'เบาะยาวเป็นชิ้นเดียว เบาะแยกที่นั่งเป็นคนละชิ้น', 'A bench is one piece. Separate chairs are separate pieces.'),
  seatF: kind('cabin', 'เบาะหน้า', 'Front seats', 'parts.js', [.42, 1.12, -.1], [.25, 1.1, -.15], .65, 'แต่ละตัวเป็นคนละชิ้น', 'Each seat is its own piece.'),
  shelf: kind('cabin', 'แผงหลังเบาะหลัง', 'Rear shelf', 'cabin.js', [0, 1.35, -1.3], [0, 1.1, -.9], .75, 'แผ่นราบใต้กระจกหลังของรถเก๋ง', 'The flat panel under the rear window of a saloon.'),
  steer: kind('cabin', 'พวงมาลัย', 'Steering wheel', 'parts.js', [-.25, 1.42, .5], [-.1, 1.32, 0], .85, 'หมุนตามอัตราทดจริงของรุ่น', 'Turns at the real steering ratio of the model.'),
  ceiling: kind('cabin', 'คอนโซลเพดาน', 'Ceiling console', 'lounge.js', [0, 1.45, .1], [0, 1.1, 0], .9, 'ไฟและปุ่มบนเพดานของรถตู้หรู', 'Lights and buttons on the ceiling of a luxury van.'),
  rearview: kind('cabin', 'กระจกมองหลัง', 'Rear-view mirror', 'cabin.js', [0, 1.42, .75], [0, 1, .3], .95, 'ติดใกล้ขอบบนของกระจกหน้า', 'Mounted near the top of the windscreen.'),

  shell: kind('shell', 'ตัวถัง', 'Body shell', 'skin.js', [0, 1.7, 0], [0, 2.35, 0], .1, 'กันชน แก้มข้าง และเสานอก เป็นผิวผืนเดียวกัน', 'Bumpers, wings and outer pillars are one continuous skin.'),
  bed: kind('shell', 'กระบะท้าย', 'Load bed', 'dress.js', [0, 2.2, -.2], [0, 2.85, -.4], .3, 'พื้นและผนังในของกระบะ', 'The floor and inner walls of the pickup bed.'),
  headliner: kind('shell', 'ผ้าบุหลังคาและเสา', 'Headliner and pillar trim', 'cabin.js', [0, 2.15, 0], [0, 2.8, 0], .35, 'ผ้าเพดานและพลาสติกหุ้มเสาด้านใน', 'Ceiling fabric and the inner pillar covers.'),
  bows: kind('shell', 'คานหลังคา', 'Roof beams', 'chassis.js', [0, 2.5, 0], [0, 3.1, 0], .45, 'คานเหล็กที่รับแผ่นหลังคา', 'The steel beams that carry the roof panel.'),
  roof: kind('shell', 'แผ่นหลังคา', 'Roof panel', 'skin.js', [0, 2.85, 0], [0, 3.45, 0], .55, 'ชั้นนอกสุดของหลังคา', 'The outermost layer of the roof.'),
  card: kind('shell', 'แผงประตูด้านใน', 'Door cards', 'dress.js', [.62, 1.7, 0], [.72, 2.35, 0], .7, 'ด้านในของประตู มีที่จับและที่พักแขน', 'The inside of the door, with its handle and armrest.'),
  door: kind('shell', 'ประตู', 'Doors', 'skin.js', [1, 1.7, 0], [1.2, 2.35, 0], .75, 'ผิวนอกและขอบประตู เปิดได้ทุกบาน', 'The outer skin and edges. Every door opens.'),
  hood: kind('shell', 'ฝากระโปรง', 'Bonnet', 'skin.js', [0, 2.05, .5], [0, 2.8, .7], .85, 'ฝาหน้ารถ เปิดยกขึ้นได้', 'The front lid. It lifts open.'),
  gate: kind('shell', 'ฝาท้าย', 'Tailgate', 'skin.js', [0, 1.85, -.75], [0, 2.45, -.95], .85, 'เปิดได้', 'It opens.'),

  windscreen: kind('fit', 'กระจกหน้า', 'Windscreen', 'skin.js', [0, .5, .35], [0, 3.35, .6], .1, 'กระจกบานที่ใสที่สุดของรถ', 'The clearest glass on the car.'),
  rearglass: kind('fit', 'กระจกหลัง', 'Rear window', 'skin.js', [0, .5, -.4], [0, 3.2, -1.1], .15, 'เข้มกว่ากระจกหน้า', 'Darker than the windscreen.'),
  sideglass: kind('fit', 'กระจกประตู', 'Door glass', 'skin.js', [.5, .3, 0], [1.55, 2.75, 0], .2, 'หนึ่งบานต่อหนึ่งประตู ขยับไปกับประตู', 'One pane per door. It moves with the door.'),
  quarter: kind('fit', 'กระจกบานเล็ก', 'Fixed side glass', 'skin.js', [.5, .3, 0], [.85, 2.75, 0], .2, 'บานที่เปิดไม่ได้ หลังประตูหรือข้างเสาหน้า', 'Fixed panes behind the doors or beside the front pillar.'),
  lamp: kind('fit', 'ไฟหน้า', 'Headlights', 'dress.js', [.22, .1, .5], [.35, 2.4, .9], .3, 'เลนส์ โคม และไฟเดย์ไลต์ รวมเป็นชุดเดียว', 'Lens, reflector and daytime light in one unit.'),
  tail: kind('fit', 'ไฟท้าย', 'Tail lights', 'dress.js', [.25, .1, -.5], [.35, 2.45, -1.4], .3, 'ไฟหรี่ ไฟเบรก และไฟเลี้ยวด้านหลัง รวมเป็นชุดเดียว', 'Tail, brake and rear indicator lights in one unit.'),
  stop: kind('fit', 'ไฟเบรกดวงที่สาม', 'High brake light', 'dress.js', [0, .3, -.4], [0, 2.9, -1.3], .35, 'ดวงกลางระหว่างไฟท้ายสองข้าง', 'The middle light between the two tail lights.'),
  grille: kind('fit', 'กระจังหน้าและช่องลม', 'Grille and intakes', 'dress.js', [0, 0, .62], [0, 2.3, 1.05], .4, 'ตะแกรงและช่องลมด้านหน้ารถ', 'The mesh and air openings at the front.'),
  trim: kind('fit', 'คิ้วและชิ้นตกแต่ง', 'Trim pieces', 'dress.js', [0, 0, 0], [0, 2.35, 0], .45, 'คิ้วล้อ แผงใต้กันชน และพลาสติกที่ติดทับผิวรถ', 'Arch trims, lower bumper panels and other pieces on top of the body.'),
  mirror: kind('fit', 'กระจกข้าง', 'Door mirrors', 'dress.js', [.7, .1, .12], [1.75, 2.45, .15], .5, 'ตัวเรือนและกระจก เป็นคนละชิ้นกับประตู', 'Housing and glass, separate from the door.'),
  handle: kind('fit', 'มือจับประตู', 'Door handles', 'dress.js', [.62, 0, 0], [1.6, 2.35, 0], .55, 'ติดอยู่บนประตู', 'Mounted on the door.'),
  wiper: kind('fit', 'ที่ปัดน้ำฝน', 'Wipers', 'dress.js', [0, .62, .72], [0, 3.35, .95], .6, 'ก้านและใบปัดที่ฐานกระจกหน้า', 'Arm and blade at the base of the windscreen.'),
  spoiler: kind('fit', 'สปอยเลอร์', 'Spoiler', 'dress.js', [0, .5, -.45], [0, 3.2, -1.3], .6, 'ปีกที่ขอบฝาท้ายหรือท้ายหลังคา', 'The wing on the boot edge or the back of the roof.'),
  rails: kind('fit', 'ราวหลังคา', 'Roof rails', 'dress.js', [.08, .5, 0], [.08, 3.85, 0], .6, 'ราวตามยาวสองข้างหลังคา', 'The bars along both sides of the roof.'),
  fin: kind('fit', 'เสาอากาศ', 'Antenna', 'dress.js', [0, .5, -.1], [0, 3.85, -.1], .65, 'ครีบเล็กท้ายหลังคา', 'The small fin at the back of the roof.'),
  sport: kind('fit', 'โรลบาร์', 'Sport bar', 'dress.js', [0, .7, -.2], [0, 3.6, -.4], .65, 'โครงท่อหลังเก๋งของกระบะ', 'The tube frame behind a pickup cab.'),
  step: kind('fit', 'บันไดข้าง', 'Side steps', 'dress.js', [.5, 0, 0], [1.5, 1.9, 0], .65, 'แผ่นเหยียบใต้ประตู', 'The steps under the doors.'),
  tip: kind('fit', 'ปลายท่อไอเสีย', 'Exhaust tips', 'dress.js', [0, 0, -.5], [0, 2.2, -1.4], .65, 'ปลายท่อที่เห็นจากท้ายรถ', 'The pipe ends you see from behind.'),
  plate: kind('fit', 'ป้ายทะเบียน', 'Licence plates', 'names.js', [0, 0, 1.02], [0, 2.3, 1.55], .8, 'ป้ายหน้ากับป้ายหลังเป็นคนละชิ้น เขียนชื่อรุ่นแทนเลขทะเบียน', 'Front and rear are separate pieces. They show the model name instead of a number.'),
  badge: kind('fit', 'ชื่อรุ่นบนตัวรถ', 'Badges', 'dress.js', [0, 0, .74], [0, 2.3, 1.17], .85, 'ตัวหนังสือนูนที่ติดบนผิวรถ ไม่ใช้โลโก้ยี่ห้อ', 'Raised letters on the body. No brand logos.'),

  // สติกเกอร์: near far ช่องแรก = ระยะที่ลอยออกจากบานที่เกาะอยู่ ตามทิศที่แปะ
  band: kind('sticker', 'แถบข้างรถ', 'Side stripe', 'livery.js', [.2, 0, 0], [.3, 0, 0], .1, 'ยาวตลอดข้างรถและขาดตรงร่องประตู ประตูจึงยังเปิดได้', 'Runs the length of the car and is cut at the door gaps, so the doors still open.'),
  team: kind('sticker', 'ชื่อทีม', 'Team name', 'livery.js', [.26, 0, 0], [.42, 0, 0], .25, 'แผ่นใสพิมพ์ตัวหนังสือ วางทับแถบข้างรถ', 'Printed on a clear sheet that lies over the side stripe.'),
  number: kind('sticker', 'เบอร์รถ', 'Race number', 'livery.js', [.42, 0, 0], [.52, 0, 0], .35, 'อยู่บนประตูสองข้าง ฝาหน้า และท้ายรถหรือหลังคา แก้เลขที่เดียวเปลี่ยนทุกแผ่น', 'On both doors, the front lid, and the tail or roof. Change the number once and every sticker follows.'),
  sponsor: kind('sticker', 'ป้ายผู้สนับสนุน', 'Sponsor patches', 'livery.js', [.3, 0, 0], [.4, 0, 0], .5, 'ตัวอย่างใช้คำทั่วไปแทนโลโก้จริง ใส่ภาพของตัวเองแทนได้ทุกแผ่น', 'The samples use plain words instead of real logos. Any of them can carry your own picture.'),
  driver: kind('sticker', 'ชื่อคนขับ', 'Driver name', 'livery.js', [.36, 0, 0], [.46, 0, 0], .65, 'แถบเล็กบนประตู', 'A small strip on the door.'),
  sunstrip: kind('sticker', 'แถบคาดกระจกหน้า', 'Windscreen strip', 'livery.js', [.24, 0, 0], [.3, 0, 0], .8, 'เกาะอยู่บนกระจก ไม่ใช่บนตัวถัง', 'It sits on the glass, not on the body.'),
  safety: kind('sticker', 'ป้ายความปลอดภัย', 'Safety marks', 'livery.js', [.28, 0, 0], [.36, 0, 0], .95, 'บอกจุดลากรถ จุดตัดไฟ และช่องเติมน้ำมันให้ทีมกู้ภัยเห็นทันที', 'Show a rescue crew the tow point, the electric cut-off and the fuel filler.'),
};

// ชื่อและคำอธิบายที่ต่างไปตามทรงรถ: bed boot = ฝาท้ายเป็นแบบไหน   ev race = รถไฟฟ้าและรถแข่ง
KINDS.gate.bed = { th: 'ฝาท้ายกระบะ', en: 'Tailgate' }; KINDS.gate.boot = { th: 'ฝากระโปรงท้าย', en: 'Boot lid' };
KINDS.diff.ev = { th: 'ชุดเฟืองขับ' };
KINDS.headliner.race = { th: 'ผิวด้านในของหลังคา', en: 'Inner roof skin', ths: 'รถแข่งไม่มีผ้าบุ เหลือแค่ผิวชั้นในบางๆ', ens: 'A race car has no fabric here, only a thin inner skin.' };
// a = ผลจาก assembly() หรือ { type, ev, lid }
const alter = (o, a) => ({ ...o, ...a?.ev && o.ev, ...a?.type === 'race' && o.race, ...o[a?.lid] });
export const nameOf = (kind, a, lang = 'th') => alter(KINDS[kind], a)[lang];
export const noteOf = (kind, a, lang = 'th') => alter(KINDS[kind], a)[lang + 's'];
export const stepOf = (id, a, lang = 'th') => { const o = alter(STEPS.find(s => s.id === id), a); return { id, name: o[lang], text: o[lang + 's'] }; };
