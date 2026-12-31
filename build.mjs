import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { packs } from './src/render/assets.js';

async function embedModel(name) {
  const glb = await readFile(`assets/${name}.glb`);
  if (
    glb.toString('ascii', 0, 4) !== 'glTF' ||
    glb.readUInt32LE(4) !== 2 ||
    glb.readUInt32LE(8) !== glb.length ||
    glb.toString('ascii', 16, 20) !== 'JSON'
  )
    throw Error(`Invalid Blender export: ${name}.glb`);
  const doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  if ([...doc.buffers, ...(doc.images ?? [])].some((entry) => entry.uri))
    throw Error(`Export ${name}.glb with embedded buffers and textures for standalone play`);
  const data = gzipSync(glb, { level: 9 }).toString('base64');
  return `<script type="application/octet-stream" id="${name}">${data}</script>`;
}

const [template, css, touch, models, bundle] = await Promise.all([
  readFile('src/template.html', 'utf8'),
  readFile('src/style.css', 'utf8'),
  readFile('src/touch.css', 'utf8'),
  Promise.all(packs.map(embedModel)),
  build({
    entryPoints: ['src/main.js'],
    format: 'esm',
    bundle: true,
    external: ['three', 'three/*'],
    target: 'es2022',
    write: false
  })
]);
const script = bundle.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = template
  .replace('<!-- STYLES -->', () => `<style>\n${css}${touch}</style>`)
  .replace('<!-- MODELS -->', () => models.join('\n    '))
  .replace('<!-- GAME -->', () => `<script type="module">\n${script}</script>`);
await writeFile('index.html', html);
