// Renders the app icon set from one SVG mark.
//
//   node scripts/dev/make-icons.cjs                     writes assets/images/*.png and public/'s icons
//   node scripts/dev/make-icons.cjs --sheet=out.png     also writes a sheet of the icon at 180, 120, 60 and 29 px
//                                   [--old=dir]         ...next to the icon.png found in that folder (the previous one)
//
// The mark is "Paper cup", the app's own cup, the Pour tumbler: straight sides and a round base,
// open at the top with no lip or flange (a flange is what makes a cup read as a lab beaker), a
// raspberry pour and the level line on it, in filled shapes (thin outlines lose detail when
// small). The part above the fill is left as the tile shows through, so the cup reads as having
// room left, exactly as `vesselEmpty` does in the app. Flat colour only.
//
// Colours: oat paper and ink, the app's Light look, with the raspberry cup of Blossom, Butter and
// Raspberry night; on a dark ground (the dark splash) the walls and line are cream and the pour a
// lighter raspberry. app.json's adaptive-icon backgroundColor is covered by the background image.
/* global __dirname */
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, '..', '..', 'assets', 'images');
const PUBLIC = path.join(__dirname, '..', '..', 'public');
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; }));

const C = {
  oat: '#F7EFE3',
  ink: '#1F1A17',
  raspberry: '#D2386C',
  // On a dark ground: cream walls and line, a lighter raspberry pour.
  cream: '#F7EFE3',
  raspberryLight: '#E0517F',
};

// The cup on a 1024 canvas: 560 wide, 600 tall (y 230 to 830), a 200 px outer base radius,
// 60 px walls, the level line 44 px tall with its top at y 434.8, the pour under it (about 60%
// full, so the room left above it still shows). `scale` shrinks it about its own centre.
const CUP = { x0: 232, x1: 792, top: 230, bottom: 830, r: 200, wall: 60, line: 44, level: 434.8 };
const CENTRE = { x: 512, y: (CUP.top + CUP.bottom) / 2 };

function cupPaths(scale = 1, dy = 0) {
  const k = (v, c) => c + (v - c) * scale;
  const X = (v) => k(v, CENTRE.x);
  const Y = (v) => k(v, CENTRE.y) + dy;
  const { x0, x1, top, bottom, r, wall, line, level } = CUP;
  const R = r * scale;
  const ri = (r - wall) * scale;
  const inner = (from) =>
    `M${X(x0 + wall)},${from} V${Y(bottom - r)} A${ri},${ri} 0 0 0 ${X(x0 + r)},${Y(bottom - wall)} H${X(x1 - r)} A${ri},${ri} 0 0 0 ${X(x1 - wall)},${Y(bottom - r)} V${from} Z`;
  // The walls and base as one shape, open at the top: down the outside, round the base, up, then back down the
  // inside and round again (no seam across the opening).
  const walls =
    `M${X(x0)},${Y(top)} V${Y(bottom - r)} A${R},${R} 0 0 0 ${X(x0 + r)},${Y(bottom)} H${X(x1 - r)} A${R},${R} 0 0 0 ${X(x1)},${Y(bottom - r)} V${Y(top)} ` +
    `H${X(x1 - wall)} V${Y(bottom - r)} A${ri},${ri} 0 0 1 ${X(x1 - r)},${Y(bottom - wall)} H${X(x0 + r)} A${ri},${ri} 0 0 1 ${X(x0 + wall)},${Y(bottom - r)} V${Y(top)} Z`;
  return {
    // The walls and base as one ring: the outer shape less the inside (open at the top).
    walls,
    pour: inner(Y(level + line / 2)),
    line: { x: X(x0 + wall), y: Y(level), w: (x1 - x0 - 2 * wall) * scale, h: line * scale },
  };
}

function cup({ edge, line, fill, fillOpacity = 1, scale = 1, dy = 0 }) {
  const p = cupPaths(scale, dy);
  return `
  <path d="${p.walls}" fill="${edge}"/>
  <path d="${p.pour}" fill="${fill}" fill-opacity="${fillOpacity}"/>
  <rect x="${p.line.x}" y="${p.line.y}" width="${p.line.w}" height="${p.line.h}" fill="${line}"/>`;
}

const svg = (inner, { bg, radius = 0, size = 1024 } = {}) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${size}" height="${size}">
  ${bg ? `<rect width="1024" height="1024" rx="${radius}" fill="${bg}"/>` : ''}
  ${inner}
