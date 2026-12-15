import { cpSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www', { recursive: true });
copyFileSync('index.html', 'www/index.html');
copyFileSync('manifest.json', 'www/manifest.json');
cpSync('static', 'www/static', { recursive: true });
console.log('Prepared bundled app assets in www/');
