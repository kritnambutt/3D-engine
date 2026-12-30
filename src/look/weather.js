// สภาพอากาศและเวลา: ตั้งท้องฟ้า แดด หมอก แสงรอบตัว ไฟเมือง และพื้นเปียก ทีเดียวพร้อมกัน
// const w = createWeather({ renderer, scene, sky, sun }); w.set('night-rain')   sun = createSun(...) หรือไม่มีก็ได้   ค่าที่ส่งเพิ่มใช้แทนค่าในตาราง เช่น w.set('day', { fog: [320, 2300] })
import * as THREE from 'three';
import { LIGHT } from './surface.js';
import { WET } from './wet.js';
import { CITY } from '../assets/facade.js';
import { WIND } from '../assets/wind.js';
import { skyEnv } from './sky.js';
import { SUN } from './light.js';
const { abs } = Math;
// night = ความมืดของฟ้า   cover = เมฆ   sun = แรงแดด   up side ground bounce = แสงรอบตัวจากบน ข้าง และพื้น   fog = [เริ่ม, มองไม่เห็น]   wet rain city = พื้นเปียก ฝนตก ไฟเมืองเปิด (0..1)   wind = แรงลมที่ใบไม้ หญ้า และธงรับ ไม่ใส่ = 1
// กลางคืนนอกเมือง: moon = เห็นพระจันทร์กับดาว 0..1 (sun คือแรงแสงจันทร์ tint = สีของแสง)   from = ทิศที่แสงมา ผู้สร้างฉากเป็นคนหันดวงไฟตาม   lamps = รถต้องเปิดไฟหน้า 0..1   haze = ละอองในอากาศที่ทำให้เห็นลำแสง (ดู beams ใน film.js)   dim = คูณความสว่างของฟ้า   snow = หิมะตก 0..1 (snowfall.js)   white = หิมะเกาะบนต้นไม้และของข้างทางแค่ไหน 0..1
export const WEATHER = {
  day: { night: 0, cover: .47, sun: SUN.E, up: [1.1, 1.2, 1.35], side: [.95, 1.05, 1.15], ground: [.42, .38, .32], bounce: 1, fogColor: [.485, .578, .658], fog: [160, 1300], expo: .95, wet: 0, rain: 0, city: 0 },
  // ฟ้าต่ำสะท้อนแสงเมือง หมอกฝนจางๆ
  'night-rain': { night: .93, cover: 1, sun: 0, up: [.115, .135, .19], side: [.085, .1, .145], ground: [.05, .05, .055], bounce: .5, fogColor: [.062, .072, .1], fog: [26, 620], expo: 1.12, wet: 1, rain: 1, city: 1 },
  // ฝนปรอยในป่า: ฟ้าครึ้มขาว ไม่มีเงาแดด หมอกจางระหว่างต้นไม้
  drizzle: { night: .12, cover: 1, sun: SUN.E * .1, up: [.86, .93, 1.02], side: [.66, .73, .78], ground: [.3, .27, .22], bounce: .9, fogColor: [.5, .555, .575], fog: [22, 430], expo: 1.02, wet: .9, rain: .3, city: 0 },
  // แดดบ่ายในป่าผลัดใบ: แสงอุ่น ฝุ่นลอยเป็นฝ้าสีทอง ลมแรง
  windy: { night: 0, cover: .3, sun: SUN.E * .92, up: [1.0, 1.06, 1.12], side: [1.0, .98, .92], ground: [.46, .36, .24], bounce: 1.15, fogColor: [.66, .60, .50], fog: [40, 720], expo: .96, wet: 0, rain: 0, city: 0, wind: 2.3 },
  // คืนพระจันทร์ในป่าผลัดใบ: ฟ้าใส เงาไม้จากแสงจันทร์สีฟ้าจาง ฝุ่นบางๆ ในลำไฟหน้า
  moonlight: { night: .95, cover: .36, sun: SUN.E * .085, tint: 0xa9c4ff, moon: 1, from: [-.52, .56, .64], up: [.075, .098, .16], side: [.052, .070, .115], ground: [.030, .032, .038], bounce: .5, fogColor: [.020, .028, .046], fog: [90, 900], expo: 1.2, wet: 0, rain: 0, city: 0, wind: 1.5, lamps: .72, haze: .2, dim: .6 },
  // คืนฝนปรอยมีหมอกในป่า: มืดสนิทนอกลำไฟ ไฟหน้าตัดหมอกเห็นถนนไกล เห็นลำไฟจางๆ เฉพาะของรถคันอื่น
  'mist-night': { night: .96, cover: 1, sun: 0, up: [.066, .082, .115], side: [.048, .060, .086], ground: [.030, .032, .035], bounce: .5, fogColor: [.012, .015, .020], fog: [60, 620], expo: 1.24, wet: .9, rain: .3, city: 0, lamps: 1.35, haze: .5, dim: .2 },
  // บ่ายฤดูหนาวในป่าสน: แดดอ่อนมาต่ำๆ เงายาว หมอกเย็นบางๆ พื้นขาวสะท้อนแสงขึ้นมา
  'snow-day': { night: 0, cover: .58, sun: SUN.E * .62, tint: 0xffdcb4, from: [-.62, .36, .5], up: [.62, .74, .96], side: [.56, .64, .80], ground: [.52, .57, .66], bounce: .95, fogColor: [.60, .66, .745], fog: [70, 1000], expo: .80, wet: 0, rain: 0, city: 0, wind: .6, snow: .12, white: 1 },
  // คืนหิมะตก: ฟ้าต่ำ เห็นลำต้นขาวในลำไฟหน้า เกล็ดหิมะพุ่งเข้าหารถ
  'snow-night': { night: .96, cover: 1, sun: 0, up: [.100, .122, .172], side: [.076, .094, .136], ground: [.062, .070, .088], bounce: .6, fogColor: [.024, .031, .045], fog: [45, 480], expo: 1.08, wet: 0, rain: 0, city: 0, wind: 1.2, lamps: .25, haze: .4, dim: .24, snow: .85, white: 1 },
  night: { night: .95, cover: .4, sun: 0, up: [.09, .11, .17], side: [.07, .085, .13], ground: [.05, .05, .055], bounce: .5, fogColor: [.045, .054, .082], fog: [60, 1100], expo: 1.12, wet: 0, rain: 0, city: 1 },
};
// shade(t, lift) = อยู่ใต้หลังคาลึกแค่ไหน (0 กลางแจ้ง .. 1 ในอุโมงค์): แสงฟ้า ภาพสะท้อนฟ้า หมอก และวงน้ำฝนหรี่ลงตาม   lift = คูณแสงฟ้าของช่วงนี้ (ที่ไม่มีไฟเมืองตาจะปรับเห็นแสงฟ้ามากขึ้น)
export function createWeather({ renderer, scene, sky, sun = null }) { const env = {}; let now = null, dim = 0, high = 1;
  return { get now() { return now; }, get env() { return env[now.name]; }, shade(t, lift = 1) { if (!now || lift === high && abs(t - dim) < .004 && (t || !dim)) return; dim = t; high = lift; const w = now, L = LIGHT, k = (1 - .95 * t) * lift, f = 1 - .8 * t; L.uSkyUp.value.setRGB(...w.up.map(v => v * k)); L.uSkySide.value.setRGB(...w.side.map(v => v * k)); L.uGround.value.setRGB(...w.ground.map(v => v * k)); scene.environmentIntensity = 1 - .85 * t; scene.fog.color.setRGB(...w.fogColor.map(v => v * f)); WET.uRainK.value = w.rain * (1 - t); }, set(name, more = {}) { dim = 0; high = 1; scene.environmentIntensity = 1; const w = now = { name, ...WEATHER[name], ...more }, u = sky.u, L = LIGHT; u.uNight.value = w.night; u.uCover.value = w.cover; u.uDisc.value = 1; if (u.uMoon) u.uMoon.value = w.moon || 0; if (u.uDim) u.uDim.value = w.dim ?? 1; if (sun) for (const l of [sun.far, sun.near]) { l.visible = w.sun > 0; l.intensity = w.sun; l.userData.day ??= l.color.getHex(); l.color.set(w.tint ?? l.userData.day); }
    L.uSkyUp.value.setRGB(...w.up); L.uSkySide.value.setRGB(...w.side); L.uGround.value.setRGB(...w.ground); L.uBounce.value = w.bounce; L.uSnow.value = w.white || 0; scene.fog ||= new THREE.Fog(0xffffff, 1, 2); scene.fog.color.setRGB(...w.fogColor); [scene.fog.near, scene.fog.far] = w.fog; renderer.toneMappingExposure = w.expo; WIND.value = w.wind ?? 1; WET.uWet.value = w.wet; WET.uRainK.value = w.rain; CITY.uCityNight.value = w.city; scene.environment = env[name] ||= skyEnv(renderer, sky); return w; } }; }
