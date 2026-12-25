import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storyDir = path.join(root, 'src', 'main', 'resources', 'static', 'game', 'story');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(storyDir, name), 'utf8'));

const manifest = readJson('index.json');
const clues = readJson('clues.json');
const endings = readJson('endings.json');
const voices = readJson(manifest.voicesFile || 'voices.json');
const resultVoices = readJson(manifest.resultVoicesFile || 'result-voices.json');
const deathVoices = readJson(manifest.deathVoicesFile || 'death-voices.json');
const voiceDir = path.join(root, 'src', 'main', 'resources', 'static', 'game', 'assets', 'audio', 'voice');
const nodes = {};
const chapterByNode = {};
const finalChapters = [];
const errors = [];
const deathIds = new Set((endings.death || []).map((item) => item.id));
const usedDeaths = new Set();

for (const info of manifest.chapters || []) {
  const chapter = readJson(info.file);
  if (info.final || chapter.final) {
    finalChapters.push(info.id || chapter.id);
  }
  for (const node of chapter.nodes || []) {
    if (nodes[node.id]) {
      errors.push(`${node.id}: duplicate node id in ${info.file}`);
    }
    nodes[node.id] = node;
    chapterByNode[node.id] = info.id || chapter.id;
  }
}

for (const [id, node] of Object.entries(nodes)) {
  if (!Array.isArray(node.text) || node.text.length === 0) {
    errors.push(`${id}: missing text`);
  }
  if (!Array.isArray(node.choices) || node.choices.length !== 3) {
    errors.push(`${id}: must have exactly 3 choices`);
    continue;
  }
  const characterNode = Boolean(node.portrait) && node.speaker && node.speaker !== '旁白';
  const voiceFile = voices[id];
  if (!voiceFile) {
    if (characterNode) {
      errors.push(`${id}: missing character voice`);
    }
  } else if (!fs.existsSync(path.join(voiceDir, voiceFile))) {
    errors.push(`${id}: voice file not found ${voiceFile}`);
  }
  for (const [index, choice] of node.choices.entries()) {
    if (!choice.text) {
      errors.push(`${id}#${index + 1}: missing choice text`);
    }
    if (choice.death) {
      usedDeaths.add(choice.death);
      if (!deathIds.has(choice.death)) {
        errors.push(`${id}#${index + 1}: unknown death ending ${choice.death}`);
      }
    } else if (choice.next === '__chapter_end__') {
      const isFinal = finalChapters.includes(chapterByNode[id]);
      if (!isFinal && (!endings.chapterEnds || !endings.chapterEnds[chapterByNode[id]])) {
        errors.push(`${id}#${index + 1}: missing chapter end ${chapterByNode[id]}`);
      }
    } else if (!choice.next || !nodes[choice.next]) {
      errors.push(`${id}#${index + 1}: broken next ${choice.next}`);
    }
    if (choice.result) {
      const resultKey = `${id}.${choice.id}`;
      const resultVoiceFile = resultVoices[resultKey];
      if (!resultVoiceFile) {
        errors.push(`${id}#${index + 1}: missing result voice`);
      } else if (!fs.existsSync(path.join(voiceDir, resultVoiceFile))) {
        errors.push(`${id}#${index + 1}: result voice file not found ${resultVoiceFile}`);
      }
    }
    for (const clueId of choice.effects?.clues || []) {
      if (!clues[clueId]) {
        errors.push(`${id}#${index + 1}: unknown clue ${clueId}`);
      }
    }
  }
}

if (finalChapters.length !== 1) {
  errors.push(`expected exactly one final chapter, got ${finalChapters.length}`);
}
if (!Array.isArray(endings.main) || endings.main.length === 0) {
  errors.push('missing main endings');
}
for (const ending of endings.main || []) {
  if (Array.isArray(ending.pages)) {
    if (!ending.pages.length) errors.push(`main ending ${ending.id}: pages are empty`);
    const flattened = [];
    for (const [index, page] of ending.pages.entries()) {
      if (!page.label) errors.push(`main ending ${ending.id} page ${index + 1}: missing label`);
      if (!page.speaker) errors.push(`main ending ${ending.id} page ${index + 1}: missing speaker`);
      if (!Array.isArray(page.text) || !page.text.length) {
        errors.push(`main ending ${ending.id} page ${index + 1}: missing text`);
      } else {
        flattened.push(...page.text);
      }
    }
    if (!Array.isArray(ending.text) || JSON.stringify(ending.text) !== JSON.stringify(flattened)) {
      errors.push(`main ending ${ending.id}: flat text does not match pages`);
    }
  } else if (!Array.isArray(ending.text) || !ending.text.length) {
    errors.push(`main ending ${ending.id}: missing ending text`);
  }
}
for (const death of endings.death || []) {
  const deathVoiceFile = deathVoices[death.id];
  if (!deathVoiceFile) {
    errors.push(`${death.id}: missing death voice`);
  } else if (!fs.existsSync(path.join(voiceDir, deathVoiceFile))) {
    errors.push(`${death.id}: death voice file not found ${deathVoiceFile}`);
  }
}

const choiceCount = Object.values(nodes).reduce((sum, node) => sum + (node.choices?.length || 0), 0);
console.log(
  `chapters=${manifest.chapters.length} nodes=${Object.keys(nodes).length} ` +
  `choices=${choiceCount} deathDefs=${deathIds.size} deathNodes=${usedDeaths.size} ` +
  `mainEndings=${(endings.main || []).length} clues=${Object.keys(clues).length} ` +
  `finalChapter=${finalChapters.join(',')}`
);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('story validation passed');
