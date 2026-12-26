/* 夜话书场 · 通用卷宗引擎 */
(function () {
  'use strict';

  var script = document.currentScript;
  var app = document.getElementById('app');
  var storyUrl = script && script.dataset.story ? script.dataset.story : './story.json';
  var VOLUME_KEY = 'jinye.bgmVolume';
  var SAVE_PREFIX = 'jinye.volume.';

  var els = {};
  var story = null;
  var nodeById = {};
  var state = { clues: [], started: false, busy: false };
  var currentNode = null;
  var pendingNext = null;
  var currentChoice = null;

  var nodeRun = 0;
  var resultRun = 0;
  var typingRun = 0;
  var typingTimer = null;
  var choiceTimer = null;
  var nodeTypingComplete = false;
  var nodeVoiceComplete = false;
  var resultTypingComplete = true;
  var resultVoiceComplete = true;
  var resultReady = false;

  var bgm = null;
  var bgmVolume = 0.3;
  var bgmStarted = false;
  var entryAudioContext = null;
  var voiceAudio = new Audio();
  voiceAudio.preload = 'auto';
  var voiceWaiters = [];
  var voiceClipCache = {};
  var voiceDurationCache = {};
  var voiceDurationPending = {};
  voiceAudio.addEventListener('ended', finishVoiceWaiters);
  voiceAudio.addEventListener('error', finishVoiceWaiters);

  var TYPE_DELAY_RATIO = 0.95;
  var TYPE_SPEED = 42;
  var SENTENCE_PAUSE = 3.5;
  var COMMA_PAUSE = 1.5;
  var LINE_GAP = 2.5;
  var CHOICE_DELAY = 420;

  var NOTE_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l10-2v13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="16.5" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

  function bootstrap() {
    if (!app) {
      return;
    }
    app.innerHTML = skeleton();
    cacheElements();
    wireEvents();

    fetch(new URL(storyUrl, window.location.href).href, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(init)
      .catch(function (error) {
        showFatal(error);
      });
  }

  function skeleton() {
    return (
      '<div class="bg-layer" id="bg-layer"></div>' +
      '<div class="vignette"></div>' +
      '<header class="topbar">' +
        '<div class="topbar-left">' +
          '<span class="topbar-title" id="topbar-title"></span>' +
          '<span class="badge" id="topbar-badge"></span>' +
        '</div>' +
        '<div class="topbar-actions">' +
          '<button class="clue-btn hidden" id="clue-btn" type="button"><span id="clue-label"></span><b id="clue-count">0</b></button>' +
          '<button class="icon-btn hidden" id="music-btn" type="button" aria-label="背景音乐音量"></button>' +
        '</div>' +
      '</header>' +
      '<section class="screen title-screen" id="screen-title">' +
        '<div class="title-content">' +
          '<p class="title-kicker" id="title-kicker"></p>' +
          '<h1 class="title-main" id="title-main"></h1>' +
          '<p class="title-tagline" id="title-tagline"></p>' +
          '<div class="title-actions">' +
            '<button class="enter-btn" id="enter-btn" type="button">入卷</button>' +
            '<button class="ghost-btn resume-btn hidden" id="resume-btn" type="button">继续阅读</button>' +
          '</div>' +
          '<p class="title-footer" id="title-footer"></p>' +
        '</div>' +
      '</section>' +
      '<section class="screen story-screen hidden" id="screen-story">' +
        '<div class="story-bottom">' +
          '<div class="story-card">' +
            '<div class="story-meta"><span class="story-speaker" id="story-speaker"></span><span class="story-chapter" id="story-chapter"></span><span class="story-act" id="story-act"></span></div>' +
            '<div class="story-text" id="story-text"></div>' +
          '</div>' +
          '<div class="choices hidden" id="choices"></div>' +
        '</div>' +
      '</section>' +
      '<section class="screen ending-screen hidden" id="screen-ending">' +
        '<div class="ending-scroll">' +
          '<div class="ending-card">' +
            '<p class="ending-tag" id="ending-tag"></p>' +
            '<h2 class="ending-title" id="ending-title"></h2>' +
            '<div class="ending-text" id="ending-text"></div>' +
            '<div class="ending-actions"><button class="ghost-btn" id="restart-btn" type="button">再走一遍</button></div>' +
            '<p class="ending-note" id="ending-note"></p>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="overlay hidden" id="result-layer">' +
        '<div class="result-card">' +
          '<div class="result-kicker">结果</div>' +
          '<div class="result-text" id="result-text"></div>' +
          '<button class="continue-btn is-waiting" id="continue-btn" type="button">轻按屏幕继续</button>' +
        '</div>' +
      '</div>' +
      '<div class="overlay modal-layer hidden" id="clue-modal" role="dialog" aria-modal="true">' +
        '<div class="modal-panel">' +
          '<div class="modal-head"><h2 class="modal-title" id="clue-title"></h2><button class="close-btn" id="clue-close" type="button" aria-label="关闭">×</button></div>' +
          '<div id="clue-list"></div>' +
        '</div>' +
      '</div>' +
      '<div class="overlay modal-layer hidden" id="music-modal" role="dialog" aria-modal="true">' +
        '<div class="modal-panel music-panel">' +
          '<div class="modal-head"><h2 class="modal-title">背景音乐</h2><button class="close-btn" id="music-close" type="button" aria-label="关闭">×</button></div>' +
          '<p class="music-note">只调节背景音乐，不影响旁白与提示音。</p>' +
          '<div class="volume-head"><span>音量</span><b id="volume-value">30%</b></div>' +
          '<input class="volume-slider" id="volume-slider" type="range" min="0" max="100" step="1" value="30" aria-label="背景音乐音量" />' +
          '<p class="volume-hint">默认 30%，设置会保存在本地。</p>' +
        '</div>' +
      '</div>'
    );
  }

  function cacheElements() {
    var ids = [
      'bg-layer', 'topbar-title', 'topbar-badge', 'clue-btn', 'clue-label', 'clue-count', 'music-btn',
      'screen-title', 'title-kicker', 'title-main', 'title-tagline', 'enter-btn', 'resume-btn', 'title-footer',
      'screen-story', 'story-speaker', 'story-chapter', 'story-act', 'story-text', 'choices',
      'screen-ending', 'ending-tag', 'ending-title', 'ending-text', 'restart-btn', 'ending-note',
      'result-layer', 'result-text', 'continue-btn',
      'clue-modal', 'clue-title', 'clue-close', 'clue-list',
      'music-modal', 'music-close', 'volume-value', 'volume-slider',
    ];
    ids.forEach(function (id) {
      els[id.replace(/-([a-z])/g, function (_, letter) {
        return letter.toUpperCase();
      })] = document.getElementById(id);
    });
  }

  function wireEvents() {
    els.enterBtn.addEventListener('click', enterStory);
    els.resumeBtn.addEventListener('click', continueStory);
    els.clueBtn.addEventListener('click', openClues);
    els.clueClose.addEventListener('click', closeClues);
    els.musicBtn.addEventListener('click', openMusicPanel);
    els.musicClose.addEventListener('click', closeMusicPanel);
    els.restartBtn.addEventListener('click', restartStory);
    els.resultLayer.addEventListener('click', advanceResult);
    els.volumeSlider.addEventListener('input', function () {
      setBgmVolume(Number(els.volumeSlider.value) / 100, true);
    });

    [els.clueModal, els.musicModal].forEach(function (modal) {
      modal.addEventListener('click', function (event) {
        if (event.target === modal) {
          closeClues();
          closeMusicPanel();
        }
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        closeClues();
        closeMusicPanel();
      }
    });
  }

  function init(data) {
    story = data;
    nodeById = {};
    (story.nodes || []).forEach(function (node) {
      nodeById[node.id] = node;
    });
    document.body.dataset.theme = story.id;
    document.title = story.title + ' · ' + (story.badge || '完整版');
    els.topbarTitle.textContent = '夜话书场';
    els.topbarBadge.textContent = story.badge || '完整版';
    els.titleKicker.textContent = story.subtitle || '';
    els.titleMain.textContent = story.title;
    els.titleTagline.textContent = story.tagline || '';
    els.titleFooter.textContent = story.footer || '完整版 · 感谢入卷';
    els.endingNote.textContent = story.endingNote || '全书终 · 感谢入卷';
    els.clueLabel.textContent = story.clueLabel || '线索';
    els.musicBtn.innerHTML = NOTE_ICON;
    els.clueTitle.textContent = story.clueLabel === '证物' ? '案上证物' : '已录线索';
    bgmVolume = readStoredVolume();

    var bgmAudio = new Audio(story.bgm || '');
    bgmAudio.loop = true;
    bgmAudio.preload = 'auto';
    bgmAudio.volume = bgmVolume;
    bgm = bgmAudio;
    updateVolumeUi();

    preloadStoryImages();
    showScreen('title');
    setBackground(story.cover);
    updateClueUi();
    refreshTitleActions();
  }

  function preloadStoryImages() {
    var sources = [story.cover];
    (story.nodes || []).forEach(function (node) {
      if (node.image) {
        sources.push(node.image);
      }
    });
    sources.forEach(function (src) {
      if (!src) {
        return;
      }
      var image = new Image();
      image.src = src;
    });
  }

  function setBackground(src) {
    if (!src || !els.bgLayer) {
      return;
    }
    els.bgLayer.style.backgroundImage = 'url("' + String(src).replace(/"/g, '%22') + '")';
  }

  function showScreen(name) {
    document.body.dataset.screen = name;
    els.screenTitle.classList.toggle('hidden', name !== 'title');
    els.screenStory.classList.toggle('hidden', name !== 'story');
    els.screenEnding.classList.toggle('hidden', name !== 'ending');
    els.clueBtn.classList.toggle('hidden', name === 'title');
    els.musicBtn.classList.toggle('hidden', name === 'title');
  }

  function saveKey() {
    return SAVE_PREFIX + (story && story.id ? story.id : 'volume') + '.v1';
  }

  function readSaved() {
    if (!story) {
      return null;
    }
    try {
      var raw = window.localStorage.getItem(saveKey());
      if (!raw) {
        return null;
      }
      var saved = JSON.parse(raw);
      if (!saved || !saved.nodeId || !nodeById[saved.nodeId]) {
        return null;
      }
      return saved;
    } catch (error) {
      return null;
    }
  }

  function writeSave() {
    if (!story || !currentNode) {
      return;
    }
    try {
      window.localStorage.setItem(saveKey(), JSON.stringify({
        nodeId: currentNode.id,
        clues: state.clues,
        updatedAt: Date.now(),
      }));
    } catch (error) {
      /* ignore */
    }
  }

  function clearSave() {
    if (!story) {
      return;
    }
    try {
      window.localStorage.removeItem(saveKey());
    } catch (error) {
      /* ignore */
    }
  }

  function refreshTitleActions() {
    var saved = readSaved();
    if (els.resumeBtn) {
      els.resumeBtn.classList.toggle('hidden', !saved);
    }
    if (els.enterBtn) {
      els.enterBtn.textContent = saved ? '从头开始' : '入卷';
    }
  }

  /* =========================================================
   * 标题、进入、重来
   * ======================================================= */

  function enterStory() {
    if (state.started) {
      return;
    }
    clearSave();
    state.started = true;
    state.clues = [];
    state.busy = false;
    updateClueUi();
    playEntryChime();
    startBgm();
    showNode(story.start);
  }

  function continueStory() {
    var saved = readSaved();
    if (!saved) {
      return;
    }
    state.started = true;
    state.clues = (saved.clues || []).filter(function (id) {
      return Boolean(story.clues && story.clues[id]);
    });
    state.busy = false;
    updateClueUi();
    startBgm();
    showNode(saved.nodeId);
  }

  function restartStory() {
    hideEnding();
    clearSave();
    state.clues = [];
    state.busy = false;
    updateClueUi();
    showNode(story.start);
  }

  function startBgm() {
    if (!bgm || bgmStarted) {
      return;
    }
    bgmStarted = true;
    bgm.volume = bgmVolume;
    try {
      var promise = bgm.play();
      if (promise && promise.catch) {
        promise.catch(function () {});
      }
    } catch (error) {
      /* ignore */
    }
  }

  function playEntryChime() {
    try {
      var AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) {
        return;
      }
      entryAudioContext = entryAudioContext || new AudioCtor();
      if (entryAudioContext.state === 'suspended') {
        entryAudioContext.resume();
      }
      var at = entryAudioContext.currentTime + 0.01;
      [98, 146.83, 196, 293.66].forEach(function (frequency, index) {
        var oscillator = entryAudioContext.createOscillator();
        var gain = entryAudioContext.createGain();
        oscillator.type = index === 0 ? 'triangle' : 'sine';
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.13 / (index + 1), at + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.8 + index * 0.12);
        oscillator.connect(gain);
        gain.connect(entryAudioContext.destination);
        oscillator.start(at);
        oscillator.stop(at + 2.2);
      });
    } catch (error) {
      /* ignore */
    }
  }

  /* =========================================================
   * 节点播放与三选一
   * ======================================================= */

  function showNode(id) {
    var node = nodeById[id];
    if (!node) {
      showFatal(new Error('找不到剧情节点：' + id));
      return;
    }
    nodeRun += 1;
    resultRun += 1;
    clearTyping();
    clearChoiceTimer();
    stopVoice();
    currentNode = node;
    nodeTypingComplete = false;
    nodeVoiceComplete = false;
    resultReady = false;
    state.busy = false;
    pendingNext = null;
    els.choices.innerHTML = '';
    els.choices.classList.add('hidden');
    els.resultLayer.classList.add('hidden');
    els.continueBtn.classList.add('is-waiting');
    hideEnding();
    setBackground(node.image || story.cover);
    els.storySpeaker.textContent = node.speaker || '旁白';
    if (els.storyChapter) {
      els.storyChapter.textContent = story.chapters && node.chapter
        ? '第 ' + node.chapter + ' / ' + story.chapters.length + ' 章'
        : '';
    }
    els.storyAct.textContent = node.title || '';
    els.storyText.innerHTML = '';
    showScreen('story');
    writeSave();

    var run = nodeRun;
    getVoiceDuration(node.voice).then(function (duration) {
      if (run !== nodeRun) {
        return;
      }
      typeInto(els.storyText, node.text, computeTiming(node.text, duration), function () {
        if (run !== nodeRun) {
          return;
        }
        nodeTypingComplete = true;
        maybeRevealChoices(run);
      });
      Promise.resolve(playVoice(node.voice)).then(function () {
        if (run !== nodeRun) {
          return;
        }
        nodeVoiceComplete = true;
        maybeRevealChoices(run);
      }, function () {
        if (run !== nodeRun) {
          return;
        }
        nodeVoiceComplete = true;
        maybeRevealChoices(run);
      });
    }).catch(function () {
      if (run !== nodeRun) {
        return;
      }
      typeInto(els.storyText, node.text, computeTiming(node.text, 0), function () {
        if (run !== nodeRun) {
          return;
        }
        nodeTypingComplete = true;
        maybeRevealChoices(run);
      });
      nodeVoiceComplete = true;
      maybeRevealChoices(run);
    });
  }

  function maybeRevealChoices(run) {
    if (run !== nodeRun || !currentNode || !nodeTypingComplete || !nodeVoiceComplete) {
      return;
    }
    if (choiceTimer) {
      clearTimeout(choiceTimer);
    }
    choiceTimer = window.setTimeout(function () {
      choiceTimer = null;
      if (run !== nodeRun || !currentNode || !nodeTypingComplete || !nodeVoiceComplete) {
        return;
      }
      buildChoices(currentNode);
    }, CHOICE_DELAY);
  }

  function buildChoices(node) {
    els.choices.innerHTML = '';
    node.choices.forEach(function (choice, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice-btn story-choice';
      button.style.animationDelay = (index * 70) + 'ms';

      var number = document.createElement('span');
      number.className = 'choice-num';
      number.textContent = choice.id || ['A', 'B', 'C'][index];

      var text = document.createElement('span');
      text.className = 'choice-text';
      text.textContent = choice.text;

      button.appendChild(number);
      button.appendChild(text);
      button.addEventListener('click', function () {
        choose(choice);
      });
      els.choices.appendChild(button);
    });
    els.choices.classList.remove('hidden');
  }

  function choose(choice) {
    if (!currentNode || state.busy) {
      return;
    }
    state.busy = true;
    clearChoiceTimer();
    els.choices.classList.add('hidden');
    addClues(choice.clues);
    writeSave();

    if (choice.ending) {
      var ending = resolveEnding(choice);
      showEnding(ending);
      return;
    }
    showResult(choice);
  }

  /* =========================================================
   * 结果卡
   * ======================================================= */

  function showResult(choice) {
    resultRun += 1;
    var run = resultRun;
    clearTyping();
    stopVoice();
    currentChoice = choice;
    pendingNext = choice.next || null;
    resultTypingComplete = false;
    resultVoiceComplete = false;
    resultReady = false;
    els.resultText.innerHTML = '';
    els.continueBtn.classList.add('is-waiting');
    els.resultLayer.classList.remove('hidden');

    var duration = getVoiceDuration(choice.resultVoice);
    duration.then(function (voiceSeconds) {
      if (run !== resultRun) {
        return;
      }
      typeInto(els.resultText, [choice.result || ''], computeTiming([choice.result || ''], voiceSeconds), function () {
        if (run !== resultRun) {
          return;
        }
        resultTypingComplete = true;
        maybeResultReady(run);
      });
      return Promise.resolve(playVoice(choice.resultVoice)).then(function () {
        if (run !== resultRun) {
          return;
        }
        resultVoiceComplete = true;
        maybeResultReady(run);
      }, function () {
        if (run !== resultRun) {
          return;
        }
        resultVoiceComplete = true;
        maybeResultReady(run);
      });
    }).catch(function () {
      if (run !== resultRun) {
        return;
      }
      typeInto(els.resultText, [choice.result || ''], computeTiming([choice.result || ''], 0), function () {
        if (run !== resultRun) {
          return;
        }
        resultTypingComplete = true;
        maybeResultReady(run);
      });
      resultVoiceComplete = true;
      maybeResultReady(run);
    });
  }

  function maybeResultReady(run) {
    if (run !== resultRun || !resultTypingComplete || !resultVoiceComplete) {
      return;
    }
    resultReady = true;
    state.busy = false;
    els.continueBtn.classList.remove('is-waiting');
  }

  function advanceResult() {
    if (!resultReady) {
      return;
    }
    resultReady = false;
    state.busy = true;
    els.resultLayer.classList.add('hidden');
    var next = pendingNext;
    pendingNext = null;
    if (next) {
      showNode(next);
    }
  }

  /* =========================================================
   * 结局
   * ======================================================= */

  function resolveEnding(choice) {
    var id = choice.ending;
    var requiredAll = choice.requiresAll || [];
    var requiredAny = choice.requiresAny || [];
    var allOk = requiredAll.every(function (clue) {
      return state.clues.indexOf(clue) !== -1;
    });
    var anyOk = requiredAny.length === 0 || requiredAny.some(function (clue) {
      return state.clues.indexOf(clue) !== -1;
    });
    if (!allOk || !anyOk) {
      id = choice.fallback || id;
    }
    return story.endings && story.endings[id] ? story.endings[id] : null;
  }

  function showEnding(ending) {
    if (!ending) {
      showFatal(new Error('找不到结局'));
      return;
    }
    nodeRun += 1;
    resultRun += 1;
    clearChoiceTimer();
    clearTyping();
    stopVoice();
    clearSave();
    els.resultLayer.classList.add('hidden');
    els.choices.classList.add('hidden');
    state.busy = false;
    if (currentNode && currentNode.image) {
      setBackground(currentNode.image);
    }
    els.endingTag.textContent = ending.tag || '结局';
    els.endingTitle.textContent = ending.title || '';
    els.endingText.innerHTML = '';
    (ending.text || []).forEach(function (line) {
      var paragraph = document.createElement('p');
      paragraph.textContent = line;
      els.endingText.appendChild(paragraph);
    });
    els.screenEnding.classList.remove('hidden');
    els.screenStory.classList.add('hidden');
    els.screenTitle.classList.add('hidden');
    showScreen('ending');
    els.screenEnding.scrollTop = 0;
    els.clueBtn.classList.remove('hidden');
    els.musicBtn.classList.remove('hidden');
  }

  function hideEnding() {
    if (els.screenEnding) {
      els.screenEnding.classList.add('hidden');
    }
  }

  /* =========================================================
   * 线索/证物
   * ======================================================= */

  function addClues(ids) {
    var added = false;
    (ids || []).forEach(function (id) {
      if (id && state.clues.indexOf(id) === -1) {
        state.clues.push(id);
        added = true;
      }
    });
    if (added) {
      updateClueUi(true);
    }
  }

  function updateClueUi(bump) {
    els.clueCount.textContent = String(state.clues.length);
    if (bump) {
      els.clueBtn.classList.remove('bump');
      void els.clueBtn.offsetWidth;
      els.clueBtn.classList.add('bump');
    }
  }

  function openClues() {
    els.clueList.innerHTML = '';
    if (!state.clues.length) {
      var empty = document.createElement('p');
      empty.className = 'clue-empty';
      empty.textContent = story.clueEmpty || '暂时还没有可用的线索。';
      els.clueList.appendChild(empty);
    } else {
      state.clues.forEach(function (id) {
        var clue = story.clues && story.clues[id];
        if (!clue) {
          return;
        }
        var card = document.createElement('div');
        card.className = 'clue-card';

        var tag = document.createElement('p');
        tag.className = 'clue-tag';
        tag.textContent = clue.tag || '';
        card.appendChild(tag);

        var title = document.createElement('p');
        title.className = 'clue-title';
        title.textContent = clue.title || '';
        card.appendChild(title);

        var text = document.createElement('p');
        text.className = 'clue-text';
        text.textContent = clue.text || '';
        card.appendChild(text);

        els.clueList.appendChild(card);
      });
    }
    els.clueModal.classList.remove('hidden');
  }

  function closeClues() {
    els.clueModal.classList.add('hidden');
  }

  /* =========================================================
   * 背景音乐与音量
   * ======================================================= */

  function readStoredVolume() {
    try {
      var stored = window.localStorage.getItem(VOLUME_KEY);
      if (stored !== null) {
        var parsed = Number(stored);
        if (Number.isFinite(parsed)) {
          return Math.min(1, Math.max(0, parsed));
        }
      }
    } catch (error) {
      /* ignore */
    }
    return 0.3;
  }

  function setBgmVolume(next, persist) {
    var value = Number(next);
    if (!Number.isFinite(value)) {
      return;
    }
    bgmVolume = Math.min(1, Math.max(0, value));
    if (bgm) {
      bgm.volume = bgmVolume;
    }
    if (persist) {
      try {
        window.localStorage.setItem(VOLUME_KEY, String(bgmVolume));
      } catch (error) {
        /* ignore */
      }
    }
    updateVolumeUi();
  }

  function updateVolumeUi() {
    var percent = Math.round(bgmVolume * 100);
    if (els.volumeSlider) {
      els.volumeSlider.value = String(percent);
    }
    if (els.volumeValue) {
      els.volumeValue.textContent = percent + '%';
    }
    if (els.musicBtn) {
      els.musicBtn.classList.toggle('is-muted', percent <= 0);
      els.musicBtn.setAttribute('aria-label', '背景音乐音量 ' + percent + '%');
    }
  }

  function openMusicPanel() {
    updateVolumeUi();
    els.musicModal.classList.remove('hidden');
  }

  function closeMusicPanel() {
    els.musicModal.classList.add('hidden');
  }

  /* =========================================================
   * 配音、打字机与计时
   * ======================================================= */

  function computeTiming(source, voiceSeconds) {
    var lines = Array.isArray(source) ? source.slice() : [String(source || '')];
    var events = [];
    var units = 0;
    lines.forEach(function (line, lineIndex) {
      for (var i = 0; i < line.length; i += 1) {
        var ch = line.charAt(i);
        units += 1;
        events.push({ paragraph: lineIndex, char: ch, at: units });
        var isFinal = lineIndex === lines.length - 1 && i === line.length - 1;
        if (isFinal) {
          /* no trailing pause */
        } else if (ch === '。' || ch === '！' || ch === '？' || ch === '…') {
          units += SENTENCE_PAUSE;
        } else if (ch === '，' || ch === '；' || ch === '：' || ch === '、') {
          units += COMMA_PAUSE;
        }
      }
      if (lineIndex < lines.length - 1) {
        units += LINE_GAP;
      }
    });
    var totalUnits = Math.max(1, units);
    var targetMs = voiceSeconds > 0 ? voiceSeconds * 1000 * TYPE_DELAY_RATIO : totalUnits * TYPE_SPEED;
    return { events: events, unitMs: targetMs / totalUnits };
  }

  function reserveParagraphHeight(container, lines) {
    if (!container) {
      return;
    }
    container.style.minHeight = '';
    var previousVisibility = container.style.visibility;
    container.style.visibility = 'hidden';
    container.innerHTML = '';
    (Array.isArray(lines) ? lines : [String(lines || '')]).forEach(function (line) {
      var paragraph = document.createElement('p');
      paragraph.textContent = line;
      container.appendChild(paragraph);
    });
    var height = container.offsetHeight;
    container.innerHTML = '';
    container.style.visibility = previousVisibility;
    container.style.minHeight = height + 'px';
  }

  function typeInto(container, lines, timing, onDone) {
    if (!container) {
      if (onDone) {
        onDone();
      }
      return;
    }
    clearTyping();
    var run = typingRun;
    var list = Array.isArray(lines) ? lines.slice() : [String(lines || '')];
    reserveParagraphHeight(container, list);
    container.innerHTML = '';
    var paragraphs = list.map(function () {
      var paragraph = document.createElement('p');
      container.appendChild(paragraph);
      return paragraph;
    });
    var events = timing.events || [];
    var startedAt = window.performance && window.performance.now ? window.performance.now() : Date.now();
    var eventIndex = 0;

    function step() {
      if (run !== typingRun) {
        return;
      }
      var now = window.performance && window.performance.now ? window.performance.now() : Date.now();
      var elapsed = now - startedAt;
      while (eventIndex < events.length) {
        var event = events[eventIndex];
        if (event.at * timing.unitMs > elapsed) {
          break;
        }
        paragraphs[event.paragraph].textContent += event.char;
        eventIndex += 1;
      }
      if (eventIndex >= events.length) {
        typingTimer = null;
        if (onDone) {
          onDone();
        }
        return;
      }
      var nextAt = events[eventIndex].at * timing.unitMs;
      typingTimer = window.setTimeout(step, Math.max(4, nextAt - elapsed));
    }
    step();
  }

  function clearTyping() {
    typingRun += 1;
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
  }

  function clearChoiceTimer() {
    if (choiceTimer) {
      clearTimeout(choiceTimer);
      choiceTimer = null;
    }
  }

  function finishVoiceWaiters() {
    if (!voiceWaiters.length) {
      return;
    }
    var waiters = voiceWaiters;
    voiceWaiters = [];
    waiters.forEach(function (resolve) {
      resolve();
    });
  }

  function playVoice(file) {
    finishVoiceWaiters();
    if (!file) {
      return Promise.resolve(false);
    }
    voiceAudio.pause();
    voiceAudio.src = file;
    try {
      voiceAudio.currentTime = 0;
    } catch (error) {
      /* ignore */
    }
    var ended = new Promise(function (resolve) {
      voiceWaiters.push(resolve);
    });
    var promise = voiceAudio.play();
    if (promise && promise.catch) {
      promise.catch(function () {
        finishVoiceWaiters();
      });
    }
    return ended;
  }

  function stopVoice() {
    voiceAudio.pause();
    try {
      voiceAudio.currentTime = 0;
    } catch (error) {
      /* ignore */
    }
    finishVoiceWaiters();
  }

  function cacheVoiceClip(file) {
    if (!file) {
      return null;
    }
    if (!voiceClipCache[file]) {
      var audio = new Audio();
      audio.preload = 'auto';
      audio.src = file;
      voiceClipCache[file] = audio;
    }
    return voiceClipCache[file];
  }

  function getVoiceDuration(file) {
    if (!file) {
      return Promise.resolve(0);
    }
    if (voiceDurationCache[file] > 0) {
      return Promise.resolve(voiceDurationCache[file]);
    }
    if (voiceDurationPending[file]) {
      return voiceDurationPending[file];
    }
    var audio = cacheVoiceClip(file);
    if (!audio) {
      return Promise.resolve(0);
    }
    var pending = new Promise(function (resolve) {
      var done = function () {
        var duration = Number.isFinite(audio.duration) ? audio.duration : 0;
        if (duration > 0) {
          voiceDurationCache[file] = duration;
        }
        delete voiceDurationPending[file];
        resolve(duration);
      };
      if (audio.readyState >= 1 && Number.isFinite(audio.duration) && audio.duration > 0) {
        done();
        return;
      }
      if (audio.error) {
        delete voiceDurationPending[file];
        resolve(0);
        return;
      }
      audio.addEventListener('loadedmetadata', done, { once: true });
      audio.addEventListener('error', function () {
        delete voiceDurationPending[file];
        resolve(0);
      }, { once: true });
      try {
        audio.load();
      } catch (error) {
        delete voiceDurationPending[file];
        resolve(0);
      }
    });
    voiceDurationPending[file] = pending;
    return pending;
  }

  function showFatal(error) {
    if (!app) {
      return;
    }
    var wrapper = document.createElement('div');
    wrapper.className = 'error-screen';
    wrapper.textContent = '卷宗暂时打不开，请稍后再试。' + (error && error.message ? '（' + error.message + '）' : '');
    app.innerHTML = '';
    app.appendChild(wrapper);
  }

  bootstrap();
})();
