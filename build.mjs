import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const [template, css, touch, bundle] = await Promise.all([
  readFile('src/template.html', 'utf8'),
  readFile('src/style.css', 'utf8'),
  readFile('src/touch.css', 'utf8'),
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
  .replace('<!-- GAME -->', () => `<script type="module">\n${script}</script>`);
await writeFile('index.html', html);
