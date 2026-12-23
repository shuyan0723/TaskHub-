// 把后端 /game 静态产物同步到前端 public，供 Expo Web 同源加载。
// 原生端仍由 WebView 加载后端 src/main/resources/static/game。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(root, 'src', 'main', 'resources', 'static', 'game');
const target = path.join(root, 'frontend', 'public', 'game');

if (!fs.existsSync(source)) {
  console.error('game source not found:', source);
  process.exit(1);
}

fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.cpSync(source, target, { recursive: true });
console.log('synced game ->', target);
