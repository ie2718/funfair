const { writeFileSync } = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');

const bundle = buildSync({
  absWorkingDir: __dirname,
  entryPoints: ['src/main.js'],
  outfile: path.join(__dirname, 'viewer.js'),
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  target: 'es2020',
  legalComments: 'eof',
});

writeFileSync(path.join(__dirname, 'viewer.js'), bundle.outputFiles[0].text.replace(/[ \t]+$/gm, ''));
