import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const storyDir = path.join(root, 'src', 'main', 'resources', 'static', 'game', 'story');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(storyDir, name), 'utf8'));

const manifest = readJson('index.json');
const clues = readJson('clues.json');
const endings = readJson('endings.json');
const chapters = {};
const chapterOrder = [];
const nodes = {};
const chapterByNode = {};

for (const info of manifest.chapters || []) {
  const chapter = readJson(info.file);
  const chapterId = info.id || chapter.id;
  const list = Array.isArray(chapter.nodes) ? chapter.nodes : [];
  chapters[chapterId] = { id: chapterId, final: Boolean(info.final || chapter.final), nodes: list };
  chapterOrder.push(chapterId);
  for (const node of list) {
    nodes[node.id] = node;
    chapterByNode[node.id] = chapterId;
  }
}

function hasFullProof(state) {
  return Boolean(
    (state.flags.hasEdict || state.flags.hasEdictCopy) &&
    state.flags.witnessSaved &&
    state.flags.safePass &&
    !state.flags.gaveXuEdict &&
    !state.flags.tradedEdict &&
    state.favor >= 2 &&
    state.danger <= 4
  );
}

function resolveEnding(state) {
  if (state.flags.choseSilence) return 'night';
  if (state.flags.choseKnife) return 'knife';
  if (state.flags.publicEvidence && hasFullProof(state)) return 'true';
  return 'embers';
}

function runRoute(overrides) {
  const state = { clues: [], flags: {}, danger: 0, favor: 0 };
  let chapterIndex = 0;
  let node = chapters[chapterOrder[0]].nodes[0];
  let guard = 0;
  const visited = [];
  while (node && guard < 200) {
    guard += 1;
    visited.push(node.id);
    const choiceIndex = typeof overrides[node.id] === 'number' ? overrides[node.id] : 0;
    const choice = node.choices[choiceIndex];
    if (!choice) throw new Error(`${node.id}: missing choice ${choiceIndex}`);
    if (choice.death) {
      return { outcome: 'death', id: choice.death, visited, state };
    }
    for (const clueId of choice.effects?.clues || []) {
      if (clues[clueId] && state.clues.indexOf(clueId) === -1) state.clues.push(clueId);
    }
    for (const [key, value] of Object.entries(choice.effects?.flags || {})) {
      state.flags[key] = value;
    }
    for (const [key, value] of Object.entries(choice.effects?.stats || {})) {
      if (key === 'danger' || key === 'favor' || key === 'timeLeft') state[key] += Number(value) || 0;
    }
    if (choice.next === '__chapter_end__') {
      const chapter = chapters[chapterByNode[node.id]];
      if (chapter.final) {
        return { outcome: 'ending', id: resolveEnding(state), visited, state };
      }
      chapterIndex = chapterOrder.indexOf(chapterByNode[node.id]) + 1;
      node = chapters[chapterOrder[chapterIndex]].nodes[0];
      continue;
    }
    node = nodes[choice.next];
  }
  throw new Error('route did not finish: ' + visited.join(' > '));
}

const allA = {};
const tests = [
  { name: 'true ending', overrides: { ...allA, act3_03: 1 }, expected: { outcome: 'ending', id: 'true' } },
  { name: 'embers ending', overrides: { ...allA, act2_02: 2 }, expected: { outcome: 'ending', id: 'embers' } },
  { name: 'night ending', overrides: { ...allA, finale_04: 1 }, expected: { outcome: 'ending', id: 'night' } },
  { name: 'knife ending', overrides: { ...allA, finale_04: 2 }, expected: { outcome: 'ending', id: 'knife' } },
];

const deathChoiceByNode = {};
for (const node of Object.values(nodes)) {
  for (const [index, choice] of node.choices.entries()) {
    if (choice.death) deathChoiceByNode[choice.death] = { nodeId: node.id, index };
  }
}
for (const death of endings.death || []) {
  const entry = deathChoiceByNode[death.id];
  if (!entry) continue;
  // 第一幕节点 4（正殿门）只能从节点 1 选 C 进入，补上这条前置路径。
  const prerequisites = death.id === 'D3' ? { act1_01: 2 } : {};
  tests.push({
    name: `death ${death.id}`,
    overrides: { ...allA, ...prerequisites, [entry.nodeId]: entry.index },
    expected: { outcome: 'death', id: death.id },
  });
}

let failed = 0;
for (const test of tests) {
  const result = runRoute(test.overrides);
  const pass = result.outcome === test.expected.outcome && result.id === test.expected.id;
  console.log(
    `${pass ? 'PASS' : 'FAIL'} ${test.name} => ${result.outcome}:${result.id} (${result.visited.length} nodes)` +
    (pass ? '' : ` overrides=${JSON.stringify(test.overrides)}`)
  );
  if (!pass) failed += 1;
}
if (failed) {
  process.exit(1);
}
console.log(`all ${tests.length} route tests passed`);
