import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const gameDir = path.join(root, 'src', 'main', 'resources', 'static', 'game');
const demoRoot = path.join(gameDir, 'demos');
const mirrorDir = path.join(root, 'frontend', 'public', 'game');
const hallSource = fs.readFileSync(path.join(root, 'frontend', 'src', 'app', '(app)', 'game.tsx'), 'utf8');
const demos = ['linan', 'changye'];
const checks = [];
const check = (condition, message) => {
  checks.push(Boolean(condition));
  if (!condition) console.error('FAIL', message);
};
const existsFile = (file) => fs.existsSync(file) && fs.statSync(file).isFile();
const isJpeg = (file) => {
  const bytes = fs.readFileSync(file).subarray(0, 3);
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
};
const isMp3 = (file) => {
  const bytes = fs.readFileSync(file);
  const head = bytes.subarray(0, 3).toString('ascii');
  const hex = bytes.subarray(0, 2).toString('hex');
  return head.startsWith('ID3') || ['fffb', 'fff3', 'fff2'].includes(hex);
};
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const hallTitles = ['烬夜西苑', '临安夜审', '长夜客栈'];
const hallPaths = ['/index.html', '/demos/linan/index.html', '/demos/changye/index.html'];
const hallCovers = ['/assets/art/cg-dawn.jpg', '/assets/games/linan-cover.jpg', '/assets/games/changye-cover.jpg'];

for (const title of hallTitles) check(hallSource.includes(`title: '${title}'`), `大厅缺少标题 ${title}`);
for (const route of hallPaths) check(hallSource.includes(`path: '${route}'`), `大厅缺少入口 ${route}`);
for (const cover of hallCovers) check(hallSource.includes(`cover: '${cover}'`), `大厅缺少封面 ${cover}`);
for (const cover of hallCovers) {
  const file = cover.startsWith('/assets/') ? path.join(gameDir, cover.slice(1)) : path.join(root, cover);
  check(existsFile(file), `大厅封面文件缺失 ${file}`);
}
check(existsFile(path.join(gameDir, 'assets', 'art', 'study.jpg')), '游戏大厅背景 study.jpg 缺失');

let totalNodes = 0;
let totalChoices = 0;
let totalEndings = 0;
let totalClues = 0;
let totalVoiceFiles = 0;
const newImages = new Set();
const bgmFilesUsed = new Set();