</svg>`;

// Raised by half the space the cup leaves under it, so the tile looks centred.
const LIFT = -18;
const paper = (o = {}) => cup({ edge: C.ink, line: C.ink, fill: C.raspberry, dy: LIFT, ...o });
const night = (o = {}) => cup({ edge: C.cream, line: C.cream, fill: C.raspberryLight, dy: LIFT, ...o });
// Android's adaptive layers: at 0.74 the whole cup, corners included (303 px from the centre at most), sits inside the 66 dp safe circle
// (the inner 66 of 108 dp: radius 313 px on 1024) and stands about 45% of the canvas, as Android asks.
const ADAPTIVE = 0.74;

const files = [
  { name: 'icon.png', size: 1024, html: svg(paper(), { bg: C.oat }) },
  { name: 'android-icon-foreground.png', size: 1024, html: svg(paper({ scale: ADAPTIVE })), transparent: true },
  { name: 'android-icon-background.png', size: 1024, html: svg('', { bg: C.oat }) },
  // Themed icons are tinted by the launcher from the alpha: walls and line whole, the pour at 45%, so "poured" survives.
  { name: 'android-icon-monochrome.png', size: 1024, html: svg(cup({ edge: '#FFFFFF', line: '#FFFFFF', fill: '#FFFFFF', fillOpacity: 0.45, scale: ADAPTIVE, dy: LIFT })), transparent: true },
  // The browser tab: the tile with round corners.
  { name: 'favicon.png', size: 96, html: svg(paper({ scale: 1.08 }), { bg: C.oat, radius: 220, size: 96 }), transparent: true },
  // The splash draws the cup alone on app.json's background (#F4EEE5 light, #121110 dark), 96 dp wide.
  // At 0.74 it also fits the circle Android 12 and later crop a splash icon to (two thirds of the image).
  { name: 'splash-icon.png', size: 512, html: svg(paper({ scale: ADAPTIVE }), { size: 512 }), transparent: true },
  { name: 'splash-icon-dark.png', size: 512, html: svg(night({ scale: ADAPTIVE }), { size: 512 }), transparent: true },
  // The web app's home-screen icons (public/): square tiles the system rounds.
  { name: 'apple-touch-icon.png', dir: PUBLIC, size: 180, html: svg(paper(), { bg: C.oat, size: 180 }) },
  { name: 'icon-192.png', dir: PUBLIC, size: 192, html: svg(paper(), { bg: C.oat, size: 192 }) },
  { name: 'icon-512.png', dir: PUBLIC, size: 512, html: svg(paper(), { bg: C.oat, size: 512 }) },
];

async function sheet(browser, out, oldDir) {
  const data = (f) => `data:image/png;base64,${fs.readFileSync(f).toString('base64')}`;
  const icons = [];
  if (oldDir && fs.existsSync(path.join(oldDir, 'icon.png'))) icons.push(['Before', data(path.join(oldDir, 'icon.png'))]);
  icons.push(['Now', data(path.join(OUT, 'icon.png'))]);
  const sizes = [180, 120, 60, 29];
  const group = ([label, src]) => `
    <div><div style="font:600 13px system-ui;margin-bottom:10px;opacity:.7">${label}</div>
    <div style="display:flex;align-items:flex-end;gap:16px">${sizes
      .map((s) => `<div style="text-align:center"><img src="${src}" width="${s}" height="${s}" style="display:block;border-radius:${Math.round(s * 0.225)}px"/><div style="font:11px system-ui;margin-top:6px;opacity:.6">${s}</div></div>`)
      .join('')}</div></div>`;
  const band = (bg, fg) => `<div style="background:${bg};color:${fg};padding:26px 30px;display:flex;gap:56px">${icons.map(group).join('')}</div>`;
  const splash = (name, bg, fg, label) => `
    <div style="background:${bg};color:${fg};width:200px;height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px">
      <img src="${data(path.join(OUT, name))}" width="96" height="96"/><div style="font:11px system-ui;opacity:.6">${label}</div></div>`;
  const mono = (bg, tint, label) => `
    <div style="text-align:center"><div style="width:96px;height:96px;border-radius:48px;background:${bg};overflow:hidden;position:relative">
      <div style="position:absolute;left:-24px;top:-24px;width:144px;height:144px;background:${tint};-webkit-mask:url(${data(path.join(OUT, 'android-icon-monochrome.png'))}) center/contain no-repeat"></div></div>
      <div style="font:11px system-ui;margin-top:6px;opacity:.6">${label}</div></div>`;
  const adaptive = (label, r) => `
    <div style="text-align:center"><div style="width:96px;height:96px;border-radius:${r};background:${C.oat};overflow:hidden;position:relative">
      <img src="${data(path.join(OUT, 'android-icon-foreground.png'))}" style="position:absolute;left:-24px;top:-24px;width:144px;height:144px"/></div>
      <div style="font:11px system-ui;margin-top:6px;opacity:.6">${label}</div></div>`;
  const page = await browser.newPage({ viewport: { width: 980, height: 600 }, deviceScaleFactor: 2 });
  await page.setContent(`<html><body style="margin:0;background:#8A8F98">
    ${band('#FFFFFF', '#111111')}${band('#000000', '#EEEEEE')}
    <div style="background:#E9EBEF;color:#111;padding:26px 30px;display:flex;gap:28px;align-items:flex-end">
      ${adaptive('Android, circle', '48px')}${adaptive('Android, squircle', '30px')}
      ${mono('#D7E3FF', '#001A41', 'Themed, light')}${mono('#2B3A55', '#D7E3FF', 'Themed, dark')}
      <div style="text-align:center"><img src="${data(path.join(OUT, 'favicon.png'))}" width="32" height="32" style="display:block;margin:0 auto"/><div style="font:11px system-ui;margin-top:6px;opacity:.6">Favicon 32</div></div>
      <div style="text-align:center"><img src="${data(path.join(OUT, 'favicon.png'))}" width="16" height="16" style="display:block;margin:0 auto"/><div style="font:11px system-ui;margin-top:6px;opacity:.6">16</div></div>
      ${splash('splash-icon.png', '#F4EEE5', '#211913', 'Splash, light')}${splash('splash-icon-dark.png', '#121110', '#F7EFE3', 'Splash, dark')}
    </div></body></html>`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
  console.log('wrote', out);
}

(async () => {
  const browser = await chromium.launch();
  for (const f of files) {
    const page = await browser.newPage({ viewport: { width: f.size, height: f.size }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0;background:transparent">${f.html}</body></html>`);
    await page.screenshot({ path: path.join(f.dir || OUT, f.name), omitBackground: !!f.transparent });
    await page.close();
    console.log('wrote', f.name);
  }
  if (args.sheet) await sheet(browser, path.resolve(String(args.sheet)), args.old ? path.resolve(String(args.old)) : null);
  await browser.close();
})();
