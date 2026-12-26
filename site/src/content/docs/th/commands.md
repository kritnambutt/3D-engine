---
title: คำสั่ง
description: สร้างหน้าคลัง ตรวจรถ และบันทึกเป็น GLB
---

คำสั่งเหล่านี้รันในสำเนาของ [repo 3D-engine](https://github.com/kritnambutt/3D-engine) ถ้าแค่ใช้คลังในโปรเจกต์ของตัวเอง ไม่ต้องใช้

```sh
git clone https://github.com/kritnambutt/3D-engine
cd 3D-engine
pnpm install
```

| คำสั่ง | ทำอะไร |
|---|---|
| `pnpm run build` | สร้างหน้าคลัง 3D `dist/index.html` และหน้าลองขับ `dist/test-drive.html` แต่ละหน้าเป็นไฟล์เดียว เปิดได้เลย |
| `pnpm run check` | ตรวจช่องประตู ห้องโดยสาร มุมมองคนขับ และการขับของรถทุกรุ่น แล้วตรวจสนามลองขับและตัวละคร ราว 1 ถึง 5 นาทีแล้วแต่เครื่อง |
| `pnpm run check:drive` | ตรวจเฉพาะการขับ ราว 30 ถึง 60 วินาที: 0–100 เบรก เข้าโค้ง ดริฟต์ เทียบกับตัวเลขที่เผยแพร่ แล้วตรวจเกียร์ พวงมาลัย และการเร่งต่อหลังดริฟต์หรือเบรกหนัก |
| `pnpm run check:course` | ตรวจเฉพาะสนาม ไม่ถึงหนึ่งนาที: คอมพิวเตอร์ขับทุกรุ่น รุ่นละสองรอบ ต้องไม่หลุดถนนและไม่ชนราว คนที่เหยียบจมโดยไม่มองทางแต่เปิดกันหลุดโค้งไว้ก็ต้องไม่หลุด Auto Pilot ต้องอยู่ในเลน แล้วจงใจดริฟต์ไปชนราว ต้องขับต่อได้ |
| `pnpm run check:characters` | ตรวจเฉพาะตัวละคร ราว 15 วินาที: ผิว เท้า มือ และเสื้อผ้าในทุกท่าและทุกคลิป |
| `pnpm run export:cars` | บันทึกรถตัวอย่างลง `export/vehicles/` |
| `pnpm run export:characters` | บันทึกตัวละครลง `export/characters/` พร้อมโครงกระดูก สีหน้า และท่าทาง |
| `pnpm run export:assets` | บันทึกชิ้นอื่นทั้งหมดลง `export/assets/` ต้องรัน `pnpm run build` ก่อน |

## บันทึกเป็น GLB

ถ้าต้องการชิ้นเดียว กดบันทึกใน[คลัง 3D](/th/library/) ได้เลย ไม่ต้องติดตั้งอะไร

ถ้าต้องการหลายชิ้น ใช้คำสั่ง export รถและชิ้นอื่นต้องมี [Playwright](https://playwright.dev/) กับ Chromium ส่วนตัวละครไม่ต้อง สำหรับรถระบุรุ่นได้:

```sh
node tools/export-cars.mjs toyota-hilux honda-civic
node tools/export-cars.mjs all
```

จะได้ `vehicles.json` ที่มีขนาดและค่าฟิสิกส์ของรถทั้ง 203 รุ่นด้วย

## แก้เว็บนี้

```sh
cd site
pnpm install
pnpm run dev
```

หน้าแอสเซต รถ ไฟล์รายละเอียดรถ และตัวละครภาษาไทยสร้างจาก `docs/*.md` ให้แก้ที่นั่น
