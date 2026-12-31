import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const gameDir = path.join(root, 'src', 'main', 'resources', 'static', 'game');
const storyDir = path.join(gameDir, 'story');
const require = createRequire(import.meta.url);

function resolvePlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_CORE,
    'playwright-core',
    path.join(root, '.local', 'pw', 'node_modules', 'playwright-core'),
    path.join(process.cwd(), '.local', 'pw', 'node_modules', 'playwright-core'),
    'C:/Users/User/Desktop/backend/.local/pw/node_modules/playwright-core',
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch {
      // Try the next known installation.
    }
  }
  throw new Error(
    'playwright-core not found. Set PLAYWRIGHT_CORE to a playwright-core package, or place it in .local/pw/node_modules.'
  );
}

function resolveChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean);
  const found = candidates.find((candidate) => fs.existsSync(candidate));
  if (!found) {
    throw new Error('Chrome not found. Set CHROME_PATH to a Chromium-based browser executable.');
  }
  return found;
}

const { chromium } = resolvePlaywright();
const chromePath = resolveChrome();
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(storyDir, file), 'utf8'));
const normalize = (value) => String(value ?? '').replace(/\s+/g, '');
const isEncounterNode = (node) => Boolean(node?.portrait && node.speaker && node.speaker !== '旁白');
const baseName = (value) => String(value || '').split(/[?#]/)[0].split('/').pop();

const manifest = readJson('index.json');
const endings = readJson('endings.json');
const clues = readJson('clues.json');
const voices = readJson('voices.json');
const resultVoices = readJson('result-voices.json');
const deathVoices = readJson('death-voices.json');
const mainJs = fs.readFileSync(path.join(gameDir, 'src', 'main.js'), 'utf8');
const introStart = mainJs.indexOf('var INTRO_BEATS = [');
const introBlock = mainJs.slice(introStart, mainJs.indexOf('];', introStart));
const introLines = [...introBlock.matchAll(/line: '([^']*)'/g)].map((match) => match[1]);
const introAudio = [...introBlock.matchAll(/audio: '([^']*)'/g)].map((match) => match[1]);

const chapters = [];
const chapterOrder = [];
const chapterByNode = {};
const nodeById = {};
for (const info of manifest.chapters) {
  const chapter = readJson(info.file);
  const chapterId = info.id || chapter.id;
  chapters.push({
    id: chapterId,
    title: chapter.title || chapterId,
    final: Boolean(info.final || chapter.final),
    nodes: chapter.nodes || [],
  });
  chapterOrder.push(chapterId);
  for (const node of chapter.nodes || []) {
    nodeById[node.id] = node;
    chapterByNode[node.id] = chapterId;
  }
}
const chapterMap = Object.fromEntries(chapters.map((chapter) => [chapter.id, chapter]));
const allNodes = chapters.flatMap((chapter) => chapter.nodes);
const chapterNodeList = allNodes.map((node) => ({ node, chapterId: chapterByNode[node.id] }));

const imageFiles = fs.readdirSync(path.join(gameDir, 'assets', 'art')).filter((file) =>
  fs.statSync(path.join(gameDir, 'assets', 'art', file)).isFile()
);
const voiceFiles = fs.readdirSync(path.join(gameDir, 'assets', 'audio', 'voice')).filter((file) =>
  fs.statSync(path.join(gameDir, 'assets', 'audio', 'voice', file)).isFile()
);
const bgmFiles = fs.readdirSync(path.join(gameDir, 'assets', 'audio', 'bgm')).filter((file) =>
  fs.statSync(path.join(gameDir, 'assets', 'audio', 'bgm', file)).isFile()
);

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

function applyChoice(state, choice) {
  for (const [key, value] of Object.entries(choice.effects?.flags || {})) {
    state.flags[key] = value;
  }
  for (const [key, value] of Object.entries(choice.effects?.stats || {})) {
    if (key === 'danger' || key === 'favor' || key === 'timeLeft') {
      state[key] += Number(value) || 0;
    }
  }
}

function buildRoute(overrides = {}) {
  const state = { flags: {}, danger: 0, favor: 0 };
  const steps = [];
  const chapterEnds = [];
  let chapterIndex = 0;
  let node = chapterMap[chapterOrder[0]].nodes[0];
  let guard = 0;
  while (node && guard < 100) {
    guard += 1;
    const choiceIndex = typeof overrides[node.id] === 'number' ? overrides[node.id] : 0;
    const choice = node.choices[choiceIndex];
    if (!choice) throw new Error(`${node.id}: missing choice ${choiceIndex}`);
    const step = { node, choiceIndex, choice, chapterEnd: null, death: choice.death || null };
    steps.push(step);
    if (choice.death) break;
    applyChoice(state, choice);
    if (choice.next === '__chapter_end__') {
      const chapterId = chapterByNode[node.id];
      const chapter = chapterMap[chapterId];
      if (chapter.final) {
        const endingId = resolveEnding(state);
        const ending = endings.main.find((entry) => entry.id === endingId);
        step.chapterEnd = {
          chapterId,
          title: ending?.title || '',
          text: ending?.text || [],
          final: true,
          endingId,
        };
        break;
      }
      const card = endings.chapterEnds[chapterId];
      const chapterEnd = {
        chapterId,
        title: card?.title || '',
        text: card?.text || [],
        final: false,
        endingId: null,
      };
      step.chapterEnd = chapterEnd;
      chapterEnds.push(chapterEnd);
      chapterIndex = chapterOrder.indexOf(chapterId) + 1;
      node = chapterMap[chapterOrder[chapterIndex]].nodes[0];
      continue;
    }
    node = nodeById[choice.next];
  }
  return { steps, chapterEnds, finalEndingId: resolveEnding(state) };
}

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const runtimeErrors = [];
const counters = {
  assetsImages: 0,
  assetsAudio: 0,
  introCards: 0,
  nodes: 0,
  choiceCases: 0,
  resultCards: 0,
  deathCards: 0,
  mainEndings: 0,
  chapterEndCards: 0,
  clueCards: 0,
};

function wirePage(page, label) {
  page.on('console', (message) => {
    if (message.type() === 'error') {
      runtimeErrors.push(`${label}: console: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => {
    runtimeErrors.push(`${label}: pageerror: ${error.message}`);
  });
}

async function startServer() {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
  };
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent((request.url || '/').split('?')[0]);
    let filePath = path.join(gameDir, pathname.replace(/^\/game\/?/, ''));
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!path.resolve(filePath).startsWith(path.resolve(gameDir))) {
      response.writeHead(403);
      response.end('forbidden');
      return;
    }
    fs.readFile(filePath, (error, data) => {
      if (error) {
        response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        response.end('not found: ' + pathname);
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      response.writeHead(200, {
        'Content-Type': types[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.jpg' || ext === '.mp3' ? 'public, max-age=3600' : 'no-store',
      });
      response.end(data);
    });
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return { server, baseUrl: `http://127.0.0.1:${server.address().port}` };
}

let browser;
let BASE_URL = '';
const openContexts = new Set();

async function makeContext({ fast = false, media = false, audioTracking = false, viewport = { width: 396, height: 840 } } = {}) {
  const context = await browser.newContext({ viewport });
  openContexts.add(context);
  if (fast) {
    await context.addInitScript(() => {
      const nativeSetTimeout = window.setTimeout;
      window.setTimeout = function (fn, ms, ...args) {
        if (typeof ms === 'number' && ms >= 250) ms = Math.max(8, ms * 0.05);
        return nativeSetTimeout.call(window, fn, ms, ...args);
      };
    });
  }
  if (media) {
    await context.addInitScript(() => {
      window.__mediaPlays = [];
      const nativePlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        window.__mediaPlays.push(this.src || '');
        return nativePlay.apply(this, arguments);
      };
    });
  }
  if (audioTracking) {
    await context.addInitScript(() => {
      const NativeAudio = window.Audio;
      window.__audios = [];
      window.Audio = function (...args) {
        const audio = new NativeAudio(...args);
        window.__audios.push(audio);
        return audio;
      };
      window.Audio.prototype = NativeAudio.prototype;
    });
  }
  return context;
}

async function closeContext(context) {
  openContexts.delete(context);
  await context.close();
}

async function waitLoader(page) {
  await page.waitForFunction(() => document.getElementById('loader')?.classList.contains('hidden'), null, {
    timeout: 30000,
  });
  await page.waitForFunction(() => window.JinYe?.assetsReady === true, null, {
    timeout: 30000,
  });
}

async function boot(page) {
  await page.goto(`${BASE_URL}/game/index.html`, { waitUntil: 'domcontentloaded' });
  await waitLoader(page);
}

async function setSaveAndReload(page, nodeId, state = {}) {
  const fullState = {
    clues: [],
    flags: {},
    danger: 0,
    favor: 0,
    timeLeft: 3,
    ...state,
  };
  await page.evaluate(({ nodeId: id, fullState: value }) => {
    localStorage.setItem('jinye.story.v1', JSON.stringify({ version: 1, nodeId: id, state: value }));
  }, { nodeId, fullState });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitLoader(page);
}

async function stubStoryAudio(page) {
  await page.evaluate(() => {
    window.__played = [];
    window.__deathStings = 0;
    window.__backgrounds = [];
    window.JinYe.getVoiceDuration = () => Promise.resolve(0.02);
    window.JinYe.playVoice = (file) => {
      window.__played.push(file);
      return Promise.resolve(true);
    };
    const originalEnsureBackground = window.JinYe.ensureBackground;
    window.JinYe.ensureBackground = function (key) {
      window.__backgrounds.push(key);
      return originalEnsureBackground.apply(this, arguments);
    };
    const originalDeath = window.JinYe.AudioFX.death;
    window.JinYe.AudioFX.death = function () {
      window.__deathStings += 1;
      return originalDeath.apply(this, arguments);
    };
  });
}

async function clickTitleContinue(page) {
  await page.waitForFunction(() => {
    const button = document.getElementById('title-continue-btn');
    return button && !button.classList.contains('hidden');
  }, null, { timeout: 8000 });
  await page.evaluate(() => document.getElementById('title-continue-btn').click());
  await page.waitForFunction(() => !document.getElementById('screen-story').classList.contains('hidden'), null, {
    timeout: 8000,
  });
}

async function waitProgress(page, title) {
  await page.waitForFunction(
    (expected) => document.getElementById('story-progress').textContent.trim() === expected,
    title,
    { timeout: 8000 }
  );
}

async function waitCharacter(page) {
  await page.waitForFunction(() => {
    const button = document.getElementById('story-character-btn');
    return button && !button.classList.contains('hidden') && button.getBoundingClientRect().width > 0;
  }, null, { timeout: 8000 });
}

async function waitCharacterImage(page) {
  await page.waitForFunction(() => {
    const image = document.getElementById('story-character');
    return image && image.complete && image.naturalWidth > 0;
  }, null, { timeout: 8000 });
}

async function waitChoices(page) {
  await page.waitForFunction(() => {
    const list = document.getElementById('story-choices');
    return list && !list.classList.contains('hidden') && list.querySelectorAll('.story-choice').length === 3;
  }, null, { timeout: 10000 });
}

async function startNodeFromSave(page, node) {
  await clickTitleContinue(page);
  await waitProgress(page, node.title);
  if (isEncounterNode(node)) {
    await waitCharacter(page);
    await page.evaluate(() => document.getElementById('story-character-btn').click());
    await waitCharacterImage(page);
  }
  await waitChoices(page);
}

async function clickChoice(page, index) {
  await page.evaluate((choiceIndex) => {
    document.querySelectorAll('.story-choice')[choiceIndex].click();
  }, index);
}

async function waitResultReady(page) {
  await page.waitForFunction(() => !document.getElementById('story-result').classList.contains('hidden'), null, {
    timeout: 6000,
  });
  await page.waitForFunction(() => !document.getElementById('story-continue-btn').classList.contains('is-waiting'), null, {
    timeout: 6000,
  });
}

async function waitDeathReady(page) {
  await page.waitForFunction(() => !document.getElementById('screen-death').classList.contains('hidden'), null, {
    timeout: 6000,
  });
  await page.waitForFunction(() => !document.getElementById('death-actions').classList.contains('is-waiting'), null, {
    timeout: 6000,
  });
}

async function readStoryNode(page) {
  return page.evaluate(() => ({
    progress: document.getElementById('story-progress').textContent.trim(),
    speaker: document.getElementById('story-speaker').textContent.trim(),
    text: document.getElementById('story-text').innerText,
    characterSrc: document.getElementById('story-character')?.src || '',
    characterLoaded: Boolean(document.getElementById('story-character')?.naturalWidth),
    backgrounds: window.__backgrounds.slice(),
    choices: Array.from(document.querySelectorAll('.story-choice')).map((button) =>
      button.innerText.replace(/\s+/g, ' ').trim()
    ),
    played: window.__played.slice(),
  }));
}

async function readResult(page) {
  return page.evaluate(() => ({
    text: document.getElementById('story-result-text').textContent,
    played: window.__played.slice(),
  }));
}

async function readDeath(page) {
  return page.evaluate(() => ({
    title: document.getElementById('death-title').textContent.trim(),
    text: document.getElementById('death-text').textContent,
    played: window.__played.slice(),
    stings: window.__deathStings,
  }));
}

async function readEnding(page) {
  return page.evaluate(() => {
    const screen = document.getElementById('screen-story-end');
    const summary = document.getElementById('story-end-summary');
    return {
      title: document.getElementById('story-end-title').textContent.trim(),
      page: document.getElementById('story-end-page')?.textContent.trim() || '',
      speaker: document.getElementById('story-end-speaker')?.textContent.trim() || '',
      paragraphs: Array.from(summary.querySelectorAll('p')).map((p) => p.textContent),
      note: document.getElementById('story-end-note').textContent.trim(),
      button: document.getElementById('story-restart-btn').textContent.trim(),
      overflowY: getComputedStyle(screen).overflowY,
      scrollHeight: screen.scrollHeight,
      clientHeight: screen.clientHeight,
    };
  });
}

async function walkEndingPages(page, ending) {
  assert.ok(Array.isArray(ending.pages) && ending.pages.length >= 4, `${ending.title}: ending pages missing`);
  let finalView = null;
  for (let index = 0; index < ending.pages.length; index += 1) {
    const expected = ending.pages[index];
    const view = await readEnding(page);
    assert.equal(view.title, ending.title, `${ending.title}: ending title mismatch on page ${index + 1}`);
    assert.equal(view.page, expected.label, `${ending.title}: page label mismatch on page ${index + 1}`);
    assert.equal(view.speaker, expected.speaker, `${ending.title}: speaker mismatch on page ${index + 1}`);
    assert.equal(
      normalize(view.paragraphs.join('')),
      normalize(expected.text.join('')),
      `${ending.title}: page text mismatch on page ${index + 1}`
    );
    const isLast = index === ending.pages.length - 1;
    assert.equal(view.button, isLast ? '再走一遍' : '继续', `${ending.title}: button label mismatch on page ${index + 1}`);
    if (isLast) {
      assert.ok(view.note.includes('全书终'), `${ending.title}: final page must end with 全书终`);
      finalView = view;
    } else {
      await page.evaluate(() => document.getElementById('story-restart-btn').click());
      const next = ending.pages[index + 1];
      await page.waitForFunction(
        ({ label, first }) => {
          const pageLabel = document.getElementById('story-end-page')?.textContent.trim() || '';
          const summary = document.getElementById('story-end-summary')?.textContent || '';
          return pageLabel === label && summary.includes(first);
        },
        { label: next.label, first: next.text[0] },
        { timeout: 4000 }
      );
    }
  }
  return finalView;
}

// ---------------------------------------------------------------------------
// ASSETS: every image card and audio clip is served and decodable in-browser.
// ---------------------------------------------------------------------------
test('ASSETS — 29 image cards and 119 audio clips decode', async () => {
  const context = await makeContext();
  const page = await context.newPage();
  wirePage(page, 'assets');
  await boot(page);
  const result = await page.evaluate(async ({ images, voices: voiceNames, bgms }) => {
    const imageResults = [];
    for (const file of images) {
      try {
        const image = new Image();
        image.src = './assets/art/' + file;
        await image.decode();
        imageResults.push({ file, ok: image.naturalWidth > 0, width: image.naturalWidth, height: image.naturalHeight });
      } catch (error) {
        imageResults.push({ file, ok: false, error: String(error) });
      }
    }
    const context2 = new AudioContext();
    const audioResults = [];
    const all = [...voiceNames.map((file) => ['voice', file]), ...bgms.map((file) => ['bgm', file])];
    async function decodeOne(folder, file) {
      try {
        const response = await fetch('./assets/audio/' + folder + '/' + file);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const buffer = await response.arrayBuffer();
        const decoded = await context2.decodeAudioData(buffer);
        audioResults.push({ file: folder + '/' + file, ok: decoded.duration > 0, duration: decoded.duration });
      } catch (error) {
        audioResults.push({ file: folder + '/' + file, ok: false, error: String(error) });
      }
    }
    let index = 0;
    async function worker() {
      while (index < all.length) {
        const current = all[index];
        index += 1;
        await decodeOne(current[0], current[1]);
      }
    }
    await Promise.all(Array.from({ length: 4 }, () => worker()));
    return { imageResults, audioResults };
  }, { images: imageFiles, voices: voiceFiles, bgms: bgmFiles });

  const badImages = result.imageResults.filter((entry) => !entry.ok);
  const badAudio = result.audioResults.filter((entry) => !entry.ok);
  assert.equal(result.imageResults.length, imageFiles.length, 'not every image was decoded');
  assert.equal(result.audioResults.length, voiceFiles.length + bgmFiles.length, 'not every audio clip was decoded');
  assert.deepEqual(badImages, [], 'images failed to load: ' + JSON.stringify(badImages));
  assert.deepEqual(badAudio, [], 'audio failed to load: ' + JSON.stringify(badAudio));
  counters.assetsImages = result.imageResults.length;
  counters.assetsAudio = result.audioResults.length;
  await closeContext(context);
});

// ---------------------------------------------------------------------------
// LOADER: first screen must not wait for the full art set.
// ---------------------------------------------------------------------------
test('LOADER — title appears immediately without waiting for art', async () => {
  const context = await makeContext();
  const page = await context.newPage();
  wirePage(page, 'loader');
  await page.route('**/assets/art/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    try {
      await route.continue();
    } catch (error) {
      // The test closes the context while the delayed images are still pending.
    }
  });
  try {
    const started = Date.now();
    await page.goto(`${BASE_URL}/game/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.getElementById('loader')?.classList.contains('hidden'), null, {
      timeout: 4000,
    });
    const elapsed = Date.now() - started;
    const view = await page.evaluate(() => {
      const paints = performance.getEntriesByType('paint');
      const firstPaint = paints.find((entry) => entry.name === 'first-contentful-paint') || paints[0];
      return {
        titleHidden: document.getElementById('screen-title').classList.contains('hidden'),
        entryDisabled: document.getElementById('enter-btn').disabled,
        loaderText: document.getElementById('loader').innerText,
        assetsReady: window.JinYe.assetsReady,
        firstPaint: firstPaint ? firstPaint.startTime : 0,
      };
    });
    const visibleFor = elapsed - view.firstPaint;
    assert.ok(visibleFor < 2000, `loader stayed ${Math.round(visibleFor)}ms after first paint; expected under 2s`);
    assert.equal(view.titleHidden, false, 'title screen should be shown after the loader');
    assert.equal(view.entryDisabled, false, 'entry button should be usable after the title appears');
    assert.equal(view.assetsReady, false, 'art should still be loading while the title is already visible');
    assert.ok(!view.loaderText.includes('失败'), 'loader should not show an asset error');

    await page.evaluate(() => document.getElementById('enter-btn').click());
    await page.waitForFunction(() => !document.getElementById('screen-intro').classList.contains('hidden'), null, {
      timeout: 4000,
    });
    counters.loader = visibleFor;
    console.log(`    LOADER: title visible ~${Math.round(visibleFor)}ms after first paint while art remains in background`);
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// TITLE + INTRO: title entry sound, all 8 intro cards, intro audio, story start.
// ---------------------------------------------------------------------------
test('INTRO — title → 8 intro cards with audio → story start', async () => {
  const context = await makeContext({ fast: true, media: true });
  const page = await context.newPage();
  wirePage(page, 'intro');
  await boot(page);
  await page.evaluate(() => {
    window.JinYe.getVoiceDuration = () => Promise.resolve(0.02);
    window.JinYe.playVoice = () => Promise.resolve(true);
    window.__sfx = { enter: 0, click: 0 };
    for (const name of Object.keys(window.__sfx)) {
      const original = window.JinYe.AudioFX[name];
      window.JinYe.AudioFX[name] = function () {
        window.__sfx[name] += 1;
        return original.apply(this, arguments);
      };
    }
    window.__introLines = [];
    const line = document.getElementById('intro-line');
    let last = '';
    new MutationObserver(() => {
      const current = line.textContent;
      if (current !== last) {
        last = current;
        if (current) window.__introLines.push(current);
      }
    }).observe(line, { childList: true, subtree: true, characterData: true });
  });
  await page.click('#enter-btn');
  await page.waitForFunction(() => !document.getElementById('intro-continue').classList.contains('hidden'), null, {
    timeout: 20000,
  });
  const state = await page.evaluate(() => ({
    lines: window.__introLines.slice(),
    sfx: window.__sfx,
    mediaPlays: (window.__mediaPlays || []).map((value) => value.split('/').pop()),
    taskVisible: !document.getElementById('intro-task').classList.contains('hidden'),
    introContentHidden: document.getElementById('intro-content').classList.contains('hidden'),
  }));
  assert.deepEqual(state.lines, introLines, 'intro card lines did not appear in the expected order');
  assert.equal(state.sfx.enter, 1, 'title entry should play its dedicated entry sound once');
  assert.equal(state.sfx.click, 0, 'title entry should not play the generic click sound');
  for (const audio of introAudio) {
    assert.ok(state.mediaPlays.includes(audio), `intro audio was not played: ${audio}`);
  }
  assert.equal(state.taskVisible, true, 'intro task card should be visible after the sequence');
  assert.equal(state.introContentHidden, true, 'intro beats should be hidden after the sequence');
  counters.introCards = introLines.length;
  await page.click('#intro-continue');
  await page.waitForFunction(() => !document.getElementById('screen-story').classList.contains('hidden'), null, {
    timeout: 8000,
  });
  await waitProgress(page, chapterMap[chapterOrder[0]].nodes[0].title);
  await closeContext(context);
});

// ---------------------------------------------------------------------------
// STORY: every node and every choice, including result cards and death cards.
// ---------------------------------------------------------------------------
for (const chapter of chapters) {
  test(`STORY ${chapter.title} — ${chapter.nodes.length} nodes × 3 choices`, async () => {
    const context = await makeContext({ fast: true });
    const page = await context.newPage();
    wirePage(page, `story:${chapter.id}`);
    await boot(page);
    const failures = [];
    let verifiedCharacters = 0;
    try {
      for (const node of chapter.nodes) {
        const nodeFailures = [];
        for (let choiceIndex = 0; choiceIndex < 3; choiceIndex += 1) {
          const choice = node.choices[choiceIndex];
          try {
            await setSaveAndReload(page, node.id);
            await stubStoryAudio(page);
            await startNodeFromSave(page, node);
            const story = await readStoryNode(page);
            assert.equal(story.progress, node.title, 'node title mismatch');
            assert.equal(story.speaker, node.speaker || '旁白', 'speaker mismatch');
            assert.equal(normalize(story.text), normalize((node.text || []).join('')), 'narration text mismatch');
            if (isEncounterNode(node)) {
              assert.ok(story.characterLoaded, `character portrait did not load for ${node.id}`);
              assert.ok(
                story.characterSrc.endsWith(`/${node.portrait}.jpg`),
                `character portrait does not match ${node.id}: ${story.characterSrc}`
              );
            }
            if (node.background) {
              assert.ok(story.backgrounds.includes(node.background), `scene background ${node.background} was not requested for ${node.id}`);
            }
            assert.equal(story.choices.length, 3, 'expected 3 choice buttons');
            for (let index = 0; index < 3; index += 1) {
              const label = normalize(story.choices[index]);
              assert.ok(label.includes(normalize(node.choices[index].id)), `choice id missing for ${node.id}.${node.choices[index].id}`);
              assert.ok(label.includes(normalize(node.choices[index].text)), `choice text missing for ${node.id}.${node.choices[index].id}`);
            }
            assert.ok(story.played.includes(voices[node.id]), `node voice not requested for ${node.id}`);

            await clickChoice(page, choiceIndex);
            if (choice.death) {
              await waitDeathReady(page);
              const death = endings.death.find((entry) => entry.id === choice.death);
              const view = await readDeath(page);
              assert.ok(death, `missing death definition ${choice.death}`);
              assert.equal(view.title, death.title, `death title mismatch for ${choice.death}`);
              assert.equal(normalize(view.text), normalize(death.text), `death text mismatch for ${choice.death}`);
              assert.ok(view.played.includes(deathVoices[choice.death]), `death voice not requested for ${choice.death}`);
              assert.ok(view.stings > 0, `death stinger not called for ${choice.death}`);
              counters.deathCards += 1;
            } else {
              await waitResultReady(page);
              const result = await readResult(page);
              assert.equal(normalize(result.text), normalize(choice.result), `result text mismatch for ${node.id}.${choice.id}`);
              assert.ok(
                result.played.includes(resultVoices[`${node.id}.${choice.id}`]),
                `result voice not requested for ${node.id}.${choice.id}`
              );
              counters.resultCards += 1;
            }
            counters.choiceCases += 1;
            verifiedCharacters += 1;
          } catch (error) {
            nodeFailures.push(`${node.id}.${choice.id}: ${error.message}`);
            failures.push(`${node.id}.${choice.id}: ${error.message}`);
          }
        }
        if (nodeFailures.length === 0) {
          console.log(`    NODE ${node.id} (${node.title}): 3/3 choices passed`);
          counters.nodes += 1;
        } else {
          console.log(`    NODE ${node.id}: FAILED — ${nodeFailures.join(' | ')}`);
        }
      }
    } finally {
      await closeContext(context);
    }
    console.log(`    ${chapter.id}: ${verifiedCharacters}/${chapter.nodes.length * 3} node-choice cases passed`);
    assert.deepEqual(failures, [], `${chapter.id} failed cases:\n${failures.join('\n')}`);
  });
}

// ---------------------------------------------------------------------------
// FULL ROUTE: title → chapters → chapter-end cards → true ending.
// ---------------------------------------------------------------------------
test('FULL ROUTE — true path through every chapter and chapter-end card', async () => {
  const route = buildRoute({ act3_03: 1 });
  assert.equal(route.finalEndingId, 'true', 'test route should resolve to the true ending');
  assert.deepEqual(route.chapterEnds.map((entry) => entry.chapterId), ['act1', 'act2', 'act3'], 'true route should cover all three chapter-end cards');
  const context = await makeContext({ fast: true });
  const page = await context.newPage();
  wirePage(page, 'full-route');
  await boot(page);
  try {
    await setSaveAndReload(page, 'prologue_01');
    await stubStoryAudio(page);
    await page.evaluate(() => {
      window.__genericClicks = 0;
      const original = window.JinYe.AudioFX.click;
      window.JinYe.AudioFX.click = function () {
        window.__genericClicks += 1;
        return original.apply(this, arguments);
      };
    });
    await clickTitleContinue(page);
    const seenChapterEnds = [];
    let finalTitle = '';
    for (let stepIndex = 0; stepIndex < route.steps.length; stepIndex += 1) {
      const step = route.steps[stepIndex];
      await waitProgress(page, step.node.title);
      if (isEncounterNode(step.node)) {
        await waitCharacter(page);
        await page.evaluate(() => document.getElementById('story-character-btn').click());
        await waitCharacterImage(page);
      }
      await waitChoices(page);
      await clickChoice(page, step.choiceIndex);
      await waitResultReady(page);
      await page.evaluate(() => document.getElementById('story-continue-btn').click());
      if (step.chapterEnd) {
        await page.waitForFunction(() => !document.getElementById('screen-story-end').classList.contains('hidden'), null, {
          timeout: 8000,
        });
        const ending = await readEnding(page);
        assert.equal(ending.title, step.chapterEnd.title, `chapter-end card title mismatch for ${step.chapterEnd.chapterId}`);
        if (step.chapterEnd.final) {
          const finalEnding = endings.main.find((entry) => entry.id === route.finalEndingId);
          assert.ok(finalEnding, 'true ending data missing');
          const finalPage = await walkEndingPages(page, finalEnding);
          finalTitle = finalPage.title;
          assert.equal(finalPage.title, '烬夜天明', 'full route did not reach the true ending');
          assert.ok(finalPage.note.includes('全书终'), 'true ending should end with 全书终');
          break;
        }
        seenChapterEnds.push(step.chapterEnd.chapterId);
        await page.evaluate(() => document.getElementById('story-restart-btn').click());
        await page.waitForFunction(() => !document.getElementById('screen-story').classList.contains('hidden'), null, {
          timeout: 8000,
        });
      }
      if (stepIndex === route.steps.length - 1 && !step.chapterEnd) {
        throw new Error('route ended without an ending card');
      }
    }
    assert.deepEqual(seenChapterEnds, ['act1', 'act2', 'act3'], 'not every chapter-end card was seen');
    assert.equal(finalTitle, '烬夜天明', 'full route should finish on 烬夜天明');
    assert.equal(await page.evaluate(() => window.__genericClicks), 0, 'ordinary route buttons must remain silent');
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// MAIN ENDINGS: all four ending cards, including the true-ending proof flags.
// ---------------------------------------------------------------------------
test('MAIN ENDINGS — 烬夜天明 / 锦衣夜行 / 新刀 / 烬余', async () => {
  const context = await makeContext({ fast: true, viewport: { width: 375, height: 667 } });
  const page = await context.newPage();
  wirePage(page, 'main-endings');
  await boot(page);
  const scenarios = [
    { id: 'true', title: '烬夜天明', index: 0, flags: { hasEdict: true, witnessSaved: true, safePass: true }, favor: 2, danger: 0 },
    { id: 'night', title: '锦衣夜行', index: 1, flags: {}, favor: 0, danger: 0 },
    { id: 'knife', title: '新刀', index: 2, flags: {}, favor: 0, danger: 0 },
    { id: 'embers', title: '烬余', index: 0, flags: {}, favor: 0, danger: 0 },
  ];
  try {
    for (const scenario of scenarios) {
      await setSaveAndReload(page, 'finale_04', {
        flags: scenario.flags,
        favor: scenario.favor,
        danger: scenario.danger,
      });
      await stubStoryAudio(page);
      await startNodeFromSave(page, nodeById.finale_04);
      await clickChoice(page, scenario.index);
      await waitResultReady(page);
      await page.evaluate(() => document.getElementById('story-continue-btn').click());
      await page.waitForFunction(() => !document.getElementById('screen-story-end').classList.contains('hidden'), null, {
        timeout: 8000,
      });
      const endingData = endings.main.find((entry) => entry.id === scenario.id);
      assert.ok(endingData, `${scenario.title} data missing`);
      const ending = await walkEndingPages(page, endingData);
      assert.equal(ending.title, scenario.title, `ending title mismatch for ${scenario.title}`);
      assert.ok(ending.note.includes('全书终'), `${scenario.title} should end with 全书终`);
      assert.equal(ending.overflowY, 'auto', `${scenario.title} ending screen should be scrollable`);
      if (scenario.title === '烬夜天明') {
        assert.ok(
          endingData.pages.flatMap((pageData) => pageData.text).join('').includes('小满'),
          'true ending should name 小满'
        );
      }
      counters.mainEndings += 1;
      console.log(`    ENDING ${scenario.title}: ${endingData.pages.length} pages, 全书终, scrollable`);
    }
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// CHAPTER-END CARDS: all three non-final chapter closings in isolation.
// ---------------------------------------------------------------------------
test('CHAPTER ENDS — 长夜未尽 / 地火未熄 / 龙颜之下', async () => {
  const context = await makeContext({ fast: true });
  const page = await context.newPage();
  wirePage(page, 'chapter-ends');
  await boot(page);
  const scenarios = [
    { chapterId: 'act1', nodeId: 'act1_05' },
    { chapterId: 'act2', nodeId: 'act2_05' },
    { chapterId: 'act3', nodeId: 'act3_05' },
  ];
  try {
    for (const scenario of scenarios) {
      await setSaveAndReload(page, scenario.nodeId);
      await stubStoryAudio(page);
      await startNodeFromSave(page, nodeById[scenario.nodeId]);
      await clickChoice(page, 0);
      await waitResultReady(page);
      await page.evaluate(() => document.getElementById('story-continue-btn').click());
      await page.waitForFunction(() => !document.getElementById('screen-story-end').classList.contains('hidden'), null, {
        timeout: 8000,
      });
      const ending = await readEnding(page);
      const card = endings.chapterEnds[scenario.chapterId];
      assert.equal(ending.title, card.title, `${scenario.chapterId} chapter-end card title mismatch`);
      assert.equal(normalize(ending.paragraphs.join('')), normalize((card.text || []).join('')), `${scenario.chapterId} chapter-end card text mismatch`);
      counters.chapterEndCards += 1;
      console.log(`    CHAPTER END ${scenario.chapterId}: ${ending.title}`);
    }
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// CLUE CARDS: all 27 journal cards render.
// ---------------------------------------------------------------------------
test('CLUE CARDS — all 27 journal entries render', async () => {
  const context = await makeContext({ fast: true });
  const page = await context.newPage();
  wirePage(page, 'clue-cards');
  await boot(page);
  try {
    await setSaveAndReload(page, 'prologue_01', { clues: Object.keys(clues) });
    await stubStoryAudio(page);
    await startNodeFromSave(page, nodeById.prologue_01);
    await page.evaluate(() => document.getElementById('story-clue-btn').click());
    await page.waitForFunction(() => !document.getElementById('modal').classList.contains('hidden'), null, {
      timeout: 4000,
    });
    const view = await page.evaluate(() => ({
      title: document.getElementById('modal-title').textContent.trim(),
      items: Array.from(document.querySelectorAll('#modal-body .hub-item')).map((item) => ({
        tag: item.querySelector('.hub-item-tag')?.textContent || '',
        title: item.querySelector('.hub-item-title')?.textContent || '',
        text: item.querySelector('.hub-item-text')?.textContent || '',
      })),
    }));
    assert.equal(view.title, '已录信息');
    assert.equal(view.items.length, Object.keys(clues).length, 'not every clue card rendered');
    for (const [id, clue] of Object.entries(clues)) {
      const item = view.items.find((entry) => entry.title === clue.title);
      assert.ok(item, `clue card missing: ${id} ${clue.title}`);
      assert.equal(item.tag, clue.tag, `clue tag mismatch: ${id}`);
      assert.equal(normalize(item.text), normalize(clue.text), `clue text mismatch: ${id}`);
    }
    counters.clueCards = view.items.length;
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// SOUND CONTROLS: music icon, BGM volume, persistence, and silent buttons.
// ---------------------------------------------------------------------------
test('SOUND — music icon, BGM volume change, persistence, silent buttons', async () => {
  const context = await makeContext({ fast: true, audioTracking: true });
  const page = await context.newPage();
  wirePage(page, 'sound');
  await boot(page);
  try {
    await setSaveAndReload(page, 'prologue_01');
    await stubStoryAudio(page);
    await page.evaluate(() => {
      window.__genericClicks = 0;
      const original = window.JinYe.AudioFX.click;
      window.JinYe.AudioFX.click = function () {
        window.__genericClicks += 1;
        return original.apply(this, arguments);
      };
    });
    await clickTitleContinue(page);
    await page.waitForFunction(() => {
      const button = document.getElementById('sound-btn');
      return button && !button.classList.contains('hidden');
    }, null, { timeout: 5000 });
    await page.waitForFunction(() => {
      const audio = (window.__audios || []).find((entry) => entry.src.includes('eternal-terror.mp3'));
      return audio && !audio.paused;
    }, null, { timeout: 5000 });
    const icon = await page.evaluate(() => {
      const button = document.getElementById('sound-btn');
      return { svg: Boolean(button.querySelector('svg')), text: button.textContent.trim(), label: button.getAttribute('aria-label') };
    });
    assert.equal(icon.svg, true, 'music icon SVG missing');
    assert.equal(icon.text, '', 'sound button must not contain the old 声/静 text');
    await page.click('#sound-btn');
    await page.waitForFunction(() => !document.getElementById('modal').classList.contains('hidden'), null, { timeout: 3000 });
    const modal = await page.evaluate(() => ({
      title: document.getElementById('modal-title').textContent.trim(),
      value: document.getElementById('bgm-volume').value,
    }));
    assert.equal(modal.title, '背景音乐');
    assert.equal(modal.value, '30');
    await page.locator('#bgm-volume').fill('65');
    await page.locator('#bgm-volume').dispatchEvent('input');
    await page.waitForTimeout(350);
    const after = await page.evaluate(() => {
      const audio = (window.__audios || []).find((entry) => entry.src.includes('eternal-terror.mp3'));
      return {
        volume: audio ? audio.volume : -1,
        stored: localStorage.getItem('jinye.bgmVolume'),
        label: document.getElementById('sound-btn').getAttribute('aria-label'),
        clicks: window.__genericClicks,
      };
    });
    assert.ok(Math.abs(after.volume - 0.65) < 0.05, `actual BGM volume is ${after.volume}, expected 0.65`);
    assert.ok(Math.abs(Number(after.stored) - 0.65) < 0.001, 'BGM volume was not persisted');
    assert.ok(after.label.includes('65%'), 'music icon label should reflect the volume');
    assert.equal(after.clicks, 0, 'title continue and music icon must be silent');
    counters.sound = true;
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// REGRESSION: no ordinary click SFX and no flash after an option.
// ---------------------------------------------------------------------------
test('REGRESSION — silent buttons and no flash after choosing', async () => {
  const context = await makeContext({ fast: true });
  const page = await context.newPage();
  wirePage(page, 'regression');
  await boot(page);
  try {
    await setSaveAndReload(page, 'prologue_03');
    await stubStoryAudio(page);
    await page.evaluate(() => {
      window.__genericClicks = 0;
      const original = window.JinYe.AudioFX.click;
      window.JinYe.AudioFX.click = function () {
        window.__genericClicks += 1;
        return original.apply(this, arguments);
      };
      window.__flashSeen = false;
      const flash = document.getElementById('screen-flash');
      new MutationObserver(() => {
        if (flash.classList.contains('is-flashing')) window.__flashSeen = true;
      }).observe(flash, { attributes: true, attributeFilter: ['class'] });
    });
    await startNodeFromSave(page, nodeById.prologue_03);
    await clickChoice(page, 0);
    await waitResultReady(page);
    await page.waitForTimeout(150);
    const afterResult = await page.evaluate(() => ({ clicks: window.__genericClicks, flash: window.__flashSeen }));
    assert.equal(afterResult.clicks, 0, 'title continue, character and option clicks must be silent');
    assert.equal(afterResult.flash, false, 'choosing an option must not trigger the flash screen');
    await page.evaluate(() => document.getElementById('story-continue-btn').click());
    assert.equal(await page.evaluate(() => window.__genericClicks), 0, 'continue prompt click must be silent');
    counters.regression = true;
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// LAYOUT: narration text stays put while typing and after typing completes.
// ---------------------------------------------------------------------------
test('LAYOUT — role narration does not shift during or after typing', async () => {
  const context = await makeContext();
  const page = await context.newPage();
  wirePage(page, 'layout');
  await boot(page);
  try {
    await setSaveAndReload(page, 'prologue_03');
    await page.evaluate(() => {
      window.JinYe.getVoiceDuration = () => Promise.resolve(1.6);
      window.JinYe.playVoice = () => new Promise((resolve) => setTimeout(() => resolve(true), 1600));
    });
    await clickTitleContinue(page);
    await waitProgress(page, nodeById.prologue_03.title);
    await waitCharacter(page);
    await page.evaluate(() => document.getElementById('story-character-btn').click());
    await page.waitForFunction(() => {
      const paragraph = document.querySelector('#story-text p');
      return paragraph && paragraph.textContent.length > 5;
    }, null, { timeout: 6000 });
    const readPositions = () => page.evaluate(() => ({
      narration: document.getElementById('story-narration').getBoundingClientRect().top,
      text: document.getElementById('story-text').getBoundingClientRect().top,
      length: document.getElementById('story-text').textContent.length,
    }));
    const early = await readPositions();
    await page.waitForTimeout(700);
    const middle = await readPositions();
    await waitChoices(page);
    await page.waitForTimeout(250);
    const final = await readPositions();
    assert.ok(Math.abs(middle.narration - early.narration) < 1.5, 'narration block moved during typing');
    assert.ok(Math.abs(final.narration - early.narration) < 1.5, 'narration block moved after typing');
    assert.ok(Math.abs(middle.text - early.text) < 1.5, 'narration text moved during typing');
    assert.ok(Math.abs(final.text - early.text) < 1.5, 'narration text dropped after typing');
    counters.layout = true;
  } finally {
    await closeContext(context);
  }
});

// ---------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------
async function main() {
  const { server, baseUrl } = await startServer();
  BASE_URL = baseUrl;
  browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--no-sandbox'],
  });
  let passed = 0;
  let failed = 0;
  const failures = [];
  const started = Date.now();
  const selectedTests = process.env.GAME_TEST_FILTER
    ? tests.filter((entry) => entry.name.includes(process.env.GAME_TEST_FILTER))
    : tests;
  if (!selectedTests.length) {
    throw new Error(`GAME_TEST_FILTER matched no tests: ${process.env.GAME_TEST_FILTER}`);
  }
  console.log('GAME E2E');
  for (const entry of selectedTests) {
    try {
      await entry.fn();
      passed += 1;
      console.log(`PASS ${entry.name}`);
    } catch (error) {
      failed += 1;
      failures.push({ name: entry.name, message: error.message });
      console.log(`FAIL ${entry.name}`);
      console.log(`     ${String(error.message).split('\n').join('\n     ')}`);
    }
    for (const context of Array.from(openContexts)) {
      await closeContext(context);
    }
  }
  if (runtimeErrors.length) {
    console.log(`RUNTIME ERRORS (${runtimeErrors.length})`);
    for (const error of runtimeErrors) console.log(`  - ${error}`);
  }
  console.log(
  `SUMMARY groups=${passed}/${selectedTests.length} node=${counters.nodes}/27 choices=${counters.choiceCases}/81 ` +
    `results=${counters.resultCards} deaths=${counters.deathCards} ` +
    `chapterEnds=${counters.chapterEndCards} mainEndings=${counters.mainEndings} clues=${counters.clueCards} ` +
    `images=${counters.assetsImages} audio=${counters.assetsAudio} intro=${counters.introCards} ` +
    `elapsed=${((Date.now() - started) / 1000).toFixed(1)}s`
  );
  if (failures.length || runtimeErrors.length) {
    if (failures.length) {
      console.log('FAILED GROUPS:');
      for (const failure of failures) console.log(`- ${failure.name}: ${failure.message}`);
    }
    process.exitCode = 1;
  }
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

main().catch(async (error) => {
  console.error(error);
  try {
    if (browser) await browser.close();
  } catch {
    // ignore cleanup error
  }
  process.exitCode = 1;
});
