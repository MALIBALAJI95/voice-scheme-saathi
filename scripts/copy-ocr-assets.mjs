import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const tessdataDir = path.join(root, 'public', 'tessdata');
const tesseractDir = path.join(root, 'public', 'tesseract');

fs.rmSync(tesseractDir, { recursive: true, force: true });
fs.mkdirSync(tessdataDir, { recursive: true });
fs.mkdirSync(tesseractDir, { recursive: true });

const engSrc = path.join(
  root,
  'node_modules',
  '@tesseract.js-data',
  'eng',
  '4.0.0_best_int',
  'eng.traineddata.gz'
);
if (fs.existsSync(engSrc)) {
  fs.copyFileSync(engSrc, path.join(tessdataDir, 'eng.traineddata.gz'));
}

const workerSrc = path.join(root, 'node_modules', 'tesseract.js', 'dist', 'worker.min.js');
if (fs.existsSync(workerSrc)) {
  fs.copyFileSync(workerSrc, path.join(tesseractDir, 'worker.min.js'));
}

const coreDir = path.join(root, 'node_modules', 'tesseract.js-core');
if (fs.existsSync(coreDir)) {
  for (const file of fs.readdirSync(coreDir)) {
    if (file.startsWith('tesseract-core') && file.endsWith('.wasm.js')) {
      fs.copyFileSync(path.join(coreDir, file), path.join(tesseractDir, file));
    }
  }
}

console.log('Copied local Tesseract worker, wasm.js cores, and eng.traineddata.gz into public/.');
