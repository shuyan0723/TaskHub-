import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const gameDir = path.join(root, 'src', 'main', 'resources', 'static', 'game');
const mirrorDir = path.join(root, 'frontend', 'public', 'game');
const storyDir = path.join(gameDir, 'story');
const voiceDir = path.join(gameDir, 'assets', 'audio', 'voice');
const bgmDir = path.join(gameDir, 'assets', 'audio', 'bgm');
const artDir = path.join(gameDir, 'assets', 'art');
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(storyDir, file), 'utf8'));
const readText = (file) => fs.readFileSync(file, 'utf8');
const sha256 = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const listMarkdown = (file) => fs.existsSync(file) ? readText(file) : '';

const EXPECTED = {
  chapters: 5,
  nodes: 27,
  choices: 81,
  clues: 27,
  deathEndings: 8,
  mainEndings: 4,
  chapterEnds: 3,
  art: 29,
  bgm: 2,
  voice: 117,
  introBeats: 8,
};

const checks = [];
const notes = [];
const check = (condition, message) => {
  checks.push({ condition: Boolean(condition), message });
  return Boolean(condition);
};

const manifest = readJson('index.json');
const endings = readJson('endings.json');
const clues = readJson('clues.json');
const voices = readJson('voices.json');
const resultVoices = readJson('result-voices.json');
const deathVoices = readJson('death-voices.json');
const mainJs = readText(path.join(gameDir, 'src', 'main.js'));

const nodeList = [];
const chapterList = [];
for (const info of manifest.chapters || []) {
  const chapter = readJson(info.file);
  chapterList.push({ info, chapter });
  for (const node of chapter.nodes || []) {
    nodeList.push({ ...node, chapterId: info.id || chapter.id });
  }
}
const nodes = Object.fromEntries(nodeList.map((node) => [node.id, node]));

// Story shape and image references.
check(manifest.chapters?.length === EXPECTED.chapters, `chapter count ${manifest.chapters?.length} !== ${EXPECTED.chapters}`);
check(nodeList.length === EXPECTED.nodes, `node count ${nodeList.length} !== ${EXPECTED.nodes}`);
check(Object.keys(clues).length === EXPECTED.clues, `clue count ${Object.keys(clues).length} !== ${EXPECTED.clues}`);
check(endings.death?.length === EXPECTED.deathEndings, `death ending count ${endings.death?.length} !== ${EXPECTED.deathEndings}`);
check(endings.main?.length === EXPECTED.mainEndings, `main ending count ${endings.main?.length} !== ${EXPECTED.mainEndings}`);
check(Object.keys(endings.chapterEnds || {}).length === EXPECTED.chapterEnds, `chapter end count ${Object.keys(endings.chapterEnds || {}).length} !== ${EXPECTED.chapterEnds}`);

const introStart = mainJs.indexOf('var INTRO_BEATS = [');
const introEnd = mainJs.indexOf('];', introStart);
assert.ok(introStart >= 0 && introEnd > introStart, 'INTRO_BEATS block not found in main.js');
const introBlock = mainJs.slice(introStart, introEnd);
const introBeats = [...introBlock.matchAll(/image: '([^']+)'/g)].map((match) => match[1]);
const introAudio = [...introBlock.matchAll(/audio: '([^']+)'/g)].map((match) => match[1]);
check(introAudio.length === EXPECTED.introBeats, `intro beat audio count ${introAudio.length} !== ${EXPECTED.introBeats}`);
check(introBeats.length === introAudio.length, 'intro image/audio count mismatch');

