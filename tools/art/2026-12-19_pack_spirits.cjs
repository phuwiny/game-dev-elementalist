// Run from the repo root with pngjs on NODE_PATH. Keep the approved sheets unchanged.
const fs = require('node:fs');
const { PNG } = require('pngjs');
const review = 'art/previews/2026-12-19_living_spirits_v4';
const root = 'public/assets/sprites/spirits';
const animations = require('../../public/assets/animations.json');
const load = file => PNG.sync.read(fs.readFileSync(file + '.png'));
const approved = ['idle', 'fly', 'brake', 'turn', 'reply', 'blink'];

function pack(atlas, names, subdir) {
  const path = subdir + 'spirits';
  const source = review + '/source/spirits/' + path;
  const legacy = load(source);
  const { frames: old, meta } = JSON.parse(fs.readFileSync(source + '.json'));
  const cells = [];
  for (const name of names) {
    const dir = name === 'burnil' ? 'art/previews/2026-12-19_burnil' : review;
    const sheet = load(dir + '/2026-12-19_' + name + '_sheet');
    let n = 0;
    for (const pose of [...approved, 'cast', 'surprise', 'worry', 'curious', 'cheer', 'icon']) {
      const key = name + '_' + pose;
      const count = pose === 'icon' ? 1 : animations[atlas + '_' + key].frames;
      for (let i = 0; i < count; ++i) {
        const label = pose === 'icon' ? key : key + '_' + String(i).padStart(3, '0');
        if (approved.includes(pose)) {
          cells.push([label, sheet, (n % 8) * 96, Math.floor(n / 8) * 96, 96]);
          n++;
        } else {
          const { x, y, w } = old[label].frame;
          cells.push([label, legacy, x, y, w]);
        }
      }
    }
    if (n !== (name === 'burnil' ? 44 : 56)) throw Error('Wrong sheet layout for ' + name);
  }
  const columns = 14;
  const size = { w: 2 + columns * 98, h: 2 + Math.ceil(cells.length / columns) * 98 };
  const out = new PNG({ width: size.w, height: size.h });
  const frames = {};
  cells.forEach(([key, image, sx, sy, side], i) => {
    const x = 2 + i % columns * 98, y = 2 + Math.floor(i / columns) * 98;
    // Nearest neighbour at pixel centres for legacy casts, reactions and icons.
    const sample = j => Math.floor((j + 0.5) * side / 96);
    for (let v = 0; v < 96; v++) {
      for (let u = 0; u < 96; u++) {
        const src = ((sy + sample(v)) * image.width + sx + sample(u)) * 4;
        out.data.writeUInt32LE(image.data.readUInt32LE(src), ((y + v) * size.w + x + u) * 4);
      }
    }
    const dims = { w: 96, h: 96 };
    frames[key] = {
      frame: { x, y, ...dims }, rotated: false, trimmed: false,
      spriteSourceSize: { x: 0, y: 0, ...dims }, sourceSize: dims, pivot: { x: 0.5, y: 0.5 },
    };
  });
  const base = root + '/' + path;
  fs.writeFileSync(base + '.png', PNG.sync.write(out));
  fs.writeFileSync(base + '.json', JSON.stringify({ frames, meta: { ...meta, size } }, null, 2) + '\n');
  console.log(atlas, cells.length, size);
}
pack('spirits', ['burnil', 'wata'], '');
pack('spirits_hd', ['valvaliz', 'eathy'], 'hd/');
