/* 烬夜西苑 · 节点式剧情运行时
 * 剧情数据按幕拆分在 story/ 目录，node 引擎负责三选一、状态、存档、死亡与章节收束。
 */
(function () {
  'use strict';

  var STORY_BASE = './story/';
  var IMAGE_BASE = './assets/art/';
  var SAVE_KEY = 'jinye.story.v1';
  var SEEN_KEY = 'jinye.endings.v1';
  var CHAPTER_END = '__chapter_end__';

  var els = {
    buttonContinue: document.getElementById('title-continue-btn'),

    chapter: document.getElementById('story-chapter'),
    progress: document.getElementById('story-progress'),
    clueBtn: document.getElementById('story-clue-btn'),
    clueCount: document.getElementById('story-clue-count'),
    portraitWrap: document.getElementById('story-portrait-wrap'),
    portrait: document.getElementById('story-portrait'),
    narration: document.getElementById('story-narration'),
    speaker: document.getElementById('story-speaker'),
    text: document.getElementById('story-text'),
    result: document.getElementById('story-result'),
    resultText: document.getElementById('story-result-text'),
    continueBtn: document.getElementById('story-continue-btn'),
    choices: document.getElementById('story-choices'),
    panel: document.getElementById('story-panel'),
    sceneFade: document.getElementById('story-scene-fade'),
    encounter: document.getElementById('story-encounter'),
    characterBtn: document.getElementById('story-character-btn'),
    characterImg: document.getElementById('story-character'),
    encounterPrompt: document.getElementById('story-encounter-prompt'),
    screenFlash: document.getElementById('screen-flash'),

    deathTag: document.getElementById('death-tag'),
    deathTitle: document.getElementById('death-title'),
    deathText: document.getElementById('death-text'),
    deathActions: document.getElementById('death-actions'),
    deathRetry: document.getElementById('death-retry-btn'),
    deathRestart: document.getElementById('death-restart-btn'),
    deathTitleBtn: document.getElementById('death-title-btn'),

    endTag: document.getElementById('story-end-tag'),
    endTitle: document.getElementById('story-end-title'),
    endPage: document.getElementById('story-end-page'),
    endSpeaker: document.getElementById('story-end-speaker'),
    endSummary: document.getElementById('story-end-summary'),
    endNote: document.getElementById('story-end-note'),
    screenEnd: document.getElementById('screen-story-end'),
    endRestart: document.getElementById('story-restart-btn'),
    endTitleBtn: document.getElementById('story-title-btn'),
  };

  var storyNodes = {};
  var chapterByNode = {};
  var chapters = {};
  var chapterOrder = [];
  var firstNodeId = null;
  var clues = {};
  var endings = { main: [], death: [], chapterEnds: {} };
  var loadPromise = null;
  var voices = {};
  var resultVoices = {};
  var deathVoices = {};
  var state = createState();
  var currentNodeId = null;
  var currentNode = null;
  var pendingNext = null;
  var pendingNextChapter = null;
  var endingPager = null;
  var busy = false;
  var typingTimer = null;
  var typingDelayTimer = null;
  var choiceRevealTimer = null;
  var typingRun = 0;
  var playbackRun = 0;
  var typingComplete = false;
  var voiceComplete = true;
  var resultRun = 0;
  var resultStartTimer = null;
  var resultRevealTimer = null;
  var resultTypingComplete = true;
  var resultVoiceComplete = true;
  var resultReady = false;
  var deathRun = 0;
  var deathStartTimer = null;
  var deathRevealTimer = null;
  var deathTypingComplete = true;
  var deathVoiceComplete = true;
  var deathReady = false;
  var flashTimer = null;
  var encounterOpen = false;
  var SCENE_REVEAL_DELAY = 520;
  var CHOICE_REVEAL_DELAY = 450;
  var RESULT_START_DELAY = 320;
  var RESULT_REVEAL_DELAY = 450;
  var DEATH_START_DELAY = 420;
  var DEATH_REVEAL_DELAY = 350;
  var TYPE_SPEED = 42;
  var TARGET_TYPE_RATIO = 0.95;
  var SENTENCE_PAUSE = 3.5;
  var COMMA_PAUSE = 1.5;
  var LINE_GAP = 2.5;

  function createState() {
    return {
      clues: [],
      flags: {},
      danger: 0,
      favor: 0,
      timeLeft: 3,
    };
  }

  function readSeen() {
    try {
      var raw = localStorage.getItem(SEEN_KEY);
      var seen = raw ? JSON.parse(raw) : null;
      if (!seen || typeof seen !== 'object') {
        return { main: [], death: [] };
      }
      return {
        main: Array.isArray(seen.main) ? seen.main : [],
        death: Array.isArray(seen.death) ? seen.death : [],
      };
    } catch (error) {
      return { main: [], death: [] };
    }
  }

  function markSeen(kind, id) {
    var seen = readSeen();
    if (!seen[kind]) {
      seen[kind] = [];
    }
    if (id && seen[kind].indexOf(id) === -1) {
      seen[kind].push(id);
    }
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
    } catch (error) {
      /* 禁用本地存储时仍可继续单次游玩 */
    }
    return seen;
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeState(raw) {
    var next = createState();
    if (!raw || typeof raw !== 'object') {
      return next;
    }
    if (Array.isArray(raw.clues)) {
      next.clues = raw.clues.filter(function (id) {
        return Boolean(clues[id]);
      });
    }
    if (raw.flags && typeof raw.flags === 'object') {
      next.flags = clone(raw.flags);
    }
    ['danger', 'favor', 'timeLeft'].forEach(function (key) {
      if (typeof raw[key] === 'number' && Number.isFinite(raw[key])) {
        next[key] = raw[key];
      }
    });
    return next;
  }

  function fetchJson(fileName) {
    return fetch(STORY_BASE + fileName, { cache: 'no-store' }).then(function (response) {
      if (!response.ok) {
        throw new Error('加载剧情文件失败：' + fileName + '（HTTP ' + response.status + '）');
      }
      return response.json();
    });
  }

  function loadStory() {
    if (loadPromise) {
      return loadPromise;
    }

    loadPromise = fetchJson('index.json')
      .then(function (manifest) {
        if (!manifest || !Array.isArray(manifest.chapters) || !manifest.chapters.length) {
          throw new Error('剧情索引为空');
        }
        return Promise.all([
          fetchJson(manifest.cluesFile || 'clues.json'),
          fetchJson(manifest.endingsFile || 'endings.json'),
          fetchJson(manifest.voicesFile || 'voices.json').catch(function () {
            return {};
          }),
          fetchJson(manifest.resultVoicesFile || 'result-voices.json').catch(function () {
            return {};
          }),
          fetchJson(manifest.deathVoicesFile || 'death-voices.json').catch(function () {
            return {};
          }),
          Promise.all(
            manifest.chapters.map(function (info) {
              return fetchJson(info.file).then(function (chapter) {
                return { info: info, chapter: chapter };
              });
            })
          ),
        ]).then(function (results) {
          clues = results[0] || {};
          endings = results[1] || { main: [], death: [], chapterEnds: {} };
          voices = results[2] && typeof results[2] === 'object' ? results[2] : {};
          resultVoices = results[3] && typeof results[3] === 'object' ? results[3] : {};
          deathVoices = results[4] && typeof results[4] === 'object' ? results[4] : {};
          endings.main = Array.isArray(endings.main) ? endings.main : [];
          endings.death = Array.isArray(endings.death) ? endings.death : [];
          endings.chapterEnds = endings.chapterEnds || {};
          chapterOrder = results[5].map(function (entry) {
            return entry.info.id || entry.chapter.id;
          });

          results[5].forEach(function (entry) {
            var chapter = entry.chapter;
            var chapterId = entry.info.id || chapter.id;
            chapters[chapterId] = {
              id: chapterId,
              title: chapter.title || chapterId,
              nodes: Array.isArray(chapter.nodes) ? chapter.nodes : [],
              final: Boolean(entry.info.final || chapter.final),
            };
            if (!firstNodeId && chapters[chapterId].nodes.length) {
              firstNodeId = chapters[chapterId].nodes[0].id;
            }
            chapters[chapterId].nodes.forEach(function (node) {
              storyNodes[node.id] = node;
              chapterByNode[node.id] = chapterId;
            });
          });

          validateStory();
          preloadPortraits();
          preloadStoryVoices();
          refreshContinueButton();
        });
      })
      .catch(function (error) {
        loadPromise = null;
        throw error;
      });

    return loadPromise;
  }

  function validateStory() {
    var errors = [];
    var ids = Object.keys(storyNodes);

    ids.forEach(function (id) {
      var node = storyNodes[id];
      if (!node || id !== node.id) {
        errors.push(id + '：节点 id 不一致');
        return;
      }
      if (!Array.isArray(node.text) || !node.text.length) {
        errors.push(id + '：缺少正文');
      }
      if (!Array.isArray(node.choices) || node.choices.length !== 3) {
        errors.push(id + '：必须正好有 3 个选项');
        return;
      }
      if (!node.background) {
        errors.push(id + '：缺少背景图 key');
      }
      node.choices.forEach(function (choice, index) {
        if (!choice || !choice.text) {
          errors.push(id + '：第 ' + (index + 1) + ' 个选项缺少文本');
        }
        if (choice && choice.death) {
          if (!endings.death.some(function (item) { return item.id === choice.death; })) {
            errors.push(id + '：死亡结局 ' + choice.death + ' 不存在');
          }
        } else if (choice) {
          if (!choice.next) {
            errors.push(id + '：第 ' + (index + 1) + ' 个选项缺少 next');
          } else if (choice.next === CHAPTER_END) {
            var chapter = chapters[chapterByNode[id]];
            if (!(chapter && chapter.final) && !endings.chapterEnds[chapterByNode[id]]) {
              errors.push(id + '：缺少章节收束 ' + chapterByNode[id]);
            }
          } else if (!storyNodes[choice.next]) {
            errors.push(id + '：next 指向不存在的节点 ' + choice.next);
          }
        }
        if (choice && choice.effects) {
          if (Array.isArray(choice.effects.clues)) {
            choice.effects.clues.forEach(function (clueId) {
              if (!clues[clueId]) {
                errors.push(id + '：线索 ' + clueId + ' 不存在');
              }
            });
          }
        }
      });
    });

    if (!endings.main.length) {
      errors.push('缺少主线结局定义');
    }
    var finalChapters = Object.keys(chapters).filter(function (chapterId) {
      return chapters[chapterId].final;
    });
    if (finalChapters.length !== 1) {
      errors.push('必须有且只有一个终章，当前为 ' + finalChapters.length);
    }

    if (errors.length) {
      throw new Error('剧情数据校验失败：' + errors.slice(0, 8).join('；'));
    }

    console.info(
      '[JinYe] story validated: ' + ids.length + ' nodes, ' +
      Object.keys(chapters).length + ' chapters'
    );
  }

  function preloadPortraits() {
    var loaded = {};
    Object.keys(storyNodes).forEach(function (id) {
      var portrait = storyNodes[id].portrait;
      if (!portrait || loaded[portrait]) {
        return;
      }
      loaded[portrait] = true;
      var image = new Image();
      image.src = IMAGE_BASE + portrait + '.jpg';
    });
  }

  function preloadStoryVoices() {
    if (!window.JinYe || !window.JinYe.preloadVoiceFiles) {
      return;
    }
    var files = [];
    var loaded = {};
    [voices, deathVoices].forEach(function (map) {
      Object.keys(map || {}).forEach(function (key) {
        var file = map[key];
        if (typeof file !== 'string' || !file || loaded[file]) {
          return;
        }
        loaded[file] = true;
        files.push(file);
      });
    });
    if (files.length) {
      window.JinYe.preloadVoiceFiles(files);
    }
  }

  function readSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) {
        return null;
      }
      var save = JSON.parse(raw);
      if (!save || save.version !== 1 || !save.nodeId || !storyNodes[save.nodeId]) {
        return null;
      }
      return save;
    } catch (error) {
      return null;
    }
  }

  function saveGame() {
    if (!currentNodeId) {
      return;
    }
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          version: 1,
          nodeId: currentNodeId,
          state: clone(state),
          savedAt: Date.now(),
        })
      );
    } catch (error) {
      /* 禁用本地存储时仍可继续单次游玩 */
    }
    refreshContinueButton();
  }

  function clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (error) {
      /* ignore */
    }
    refreshContinueButton();
  }

  function refreshContinueButton() {
    if (!els.buttonContinue) {
      return;
    }
    var save = readSave();
    els.buttonContinue.classList.toggle('hidden', !save);
  }

  function applyEffects(effects) {
    if (!effects) {
      return 0;
    }
    var addedClues = 0;
    if (Array.isArray(effects.clues)) {
      effects.clues.forEach(function (clueId) {
        if (clues[clueId] && state.clues.indexOf(clueId) === -1) {
          state.clues.push(clueId);
          addedClues += 1;
        }
      });
    }
    if (effects.flags && typeof effects.flags === 'object') {
      Object.keys(effects.flags).forEach(function (key) {
        state.flags[key] = effects.flags[key];
      });
    }
    if (effects.stats && typeof effects.stats === 'object') {
      Object.keys(effects.stats).forEach(function (key) {
        var value = Number(effects.stats[key]) || 0;
        if (key === 'danger' || key === 'favor' || key === 'timeLeft') {
          state[key] = (Number(state[key]) || 0) + value;
        }
      });
    }
    return addedClues;
  }

  function setParagraphs(container, lines) {
    if (!container) {
      return;
    }
    container.innerHTML = '';
    var list = Array.isArray(lines) ? lines : [lines];
    list.forEach(function (line) {
      if (line === undefined || line === null || line === '') {
        return;
      }
      var p = document.createElement('p');
      p.textContent = line;
      container.appendChild(p);
    });
  }

  function isEncounterNode(node) {
    return Boolean(node && node.portrait && node.speaker && node.speaker !== '旁白');
  }

  function stopNodePlayback() {
    playbackRun += 1;
    resultRun += 1;
    deathRun += 1;
    resultReady = false;
    deathReady = false;
    if (resultStartTimer) {
      clearTimeout(resultStartTimer);
      resultStartTimer = null;
    }
    if (resultRevealTimer) {
      clearTimeout(resultRevealTimer);
      resultRevealTimer = null;
    }
    if (deathStartTimer) {
      clearTimeout(deathStartTimer);
      deathStartTimer = null;
    }
    if (deathRevealTimer) {
      clearTimeout(deathRevealTimer);
      deathRevealTimer = null;
    }
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    if (typingDelayTimer) {
      clearTimeout(typingDelayTimer);
      typingDelayTimer = null;
    }
    if (choiceRevealTimer) {
      clearTimeout(choiceRevealTimer);
      choiceRevealTimer = null;
    }
    typingRun += 1;
    typingComplete = false;
    voiceComplete = true;
    if (els.text) {
      els.text.classList.remove('is-typing');
    }
    if (els.resultText) {
      els.resultText.classList.remove('is-typing');
    }
    if (els.deathText) {
      els.deathText.classList.remove('is-typing');
    }
    if (window.JinYe && window.JinYe.stopVoice) {
      window.JinYe.stopVoice();
    }
  }

  function playVoiceFile(file) {
    if (!file || !window.JinYe || !window.JinYe.playVoice) {
      return Promise.resolve(false);
    }
    var result = window.JinYe.playVoice(file);
    if (result && typeof result.then === 'function') {
      return result;
    }
    return Promise.resolve(true);
  }

  function getVoiceFileDuration(file) {
    if (!file || !window.JinYe || !window.JinYe.getVoiceDuration) {
      return Promise.resolve(0);
    }
    return Promise.resolve(window.JinYe.getVoiceDuration(file)).catch(function () {
      return 0;
    });
  }

  function playNodeVoice(node) {
    return playVoiceFile(node && voices[node.id]);
  }

  function getNodeVoiceDuration(node) {
    return getVoiceFileDuration(node && voices[node.id]);
  }

  function getResultVoiceFile(node, choice) {
    var file = node && choice ? resultVoices[node.id + '.' + choice.id] : '';
    return typeof file === 'string' ? file : '';
  }

  function getDeathVoiceFile(deathId) {
    var file = deathVoices[deathId];
    return typeof file === 'string' ? file : '';
  }

  function computeTypewriterTiming(source, voiceSeconds) {
    var lines = Array.isArray(source)
      ? source.slice()
      : source && Array.isArray(source.text)
        ? source.text.slice()
        : [String(source || '')];
    var events = [];
    var cumulativeUnits = 0;
    lines.forEach(function (line, lineIndex) {
      for (var index = 0; index < line.length; index += 1) {
        var ch = line.charAt(index);
        cumulativeUnits += 1;
        events.push({
          paragraph: lineIndex,
          char: ch,
          at: cumulativeUnits,
        });
        var isFinalChar = lineIndex === lines.length - 1 && index === line.length - 1;
        if (isFinalChar) {
          // The next timer tick finishes typing, so no trailing punctuation pause is needed.
        } else if (ch === '。' || ch === '！' || ch === '？' || ch === '…') {
          cumulativeUnits += SENTENCE_PAUSE;
        } else if (ch === '，' || ch === '；' || ch === '：' || ch === '、') {
          cumulativeUnits += COMMA_PAUSE;
        }
      }
      if (lineIndex < lines.length - 1) {
        cumulativeUnits += LINE_GAP;
      }
    });
    var totalUnits = Math.max(1, cumulativeUnits);
    var targetMs = voiceSeconds > 0 ? voiceSeconds * 1000 * TARGET_TYPE_RATIO : totalUnits * TYPE_SPEED;
    return {
      events: events,
      unitMs: targetMs / totalUnits,
      totalUnits: totalUnits,
      targetMs: targetMs,
    };
  }

  function maybeRevealChoices() {
    if (!currentNode || !typingComplete || !voiceComplete) {
      return;
    }
    if (choiceRevealTimer) {
      return;
    }
    var run = playbackRun;
    var node = currentNode;
    choiceRevealTimer = window.setTimeout(function () {
      choiceRevealTimer = null;
      if (run !== playbackRun || node !== currentNode || !typingComplete || !voiceComplete) {
        return;
      }
      if (els.panel) {
        els.panel.classList.remove('hidden');
      }
      buildChoices(node);
      els.choices.classList.remove('hidden');
    }, CHOICE_REVEAL_DELAY);
  }

  function beginNodePlayback(node) {
    var run = ++playbackRun;
    clearTyping();
    typingComplete = false;
    voiceComplete = false;
    getNodeVoiceDuration(node).then(function (voiceSeconds) {
      if (run !== playbackRun || node !== currentNode) {
        return;
      }
      startTypewriter(node, computeTypewriterTiming(node, voiceSeconds));
      Promise.resolve(playNodeVoice(node)).then(function () {
        if (run !== playbackRun || node !== currentNode) {
          return;
        }
        voiceComplete = true;
        maybeRevealChoices();
      }, function () {
        if (run !== playbackRun || node !== currentNode) {
          return;
        }
        voiceComplete = true;
        maybeRevealChoices();
      });
    }).catch(function () {
      if (run !== playbackRun || node !== currentNode) {
        return;
      }
      startTypewriter(node, computeTypewriterTiming(node, 0));
      Promise.resolve(playNodeVoice(node)).then(function () {
        if (run !== playbackRun || node !== currentNode) {
          return;
        }
        voiceComplete = true;
        maybeRevealChoices();
      }, function () {
        if (run !== playbackRun || node !== currentNode) {
          return;
        }
        voiceComplete = true;
        maybeRevealChoices();
      });
    });
  }

  function playSceneFade() {
    if (!els.sceneFade) {
      return;
    }
    els.sceneFade.classList.remove('is-revealing');
    void els.sceneFade.offsetWidth;
    els.sceneFade.classList.add('is-revealing');
  }

  function flashScreen() {
    if (!els.screenFlash) {
      return;
    }
    els.screenFlash.classList.remove('is-flashing');
    void els.screenFlash.offsetWidth;
    els.screenFlash.classList.add('is-flashing');
    if (flashTimer) {
      clearTimeout(flashTimer);
    }
    flashTimer = window.setTimeout(function () {
      if (els.screenFlash) {
        els.screenFlash.classList.remove('is-flashing');
      }
      flashTimer = null;
    }, 420);
  }

  function showPanel() {
    if (!els.panel) {
      return;
    }
    els.panel.classList.remove('hidden');
    els.panel.classList.remove('is-entering');
    void els.panel.offsetWidth;
    els.panel.classList.add('is-entering');
    window.setTimeout(function () {
      if (els.panel) {
        els.panel.classList.remove('is-entering');
      }
    }, 420);
  }

  function clearTyping() {
    typingRun += 1;
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    if (choiceRevealTimer) {
      clearTimeout(choiceRevealTimer);
      choiceRevealTimer = null;
    }
    typingComplete = false;
    if (els.text) {
      els.text.classList.remove('is-typing');
    }
    if (els.resultText) {
      els.resultText.classList.remove('is-typing');
    }
    if (els.deathText) {
      els.deathText.classList.remove('is-typing');
    }
  }

  function buildChoices(node) {
    els.choices.innerHTML = '';
    node.choices.forEach(function (choice, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice-btn story-choice';
      button.setAttribute('data-story-choice', String(index));

      var number = document.createElement('span');
      number.className = 'choice-num';
      number.textContent = choice.id || ['A', 'B', 'C'][index];

      var content = document.createElement('span');
      content.className = 'choice-text';
      var main = document.createElement('span');
      main.className = 'choice-main';
      main.textContent = choice.text;

      content.appendChild(main);
      button.appendChild(number);
      button.appendChild(content);
      els.choices.appendChild(button);
    });
    if (window.JinYe && window.JinYe.preloadVoiceFiles) {
      var resultFiles = [];
      node.choices.forEach(function (choice) {
        var resultFile = getResultVoiceFile(node, choice);
        if (resultFile) {
          resultFiles.push(resultFile);
        }
      });
      if (resultFiles.length) {
        window.JinYe.preloadVoiceFiles(resultFiles);
      }
    }
  }

  function finishTyping(node, runId) {
    if (runId !== typingRun || node !== currentNode) {
      return;
    }
    typingTimer = null;
    typingComplete = true;
    els.text.classList.remove('is-typing');
    maybeRevealChoices();
  }

  function reserveParagraphHeight(container, lines) {
    if (!container) {
      return;
    }
    container.style.minHeight = '';
    var previousVisibility = container.style.visibility;
    container.style.visibility = 'hidden';
    container.classList.add('is-typing');
    container.innerHTML = '';
    (Array.isArray(lines) ? lines : [String(lines || '')]).forEach(function (line) {
      var paragraph = document.createElement('p');
      paragraph.textContent = line;
      container.appendChild(paragraph);
    });
    var height = container.offsetHeight;
    container.innerHTML = '';
    container.classList.remove('is-typing');
    container.style.visibility = previousVisibility;
    container.style.minHeight = height + 'px';
  }

  function reserveSingleLineHeight(target, text) {
    if (!target) {
      return;
    }
    target.style.minHeight = '';
    var previousVisibility = target.style.visibility;
    target.style.visibility = 'hidden';
    target.textContent = text || '';
    var height = target.offsetHeight;
    target.textContent = '';
    target.style.visibility = previousVisibility;
    target.style.minHeight = height + 'px';
  }

  function startTypewriter(node, timing) {
    clearTyping();
    var runId = typingRun;
    var lines = Array.isArray(node.text) ? node.text.slice() : [String(node.text || '')];
    els.result.classList.add('hidden');
    els.resultText.textContent = '';
    els.choices.innerHTML = '';
    els.choices.classList.add('hidden');
    reserveParagraphHeight(els.text, lines);
    els.text.innerHTML = '';
    var paragraphs = lines.map(function (line) {
      var p = document.createElement('p');
      els.text.appendChild(p);
      return p;
    });
    els.text.classList.add('is-typing');
    var activeTiming = timing || computeTypewriterTiming(node, 0);
    var events = activeTiming.events || [];
    var startedAt =
      window.performance && window.performance.now
        ? window.performance.now()
        : Date.now();
    var eventIndex = 0;

    function step() {
      if (runId !== typingRun) {
        return;
      }
      var current =
        window.performance && window.performance.now
          ? window.performance.now()
          : Date.now();
      var elapsed = current - startedAt;
      while (eventIndex < events.length) {
        var event = events[eventIndex];
        if (event.at * activeTiming.unitMs > elapsed) {
          break;
        }
        paragraphs[event.paragraph].textContent += event.char;
        eventIndex += 1;
      }
      if (eventIndex >= events.length) {
        finishTyping(node, runId);
        return;
      }
      var nextAt = events[eventIndex].at * activeTiming.unitMs;
      typingTimer = window.setTimeout(step, Math.max(4, nextAt - elapsed));
    }

    step();
  }

  function startSingleTypewriter(target, text, timing, onDone) {
    if (!target) {
      if (onDone) {
        onDone();
      }
      return;
    }
    clearTyping();
    var runId = typingRun;
    target.textContent = '';
    target.classList.add('is-typing');
    var activeTiming = timing || computeTypewriterTiming([text], 0);
    var events = activeTiming.events || [];
    var startedAt =
      window.performance && window.performance.now
        ? window.performance.now()
        : Date.now();
    var eventIndex = 0;

    function step() {
      if (runId !== typingRun) {
        return;
      }
      var current =
        window.performance && window.performance.now
          ? window.performance.now()
          : Date.now();
      var elapsed = current - startedAt;
      while (eventIndex < events.length) {
        var event = events[eventIndex];
        if (event.at * activeTiming.unitMs > elapsed) {
          break;
        }
        target.textContent += event.char;
        eventIndex += 1;
      }
      if (eventIndex >= events.length) {
        typingTimer = null;
        target.classList.remove('is-typing');
        if (onDone) {
          onDone();
        }
        return;
      }
      var nextAt = events[eventIndex].at * activeTiming.unitMs;
      typingTimer = window.setTimeout(step, Math.max(4, nextAt - elapsed));
    }

    step();
  }

  function renderNode(node, chapter) {
    els.chapter.textContent = chapter ? chapter.title : '';
    els.progress.textContent = node.title || '';
    els.clueCount.textContent = String(state.clues.length);
    els.speaker.textContent = node.speaker || '旁白';
    els.text.innerHTML = '';
    els.text.style.minHeight = '';
    els.text.classList.remove('is-typing');
    if (els.narration) {
      els.narration.classList.add('hidden');
    }
    els.result.classList.add('hidden');
    els.resultText.textContent = '';
    els.choices.innerHTML = '';
    els.choices.classList.add('hidden');

    if (node.portrait && !isEncounterNode(node)) {
      els.portrait.src = IMAGE_BASE + node.portrait + '.jpg';
      els.portrait.alt = node.speaker || '';
      els.portraitWrap.classList.remove('hidden');
    } else {
      els.portrait.removeAttribute('src');
      els.portraitWrap.classList.add('hidden');
    }
  }

  function showEncounter(node) {
    encounterOpen = false;
    if (els.panel) {
      els.panel.classList.add('hidden');
    }
    if (els.narration) {
      els.narration.classList.add('hidden');
    }
    if (!els.encounter) {
      return;
    }
    els.encounter.classList.remove('hidden');
    els.encounter.classList.remove('is-talking');
    if (els.characterImg) {
      els.characterImg.src = IMAGE_BASE + node.portrait + '.jpg';
      els.characterImg.alt = node.speaker || '';
    }
    if (els.characterBtn) {
      els.characterBtn.setAttribute('aria-label', '点击' + (node.speaker || '人物') + '交谈');
    }
    if (els.encounterPrompt) {
      els.encounterPrompt.textContent = '点击' + (node.speaker || '人物') + '，听对方开口';
      els.encounterPrompt.classList.remove('hidden');
    }
  }

  function revealNarratorScene(node) {
    if (typingDelayTimer) {
      clearTimeout(typingDelayTimer);
    }
    typingDelayTimer = window.setTimeout(function () {
      typingDelayTimer = null;
      if (node !== currentNode) {
        return;
      }
      if (els.panel) {
        els.panel.classList.remove('hidden');
      }
      if (els.narration) {
        els.narration.classList.remove('hidden');
      }
      beginNodePlayback(node);
    }, SCENE_REVEAL_DELAY);
  }

  function openEncounter() {
    if (!currentNode || !isEncounterNode(currentNode)) {
      return;
    }
    if (!encounterOpen) {
      encounterOpen = true;
      if (els.encounter) {
        els.encounter.classList.add('is-talking');
      }
      if (els.encounterPrompt) {
        els.encounterPrompt.classList.add('hidden');
      }
      if (els.narration) {
        els.narration.classList.remove('hidden');
      }
      showPanel();
      beginNodePlayback(currentNode);
    }
  }

  function showNode(id) {
    var node = storyNodes[id];
    if (!node) {
      throw new Error('找不到剧情节点：' + id);
    }
    stopNodePlayback();
    currentNodeId = id;
    currentNode = node;
    pendingNext = null;
    busy = false;
    encounterOpen = false;

    if (window.JinYe) {
      window.JinYe.showScreen('story');
      var target = node.camera || { u: 0.5, v: 0.5, zoom: 1.04 };
      window.JinYe.ensureBackground(node.background, target);
      window.JinYe.enableDrift(target, 0.0012, 0.0008, 0.018);
      if (window.JinYe.Music) {
        window.JinYe.Music.play('explore');
      }
      if (window.JinYe.AudioFX && window.JinYe.AudioFX.transition) {
        window.JinYe.AudioFX.transition();
      }
    }

    playSceneFade();
    renderNode(node, chapters[chapterByNode[id]]);
    if (isEncounterNode(node)) {
      showEncounter(node);
    } else {
      if (els.encounter) {
        els.encounter.classList.add('hidden');
      }
      if (els.panel) {
        els.panel.classList.remove('hidden');
        els.panel.classList.remove('is-entering');
      }
      revealNarratorScene(node);
    }
    saveGame();
  }

  function maybeRevealResultPrompt(run) {
    if (run !== resultRun || !resultTypingComplete || !resultVoiceComplete) {
      return;
    }
    if (resultRevealTimer) {
      return;
    }
    resultRevealTimer = window.setTimeout(function () {
      resultRevealTimer = null;
      if (run !== resultRun || !resultTypingComplete || !resultVoiceComplete) {
        return;
      }
      resultReady = true;
      if (els.continueBtn) {
        els.continueBtn.classList.remove('is-waiting');
      }
    }, RESULT_REVEAL_DELAY);
  }

  function beginResultPlayback(node, choice, run) {
    if (run !== resultRun) {
      return;
    }
    var text = choice.result || '';
    var voiceFile = getResultVoiceFile(node, choice);
    reserveSingleLineHeight(els.resultText, text);
    getVoiceFileDuration(voiceFile).then(function (voiceSeconds) {
      if (run !== resultRun) {
        return;
      }
      startSingleTypewriter(
        els.resultText,
        text,
        computeTypewriterTiming([text], voiceSeconds),
        function () {
          if (run !== resultRun) {
            return;
          }
          resultTypingComplete = true;
          maybeRevealResultPrompt(run);
        }
      );
      Promise.resolve(playVoiceFile(voiceFile)).then(
        function () {
          if (run !== resultRun) {
            return;
          }
          resultVoiceComplete = true;
          maybeRevealResultPrompt(run);
        },
        function () {
          if (run !== resultRun) {
            return;
          }
          resultVoiceComplete = true;
          maybeRevealResultPrompt(run);
        }
      );
    });
  }

  function maybeRevealDeathActions(run) {
    if (run !== deathRun || !deathTypingComplete || !deathVoiceComplete) {
      return;
    }
    if (deathRevealTimer) {
      return;
    }
    deathRevealTimer = window.setTimeout(function () {
      deathRevealTimer = null;
      if (run !== deathRun || !deathTypingComplete || !deathVoiceComplete) {
        return;
      }
      deathReady = true;
      if (els.deathActions) {
        els.deathActions.classList.remove('is-waiting');
      }
    }, DEATH_REVEAL_DELAY);
  }

  function beginDeathPlayback(death, deathId, run) {
    if (run !== deathRun) {
      return;
    }
    var text = death.text || '';
    var voiceFile = getDeathVoiceFile(death.id || deathId);
    reserveSingleLineHeight(els.deathText, text);
    getVoiceFileDuration(voiceFile).then(function (voiceSeconds) {
      if (run !== deathRun) {
        return;
      }
      startSingleTypewriter(
        els.deathText,
        text,
        computeTypewriterTiming([text], voiceSeconds),
        function () {
          if (run !== deathRun) {
            return;
          }
          deathTypingComplete = true;
          maybeRevealDeathActions(run);
        }
      );
      Promise.resolve(playVoiceFile(voiceFile)).then(
        function () {
          if (run !== deathRun) {
            return;
          }
          deathVoiceComplete = true;
          maybeRevealDeathActions(run);
        },
        function () {
          if (run !== deathRun) {
            return;
          }
          deathVoiceComplete = true;
          maybeRevealDeathActions(run);
        }
      );
    });
  }

  function choose(index) {
    if (busy || !currentNodeId) {
      return;
    }
    var node = storyNodes[currentNodeId];
    var choice = node && node.choices[index];
    if (!choice) {
      return;
    }
    if (window.JinYe && window.JinYe.stopVoice) {
      window.JinYe.stopVoice();
    }
    clearTyping();

    if (choice.death) {
      showDeath(choice.death);
      return;
    }

    applyEffects(choice.effects);
    pendingNext = choice.next || CHAPTER_END;
    els.clueCount.textContent = String(state.clues.length);
    if (els.narration) {
      els.narration.classList.add('hidden');
    }
    if (els.panel) {
      els.panel.classList.add('hidden');
    }
    els.choices.innerHTML = '';
    els.choices.classList.add('hidden');
    els.text.innerHTML = '';
    els.text.classList.remove('is-typing');
    resultRun += 1;
    var run = resultRun;
    if (resultStartTimer) {
      window.clearTimeout(resultStartTimer);
      resultStartTimer = null;
    }
    if (resultRevealTimer) {
      window.clearTimeout(resultRevealTimer);
      resultRevealTimer = null;
    }
    resultTypingComplete = false;
    resultVoiceComplete = false;
    resultReady = false;
    els.resultText.textContent = '';
    els.resultText.classList.remove('is-typing');
    els.resultText.style.minHeight = '';
    if (els.continueBtn) {
      els.continueBtn.classList.add('is-waiting');
    }
    els.result.classList.remove('hidden');
    els.result.scrollTop = 0;
    reserveSingleLineHeight(els.resultText, choice.result || '');
    resultStartTimer = window.setTimeout(function () {
      resultStartTimer = null;
      if (run !== resultRun || els.result.classList.contains('hidden')) {
        return;
      }
      beginResultPlayback(node, choice, run);
    }, RESULT_START_DELAY);

    var addedClue = Array.isArray(choice.effects && choice.effects.clues);
    if (addedClue) {
      els.clueBtn.classList.remove('bump');
      void els.clueBtn.offsetWidth;
      els.clueBtn.classList.add('bump');
    }
  }

  function continueAfterChoice() {
    if (busy || pendingNext === null) {
      return;
    }
    var next = pendingNext;
    pendingNext = null;
    els.result.classList.add('hidden');
    busy = true;

    if (next === CHAPTER_END) {
      finishChapter();
      busy = false;
      return;
    }

    try {
      showNode(next);
    } catch (error) {
      busy = false;
      console.error('[JinYe] failed to advance story', error);
    }
  }

  function showDeath(deathId) {
    var death = endings.death.find(function (item) { return item.id === deathId; });
    if (!death) {
      death = {
        tag: '死局',
        title: '未竟之局',
        text: '你倒在了西苑的夜里。',
      };
    }
    markSeen('death', death.id || deathId);
    stopNodePlayback();
    deathRun += 1;
    var run = deathRun;
    if (deathStartTimer) {
      window.clearTimeout(deathStartTimer);
      deathStartTimer = null;
    }
    if (deathRevealTimer) {
      window.clearTimeout(deathRevealTimer);
      deathRevealTimer = null;
    }
    deathTypingComplete = false;
    deathVoiceComplete = false;
    deathReady = false;
    els.deathTag.textContent = death.tag || '死局';
    els.deathTitle.textContent = death.title || '';
    els.deathText.textContent = '';
    els.deathText.classList.remove('is-typing');
    els.deathText.style.minHeight = '';
    if (els.deathActions) {
      els.deathActions.classList.add('is-waiting');
    }
    busy = false;
    if (window.JinYe) {
      window.JinYe.showScreen('death');
      reserveSingleLineHeight(els.deathText, death.text || '');
      if (window.JinYe.AudioFX) {
        if (window.JinYe.AudioFX.death) {
          window.JinYe.AudioFX.death();
        } else if (window.JinYe.AudioFX.boom) {
          window.JinYe.AudioFX.boom();
        }
      }
    }
    deathStartTimer = window.setTimeout(function () {
      deathStartTimer = null;
      if (run !== deathRun) {
        return;
      }
      beginDeathPlayback(death, deathId, run);
    }, DEATH_START_DELAY);
  }

  function finishChapter() {
    stopNodePlayback();
    endingPager = null;
    hideEndingPagerChrome();
    var chapterId = chapterByNode[currentNodeId];
    var chapter = chapters[chapterId];
    if (chapter && chapter.final) {
      finishStory();
      return;
    }
    var chapterEnd = endings.chapterEnds[chapterId];
    if (!chapterEnd) {
      console.error('[JinYe] missing chapter end for ' + chapterId);
      return;
    }
    clearSave();
    currentNodeId = null;
    var orderIndex = chapterOrder.indexOf(chapterId);
    var nextChapterId = orderIndex >= 0 ? chapterOrder[orderIndex + 1] : null;
    pendingNextChapter =
      nextChapterId && chapters[nextChapterId] && chapters[nextChapterId].nodes.length
        ? nextChapterId
        : null;
    if (els.endRestart) {
      els.endRestart.textContent = pendingNextChapter ? '继续下一幕' : '再走一遍';
    }
    els.endTag.textContent = chapterEnd.tag || '';
    els.endTitle.textContent = chapterEnd.title || '';
    setParagraphs(els.endSummary, chapterEnd.text || []);
    els.endNote.textContent = chapterEnd.note || '';
    if (window.JinYe) {
      window.JinYe.showScreen('storyEnd');
      if (window.JinYe.AudioFX && window.JinYe.AudioFX.transition) {
        window.JinYe.AudioFX.transition();
      }
    }
  }

  function continueToNextChapter() {
    var nextChapterId = pendingNextChapter;
    pendingNextChapter = null;
    if (!nextChapterId || !chapters[nextChapterId] || !chapters[nextChapterId].nodes.length) {
      return;
    }
    if (els.endRestart) {
      els.endRestart.textContent = '再走一遍';
    }
    var nextNodeId = chapters[nextChapterId].nodes[0].id;
    if (window.JinYe && window.JinYe.fadeTransition) {
      window.JinYe.fadeTransition(function () {
        showNode(nextNodeId);
      });
    } else {
      showNode(nextNodeId);
    }
  }

  function hasFullProof() {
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

  function resolveMainEnding() {
    if (state.flags.choseSilence) {
      return 'night';
    }
    if (state.flags.choseKnife) {
      return 'knife';
    }
    if (state.flags.publicEvidence && hasFullProof()) {
      return 'true';
    }
    return 'embers';
  }

  function hideEndingPagerChrome() {
    if (els.endPage) {
      els.endPage.textContent = '';
      els.endPage.classList.add('hidden');
    }
    if (els.endSpeaker) {
      els.endSpeaker.textContent = '';
      els.endSpeaker.classList.add('hidden');
    }
  }

  function getEndingPages(ending) {
    if (ending && Array.isArray(ending.pages) && ending.pages.length) {
      return ending.pages;
    }
    var text = ending && ending.text;
    return [{ label: '', speaker: '旁白', text: Array.isArray(text) ? text : [text || ''] }];
  }

  function showEndingPage(index) {
    if (!endingPager) {
      return;
    }
    var pager = endingPager;
    var page = pager.pages[index] || { text: [] };
    var isLast = index >= pager.pages.length - 1;
    pager.index = index;
    els.endTag.textContent = pager.ending.tag || '主线结局';
    els.endTitle.textContent = pager.ending.title || '';
    if (els.endPage) {
      var label = page.label || '';
      els.endPage.textContent = label;
      els.endPage.classList.toggle('hidden', !label);
    }
    if (els.endSpeaker) {
      var speaker = page.speaker || '';
      els.endSpeaker.textContent = speaker;
      els.endSpeaker.classList.toggle('hidden', !speaker);
    }
    setParagraphs(els.endSummary, Array.isArray(page.text) ? page.text : [page.text || '']);
    if (isLast) {
      var seen = markSeen('main', pager.ending.id);
      els.endNote.textContent =
        '主线结局 · 已收集 ' + seen.main.length + ' / ' + endings.main.length +
        ' · 死亡结局 ' + seen.death.length + ' / ' + endings.death.length +
        ' · 全书终';
    } else {
      els.endNote.textContent = '尾声 ' + (index + 1) + ' / ' + pager.pages.length;
    }
    if (els.endRestart) {
      els.endRestart.textContent = isLast ? '再走一遍' : '继续';
    }
    if (els.screenEnd) {
      els.screenEnd.scrollTop = 0;
    }
  }

  function finishStory() {
    stopNodePlayback();
    var endingId = resolveMainEnding();
    var ending = endings.main.find(function (item) { return item.id === endingId; });
    if (!ending) {
      console.error('[JinYe] missing main ending ' + endingId);
      return;
    }
    clearSave();
    currentNodeId = null;
    pendingNextChapter = null;
    endingPager = { ending: ending, pages: getEndingPages(ending), index: 0 };
    showEndingPage(0);
    if (window.JinYe) {
      window.JinYe.showScreen('storyEnd');
      if (window.JinYe.AudioFX && window.JinYe.AudioFX.transition) {
        window.JinYe.AudioFX.transition();
      }
    }
  }

  function openJournal() {
    if (!window.JinYe) {
      return;
    }
    if (!state.clues.length) {
      window.JinYe.openModal({
        tag: '卷宗',
        title: '还没有记下什么',
        body: '这座院子还很安静。\n先去看看石井、枯树，或者那扇正殿的门。',
        actions: [{ label: '合上卷宗', variant: 'btn-ghost', onClick: window.JinYe.closeModal }],
      });
      return;
    }

    var list = document.createElement('div');
    list.className = 'hub-list';
    state.clues.forEach(function (clueId) {
      var clue = clues[clueId];
      if (!clue) {
        return;
      }
      var item = document.createElement('div');
      item.className = 'hub-item';

      var tag = document.createElement('p');
      tag.className = 'hub-item-tag';
      tag.textContent = clue.tag || '';

      var title = document.createElement('p');
      title.className = 'hub-item-title';
      title.textContent = clue.title || '';

      var text = document.createElement('p');
      text.className = 'hub-item-text';
      text.textContent = clue.text || '';

      item.appendChild(tag);
      item.appendChild(title);
      item.appendChild(text);
      list.appendChild(item);
    });

    window.JinYe.openModal({
      tag: '卷宗',
      title: '已录信息',
      body: list,
      actions: [{ label: '合上卷宗', variant: 'btn-ghost', onClick: window.JinYe.closeModal }],
    });
  }

  function resumeMusic() {
    if (!window.JinYe) {
      return;
    }
    if (window.JinYe.AudioFX) {
      window.JinYe.AudioFX.start();
    }
    if (window.JinYe.state) {
      window.JinYe.state.started = true;
    }
    if (window.JinYe.Music) {
      window.JinYe.Music.start();
      window.JinYe.Music.play('explore');
    }
    if (window.JinYe.refreshSoundBtn) {
      window.JinYe.refreshSoundBtn();
    }
  }

  function startStory() {
    return loadStory().then(function () {
      if (!firstNodeId) {
        throw new Error('没有可用的剧情节点');
      }
      if (!window.JinYe) {
        throw new Error('游戏宿主接口未就绪');
      }
      clearSave();
      state = createState();
      currentNodeId = null;
      pendingNext = null;
      pendingNextChapter = null;
      if (els.endRestart) {
        els.endRestart.textContent = '再走一遍';
      }
      busy = false;
      if (els.buttonContinue) {
        els.buttonContinue.classList.add('hidden');
      }
      resumeMusic();
      showNode(firstNodeId);
    });
  }

  function resumeStory() {
    return loadStory().then(function () {
      var save = readSave();
      if (!save) {
        return startStory();
      }
      if (!window.JinYe) {
        throw new Error('游戏宿主接口未就绪');
      }
      state = normalizeState(save.state);
      pendingNext = null;
      pendingNextChapter = null;
      busy = false;
      resumeMusic();
      if (els.buttonContinue) {
        els.buttonContinue.classList.add('hidden');
      }
      if (window.JinYe.fadeTransition) {
        window.JinYe.fadeTransition(function () {
          showNode(save.nodeId);
        });
      } else {
        showNode(save.nodeId);
      }
      return undefined;
    });
  }

  function restartStory() {
    clearSave();
    state = createState();
    currentNodeId = null;
    pendingNext = null;
    pendingNextChapter = null;
    endingPager = null;
    hideEndingPagerChrome();
    if (els.endRestart) {
      els.endRestart.textContent = '再走一遍';
    }
    busy = false;
    if (!window.JinYe) {
      return;
    }
    if (window.JinYe.fadeTransition) {
      window.JinYe.fadeTransition(function () {
        showNode(firstNodeId);
      });
    } else {
      showNode(firstNodeId);
    }
  }

  function returnToTitle() {
    if (!window.JinYe) {
      return;
    }
    stopNodePlayback();
    pendingNextChapter = null;
    endingPager = null;
    hideEndingPagerChrome();
    window.JinYe.prepareNewRun();
    var go = function () {
      window.JinYe.showTitle();
      refreshContinueButton();
    };
    if (window.JinYe.fadeTransition) {
      window.JinYe.fadeTransition(go);
    } else {
      go();
    }
  }

  function handleResultClick(event) {
    if (!els.result || els.result.classList.contains('hidden') || !resultReady) {
      return;
    }
    continueAfterChoice();
  }

  function bindEvents() {
    if (els.buttonContinue) {
      els.buttonContinue.addEventListener('click', function () {
        resumeStory().catch(function (error) {
          console.error('[JinYe] resume failed', error);
        });
      });
    }

    if (els.choices) {
      els.choices.addEventListener('click', function (event) {
        var target = event.target;
        var button = target && target.closest ? target.closest('[data-story-choice]') : null;
        if (!button) {
          return;
        }
        choose(Number(button.getAttribute('data-story-choice')));
      });
    }

    if (els.characterBtn) {
      els.characterBtn.addEventListener('click', openEncounter);
    }

    if (els.result) {
      els.result.addEventListener('click', handleResultClick);
    }
    if (els.clueBtn) {
      els.clueBtn.addEventListener('click', openJournal);
    }
    if (els.deathRetry) {
      els.deathRetry.addEventListener('click', function () {
        if (currentNodeId) {
          showNode(currentNodeId);
        }
      });
    }
    if (els.deathRestart) {
      els.deathRestart.addEventListener('click', restartStory);
    }
    if (els.deathTitleBtn) {
      els.deathTitleBtn.addEventListener('click', returnToTitle);
    }
    if (els.endRestart) {
      els.endRestart.addEventListener('click', function () {
        if (endingPager) {
          if (endingPager.index < endingPager.pages.length - 1) {
            showEndingPage(endingPager.index + 1);
          } else {
            restartStory();
          }
          return;
        }
        if (pendingNextChapter) {
          continueToNextChapter();
        } else {
          restartStory();
        }
      });
    }
    if (els.endTitleBtn) {
      els.endTitleBtn.addEventListener('click', returnToTitle);
    }
  }

  function init() {
    bindEvents();
    loadStory().catch(function (error) {
      console.error('[JinYe] story load failed', error);
    });
    window.JinYeStory = {
      start: startStory,
      resume: resumeStory,
      hasSave: function () {
        return Boolean(readSave());
      },
    };
  }

  init();
})();