const imagesStart = mainJs.indexOf('var IMAGES = {');
const imagesEnd = mainJs.indexOf('};', imagesStart);
assert.ok(imagesStart >= 0 && imagesEnd > imagesStart, 'IMAGES block not found in main.js');
const imagesBlock = mainJs.slice(imagesStart, imagesEnd);
const imageMap = Object.fromEntries(
  [...imagesBlock.matchAll(/^\s{4}([A-Za-z0-9_]+): '\.\/assets\/art\/([^']+)'/gm)].map((match) => [match[1], match[2]])
);
const bgmFiles = [...mainJs.matchAll(/new Audio\(BGM_BASE \+ '([^']+)'\)/g)].map((match) => match[1]);

const artFiles = fs.readdirSync(artDir).filter((file) => fs.statSync(path.join(artDir, file)).isFile());
const voiceFiles = fs.readdirSync(voiceDir).filter((file) => fs.statSync(path.join(voiceDir, file)).isFile());
const bgmDirFiles = fs.readdirSync(bgmDir).filter((file) => fs.statSync(path.join(bgmDir, file)).isFile());
check(artFiles.length === EXPECTED.art, `art count ${artFiles.length} !== ${EXPECTED.art}`);
check(voiceFiles.length === EXPECTED.voice, `voice count ${voiceFiles.length} !== ${EXPECTED.voice}`);
check(bgmDirFiles.length === EXPECTED.bgm, `bgm count ${bgmDirFiles.length} !== ${EXPECTED.bgm}`);
check(bgmFiles.length === EXPECTED.bgm, `bgm reference count ${bgmFiles.length} !== ${EXPECTED.bgm}`);

for (const [key, file] of Object.entries(imageMap)) {
  check(artFiles.includes(file), `IMAGES key ${key} -> missing ${file}`);
}
for (const key of introBeats) {
  check(Boolean(imageMap[key]), `intro beat image key ${key} missing from IMAGES`);
}
for (const file of bgmFiles) {
  check(bgmDirFiles.includes(file), `missing BGM ${file}`);
}
for (const file of artFiles) {
  const bytes = fs.readFileSync(path.join(artDir, file));
  check(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff, `art ${file} is not a JPEG`);
  check(bytes.length > 1000, `art ${file} is too small (${bytes.length})`);
}
for (const file of voiceFiles) {
  const bytes = fs.readFileSync(path.join(voiceDir, file));
  const head = bytes.subarray(0, 3).toString('ascii');
  const hex = bytes.subarray(0, 2).toString('hex');
  check(head.startsWith('ID3') || ['fffb', 'fff3', 'fff2'].includes(hex), `voice ${file} has no MP3 signature`);
  check(bytes.length > 1000, `voice ${file} is too small (${bytes.length})`);
}

// Node image cards and voice cards.
for (const node of nodeList) {
  check(!node.background || Boolean(imageMap[node.background]), `node ${node.id}: unknown background key ${node.background}`);
  if (node.background && imageMap[node.background]) {
    check(artFiles.includes(imageMap[node.background]), `node ${node.id}: missing background file ${imageMap[node.background]}`);
  }
  if (node.portrait) {
    check(artFiles.includes(`${node.portrait}.jpg`), `node ${node.id}: missing portrait ${node.portrait}.jpg`);
  }
  check(typeof voices[node.id] === 'string' && voiceFiles.includes(voices[node.id]), `node ${node.id}: missing node voice`);
}

// Every choice has a usable result or death branch, with the matching voice map.
let choiceCount = 0;
const usedClues = new Set();
const expectedResultKeys = new Set();
const expectedDeathKeys = new Set();
const deathIds = new Set((endings.death || []).map((death) => death.id));
for (const node of nodeList) {
  check(Array.isArray(node.choices) && node.choices.length === 3, `node ${node.id}: expected 3 choices`);
  for (const choice of node.choices || []) {
    choiceCount += 1;
    check(Boolean(choice.id), `node ${node.id}: choice missing id`);
    check(Boolean(choice.text), `node ${node.id}${choice.id}: choice missing text`);
    if (choice.death) {
      check(deathIds.has(choice.death), `node ${node.id}${choice.id}: unknown death ${choice.death}`);
      expectedDeathKeys.add(choice.death);
    } else {
      check(Boolean(choice.result), `node ${node.id}${choice.id}: missing result text`);
      expectedResultKeys.add(`${node.id}.${choice.id}`);
    }
    for (const clueId of choice.effects?.clues || []) {
      check(Boolean(clues[clueId]), `node ${node.id}${choice.id}: unknown clue ${clueId}`);
      usedClues.add(clueId);
    }
  }
}
check(choiceCount === EXPECTED.choices, `choice count ${choiceCount} !== ${EXPECTED.choices}`);
check(expectedResultKeys.size === Object.keys(resultVoices).length, `result voice key count ${Object.keys(resultVoices).length} !== ${expectedResultKeys.size}`);
for (const key of expectedResultKeys) {
  const file = resultVoices[key];
  check(Boolean(file), `missing result voice key ${key}`);
  if (file) check(voiceFiles.includes(file), `result ${key}: missing file ${file}`);
}
for (const key of Object.keys(resultVoices)) check(expectedResultKeys.has(key), `unexpected result voice key ${key}`);
check(Object.keys(deathVoices).length === EXPECTED.deathEndings, `death voice key count ${Object.keys(deathVoices).length} !== ${EXPECTED.deathEndings}`);
for (const death of endings.death || []) {
  const file = deathVoices[death.id];
  check(Boolean(file), `missing death voice key ${death.id}`);
  if (file) check(voiceFiles.includes(file), `death ${death.id}: missing file ${file}`);
  check(typeof death.title === 'string' && death.title.length > 0, `death ${death.id}: missing title`);
  check(typeof death.text === 'string' && death.text.length > 0, `death ${death.id}: missing text`);
}
for (const key of Object.keys(deathVoices)) check(deathIds.has(key), `unexpected death voice key ${key}`);
for (const clueId of Object.keys(clues)) {
  const clue = clues[clueId];
  check(typeof clue?.tag === 'string' && clue.tag.length > 0, `clue ${clueId}: missing tag`);
  check(typeof clue?.title === 'string' && clue.title.length > 0, `clue ${clueId}: missing title`);
  check(typeof clue?.text === 'string' && clue.text.length > 0, `clue ${clueId}: missing text`);
  check(usedClues.has(clueId), `clue ${clueId}: not granted by any choice`);
}

// Intro, node, result, death and BGM sound files are all accounted for.
const mappedVoiceFiles = new Set([
  ...Object.values(voices),
  ...Object.values(resultVoices),
  ...Object.values(deathVoices),
  ...introAudio,
  'whisper.mp3',
]);
for (const file of voiceFiles) {
  check(mappedVoiceFiles.has(file), `voice file ${file} is not referenced by any mapping/intro`);
}
for (const file of mappedVoiceFiles) {
  check(voiceFiles.includes(file), `mapped voice file missing: ${file}`);
}

// Main endings and epilogues.
for (const ending of endings.main || []) {
  check(typeof ending.tag === 'string' && ending.tag.length > 0, `main ending ${ending.id}: missing tag`);
  check(typeof ending.title === 'string' && ending.title.length > 0, `main ending ${ending.id}: missing title`);
  check(Array.isArray(ending.text), `main ending ${ending.id}: epilogue is not an array`);
  check(Array.isArray(ending.text) && ending.text.length >= 4, `main ending ${ending.id}: epilogue has fewer than 4 paragraphs`);
  check(Array.isArray(ending.pages) && ending.pages.length >= 4, `main ending ${ending.id}: needs at least 4 ending pages`);
  if (Array.isArray(ending.pages)) {
    let flattened = [];
    for (const [index, page] of ending.pages.entries()) {
      check(typeof page.label === 'string' && page.label.length > 0, `main ending ${ending.id} page ${index + 1}: missing label`);
      check(typeof page.speaker === 'string' && page.speaker.length > 0, `main ending ${ending.id} page ${index + 1}: missing speaker`);
      check(Array.isArray(page.text) && page.text.length > 0, `main ending ${ending.id} page ${index + 1}: missing text`);
      if (Array.isArray(page.text)) flattened.push(...page.text);
    }
    check(
      Array.isArray(ending.text) && JSON.stringify(ending.text) === JSON.stringify(flattened),
      `main ending ${ending.id}: flat text does not match pages`
    );
  }
}
for (const [chapterId, chapterEnd] of Object.entries(endings.chapterEnds || {})) {
  check(typeof chapterEnd.title === 'string' && chapterEnd.title.length > 0, `chapter end ${chapterId}: missing title`);
  check(Array.isArray(chapterEnd.text) && chapterEnd.text.length > 0, `chapter end ${chapterId}: missing text`);
}
const finalNode = nodes.finale_04;
check(finalNode && Array.isArray(finalNode.text) && finalNode.text.length === 6, 'finale_04 should contain 6 truth paragraphs');
check(Boolean(finalNode && finalNode.text.join('').includes('小满')), 'finale_04 should reveal the substitute 小满');

// The readable script stays in sync with the data source.
const scriptDoc = listMarkdown(path.join(root, 'game', 'STORY_SCRIPT.md'));
check(Boolean(scriptDoc), 'game/STORY_SCRIPT.md is missing');
for (const node of nodeList) {
  check(scriptDoc.includes(node.title), `STORY_SCRIPT.md missing node title ${node.title}`);
}
for (const ending of endings.main || []) {
  check(scriptDoc.includes(ending.title), `STORY_SCRIPT.md missing ending title ${ending.title}`);
}
check(scriptDoc.includes('全书终'), 'STORY_SCRIPT.md missing 全书终');

// Frontend mirror must be byte-for-byte identical.
const walk = (dir, base = dir) => {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full, base));
    else files.push(path.relative(base, full).replace(/\\/g, '/'));
  }
  return files;
};
const gameFiles = walk(gameDir);
const mirrorFiles = walk(mirrorDir);
check(gameFiles.length === mirrorFiles.length, `mirror file count ${mirrorFiles.length} !== ${gameFiles.length}`);
for (const file of gameFiles) {
  const target = path.join(mirrorDir, file);
  if (!fs.existsSync(target)) {
    check(false, `mirror missing ${file}`);
  } else {
    check(sha256(path.join(gameDir, file)) === sha256(target), `mirror differs ${file}`);
  }
}
for (const file of mirrorFiles) {
  check(gameFiles.includes(file), `mirror has extra file ${file}`);
}

const failures = checks.filter((entry) => !entry.condition);
console.log(
  `assets test: ${checks.length - failures.length}/${checks.length} checks passed | ` +
  `nodes=${nodeList.length} choices=${choiceCount} clues=${Object.keys(clues).length} ` +
  `mainEndings=${endings.main?.length} deaths=${endings.death?.length} chapterEnds=${Object.keys(endings.chapterEnds || {}).length} ` +
  `images=${artFiles.length} voices=${voiceFiles.length} bgm=${bgmDirFiles.length} introBeats=${introAudio.length}`
);
if (notes.length) console.log(notes.join('\n'));
if (failures.length) {
  console.error(`assets test: ${failures.length} FAILED`);
  for (const failure of failures) console.error(` - ${failure.message}`);
  process.exit(1);
}
console.log('assets test passed');