for (const id of demos) {
  const dir = path.join(demoRoot, id);
  const story = JSON.parse(fs.readFileSync(path.join(dir, 'story.json'), 'utf8'));
  const page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  check(story.id === id, `${id}: story.id mismatch`);
  check(Boolean(story.title), `${id}: missing title`);
  check(Boolean(story.tagline), `${id}: missing tagline`);
  check(page.includes('../shared/demo.css'), `${id}: index.html missing shared css`);
  check(page.includes('../shared/demo.js'), `${id}: index.html missing shared js`);
  check(page.includes('data-story="./story.json"'), `${id}: index.html missing story link`);

  const nodeIds = new Set((story.nodes || []).map((node) => node.id));
  check(nodeIds.has(story.start), `${id}: start node missing`);
  check((story.nodes || []).length === 15, `${id}: expected 15 nodes`);
  check(Object.keys(story.endings || {}).length === 4, `${id}: expected 4 endings`);
  check((story.chapters || []).length === 5, `${id}: expected 5 chapters`);
  check(Object.keys(story.clues || {}).length === 8, `${id}: expected 8 clues`);
  check(story.badge === '完整版', `${id}: expected full-version badge`);

  const coverFile = path.resolve(dir, story.cover);
  check(existsFile(coverFile) && isJpeg(coverFile), `${id}: cover missing/invalid ${story.cover}`);
  newImages.add(path.relative(gameDir, coverFile).replace(/\\/g, '/'));
  const bgmFile = path.resolve(dir, story.bgm);
  check(existsFile(bgmFile) && isMp3(bgmFile), `${id}: bgm missing/invalid ${story.bgm}`);
  bgmFilesUsed.add(path.relative(gameDir, bgmFile).replace(/\\/g, '/'));

  const usedClues = new Set();
  const usedEndings = new Set();
  const voiceFiles = new Set();
  for (const node of story.nodes || []) {
    check(Boolean(node.title), `${id} ${node.id}: missing title`);
    check(Boolean(node.speaker), `${id} ${node.id}: missing speaker`);
    check(Array.isArray(node.text) && node.text.length > 0, `${id} ${node.id}: missing text`);
    check(Array.isArray(node.choices) && node.choices.length === 3, `${id} ${node.id}: expected 3 choices`);
    const imageFile = path.resolve(dir, node.image);
    check(existsFile(imageFile) && isJpeg(imageFile), `${id} ${node.id}: image missing/invalid ${node.image}`);
    newImages.add(path.relative(gameDir, imageFile).replace(/\\/g, '/'));
    const voiceFile = path.resolve(dir, node.voice);
    check(existsFile(voiceFile) && isMp3(voiceFile), `${id} ${node.id}: voice missing/invalid ${node.voice}`);
    voiceFiles.add(node.voice);

    for (const choice of node.choices || []) {
      check(Boolean(choice.id), `${id} ${node.id}: choice id missing`);
      check(Boolean(choice.text), `${id} ${node.id}${choice.id}: choice text missing`);
      for (const clue of choice.clues || []) {
        check(Boolean(story.clues?.[clue]), `${id} ${node.id}${choice.id}: unknown clue ${clue}`);
        usedClues.add(clue);
      }
      if (choice.ending) {
        usedEndings.add(choice.ending);
        check(Boolean(story.endings?.[choice.ending]), `${id} ${node.id}${choice.id}: unknown ending ${choice.ending}`);
        if (choice.fallback) {
          usedEndings.add(choice.fallback);
          check(Boolean(story.endings?.[choice.fallback]), `${id} ${node.id}${choice.id}: unknown fallback ${choice.fallback}`);
        }
        for (const clue of [...(choice.requiresAll || []), ...(choice.requiresAny || [])]) {
          check(Boolean(story.clues?.[clue]), `${id} ${node.id}${choice.id}: requirement references unknown clue ${clue}`);
        }
      } else {
        check(Boolean(choice.result), `${id} ${node.id}${choice.id}: result missing`);
        check(Boolean(choice.next) && nodeIds.has(choice.next), `${id} ${node.id}${choice.id}: next missing/invalid`);
        check(Boolean(choice.resultVoice), `${id} ${node.id}${choice.id}: resultVoice missing`);
        const resultVoiceFile = path.resolve(dir, choice.resultVoice);
        check(existsFile(resultVoiceFile) && isMp3(resultVoiceFile), `${id} ${node.id}${choice.id}: result voice missing/invalid ${choice.resultVoice}`);
        voiceFiles.add(choice.resultVoice);
      }
      totalChoices += 1;
    }
    totalNodes += 1;
  }

  for (const clueId of Object.keys(story.clues || {})) {
    check(usedClues.has(clueId), `${id}: clue ${clueId} is never granted`);
  }
  for (const endingId of Object.keys(story.endings || {})) {
    check(usedEndings.has(endingId), `${id}: ending ${endingId} is never referenced`);
    const ending = story.endings[endingId];
    check(Boolean(ending.title), `${id} ending ${endingId}: missing title`);
    check(Array.isArray(ending.text) && ending.text.length >= 2, `${id} ending ${endingId}: needs at least 2 paragraphs`);
  }
  for (const [clueId, clue] of Object.entries(story.clues || {})) {
    check(Boolean(clue.title), `${id} clue ${clueId}: missing title`);
    check(Boolean(clue.text), `${id} clue ${clueId}: missing text`);
  }
  totalEndings += Object.keys(story.endings || {}).length;
  totalClues += Object.keys(story.clues || {}).length;
  totalVoiceFiles += voiceFiles.size;

  const audioFiles = fs.readdirSync(path.join(dir, 'audio')).filter((file) => file.endsWith('.mp3'));
  check(audioFiles.length === voiceFiles.size, `${id}: audio directory count ${audioFiles.length} !== referenced ${voiceFiles.size}`);
}

check(newImages.size === 10, `new demo image count ${newImages.size} !== 10`);

for (const rel of newImages) {
  const file = path.join(gameDir, rel);
  const mirror = path.join(mirrorDir, rel);
  check(existsFile(file), `missing demo image ${rel}`);
  check(existsFile(mirror) && sha256(file) === sha256(mirror), `mirror mismatch ${rel}`);
}
for (const demo of demos) {
  for (const rel of fs.readdirSync(path.join(demoRoot, demo, 'audio'))) {
    const file = path.join(demoRoot, demo, 'audio', rel);
    const mirror = path.join(mirrorDir, 'demos', demo, 'audio', rel);
    check(existsFile(mirror) && sha256(file) === sha256(mirror), `mirror mismatch demos/${demo}/audio/${rel}`);
  }
  for (const file of ['index.html', 'story.json']) {
    const rel = path.join('demos', demo, file);
    const mirror = path.join(mirrorDir, rel);
    check(existsFile(mirror) && sha256(path.join(gameDir, rel)) === sha256(mirror), `mirror mismatch ${rel}`);
  }
}

console.log(
  `demos test: ${checks.filter(Boolean).length}/${checks.length} checks passed | ` +
  `demos=${demos.length} nodes=${totalNodes} choices=${totalChoices} endings=${totalEndings} clues=${totalClues} ` +
  `voiceFiles=${totalVoiceFiles} newImages=${newImages.size} bgm=${bgmFilesUsed.size}`
);
const failures = checks.filter((value) => !value).length;
if (failures) {
  console.error(`demos test: ${failures} FAILED`);
  process.exit(1);
}
console.log('demos test passed');
