/* 书页奇旅 —— 单章剧情游戏引擎（无外部依赖）
 * 数据：assets/story/chapter1.json
 * 支持：对话、选项、条件标记、打字机、自动播放、本地存档、结局收集、宿主事件上报
 */
(function () {
  'use strict';

  var STORY_URL = './assets/story/chapter1.json';
  var SAVE_KEY = 'bookhub.game.save.v1';
  var ENDINGS_KEY = 'bookhub.game.endings.v1';
  var TYPE_INTERVAL = 38;
  var AUTO_DELAY = 1900;
  var CHINESE_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

  var els = {
    app: document.getElementById('app'),
    screens: {
      loading: document.getElementById('screen-loading'),
      error: document.getElementById('screen-error'),
      title: document.getElementById('screen-title'),
      story: document.getElementById('screen-story'),
      ending: document.getElementById('screen-ending'),
    },
    errorMessage: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    storyTitle: document.getElementById('story-title'),
    storySubtitle: document.getElementById('story-subtitle'),
    continueBtn: document.getElementById('continue-btn'),
    startBtn: document.getElementById('start-btn'),
    metaLine: document.getElementById('meta-line'),
    actLabel: document.getElementById('act-label'),
    autoBtn: document.getElementById('auto-btn'),
    progressFill: document.getElementById('progress-fill'),
    dialogue: document.getElementById('dialogue'),
    speaker: document.getElementById('speaker'),
    text: document.getElementById('text'),
    advanceHint: document.getElementById('advance-hint'),
    choices: document.getElementById('choices'),
    endingTitle: document.getElementById('ending-title'),
    endingText: document.getElementById('ending-text'),
    endingUnlocked: document.getElementById('ending-unlocked'),
    replayBtn: document.getElementById('replay-btn'),
    endingTitleBtn: document.getElementById('ending-title-btn'),
  };

  var state = {
    story: null,
    nodeId: null,
    flags: {},
    screen: 'loading',
    totalActs: 1,
    auto: false,
    typing: false,
    typingTimer: null,
    autoTimer: null,
    typeChars: [],
    typeIndex: 0,
    typeDone: null,
    pendingChoices: null,
    endings: [],
  };

  var reducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  /* ---------- 小工具 ---------- */

  function toList(text) {
    return Array.from(text || '');
  }

  function current() {
    return state.story && state.nodeId ? state.story.nodes[state.nodeId] : null;
  }

  function toChinese(value) {
    return CHINESE_NUM[value] || String(value);
  }

  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      /* 本地存储不可用时忽略，游戏仍可继续 */
    }
  }

  function safeRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      /* ignore */
    }
  }

  /* ---------- 宿主通信 ---------- */

  function send(type, details) {
    var message = { source: 'bookhub-game', type: type };
    if (state.story) {
      message.storyId = state.story.id;
    }
    if (details) {
      Object.keys(details).forEach(function (key) {
        message[key] = details[key];
      });
    }
    try {
      if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(message, '*');
      }
    } catch (error) {
      /* 宿主不可用时静默失败 */
    }
  }

  /* ---------- 存档与结局收集 ---------- */

  function loadSave() {
    try {
      var raw = safeGet(SAVE_KEY);
      if (!raw) {
        return null;
      }
      var data = JSON.parse(raw);
      if (!data || !data.nodeId || !state.story || !state.story.nodes[data.nodeId]) {
        return null;
      }
      if (data.storyId && data.storyId !== state.story.id) {
        return null;
      }
      return data;
    } catch (error) {
      return null;
    }
  }

  function saveProgress(nodeId) {
    if (!state.story) {
      return;
    }
    safeSet(
      SAVE_KEY,
      JSON.stringify({
        storyId: state.story.id,
        nodeId: nodeId,
        flags: state.flags,
        updatedAt: Date.now(),
      })
    );
  }

  function loadEndings() {
    try {
      var parsed = JSON.parse(safeGet(ENDINGS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function recordEnding(endingId) {
    if (!endingId || state.endings.indexOf(endingId) !== -1) {
      return;
    }
    state.endings.push(endingId);
    safeSet(ENDINGS_KEY, JSON.stringify(state.endings));
  }

  /* ---------- 界面切换 ---------- */

  function setScreen(name) {
    state.screen = name;
    Object.keys(els.screens).forEach(function (key) {
      els.screens[key].classList.toggle('hidden', key !== name);
    });
  }

  function setMood(mood) {
    var allowed = { title: 1, night: 1, wind: 1, chase: 1, still: 1, dawn: 1 };
    els.app.dataset.mood = allowed[mood] ? mood : 'wind';
  }

  function updateHud(node) {
    var act = Number(node.act) || 1;
    var total = state.totalActs;
    els.actLabel.textContent = act < total ? '第' + toChinese(act) + '幕' : '终幕';
    var percent = Math.max(4, Math.min(100, Math.round((act / total) * 100)));
    els.progressFill.style.width = percent + '%';
  }

  function showLoading() {
    setScreen('loading');
  }

  function showError(message) {
    stopTimers();
    els.errorMessage.textContent = message || '请稍后再试。';
    setMood('still');
    setScreen('error');
  }

  function countNodes(type) {
    if (!state.story) {
      return 0;
    }
    return Object.keys(state.story.nodes).filter(function (id) {
      return state.story.nodes[id].type === type;
    }).length;
  }

  function showTitle() {
    stopTimers();
    setMood('title');
    var save = loadSave();
    var hasSave = Boolean(save);
    els.continueBtn.classList.toggle('hidden', !hasSave);
    els.startBtn.textContent = hasSave ? '重新开始' : '开始阅读';
    els.storyTitle.textContent = state.story.title || '书页奇旅';
    els.storySubtitle.textContent = state.story.subtitle || '';
    var endingCount = countNodes('ending');
    var parts = [countNodes('choice') + ' 个选择', endingCount + ' 个结局'];
    if (endingCount > 0) {
      parts.push('已解锁 ' + state.endings.length + ' / ' + endingCount + ' 个结局');
    }
    els.metaLine.textContent = parts.join(' · ');
    setScreen('title');
  }

  function showEnding(node) {
    stopTimers();
    var endingId = node.endingId || state.nodeId;
    var total = countNodes('ending');
    recordEnding(endingId);
    safeRemove(SAVE_KEY);
    setMood(node.mood || 'dawn');
    els.endingTitle.textContent = node.title || '故事读完了';
    els.endingText.textContent = node.text || '';
    els.endingUnlocked.textContent = '已解锁 ' + state.endings.length + ' / ' + total + ' 个结局';
    setScreen('ending');
    send('ending', {
      endingId: endingId,
      title: node.title || '',
      flags: state.flags,
    });
  }

  /* ---------- 计时器 ---------- */

  function cancelAuto() {
    if (state.autoTimer) {
      clearTimeout(state.autoTimer);
      state.autoTimer = null;
    }
  }

  function stopTimers() {
    if (state.typingTimer) {
      clearTimeout(state.typingTimer);
      state.typingTimer = null;
    }
    cancelAuto();
    state.typing = false;
    state.typeDone = null;
  }

  function scheduleAuto() {
    cancelAuto();
    if (!state.auto || state.screen !== 'story' || state.pendingChoices) {
      return;
    }
    var node = current();
    if (!node || node.type !== 'dialogue') {
      return;
    }
    state.autoTimer = setTimeout(function () {
      state.autoTimer = null;
      if (state.auto && state.screen === 'story' && !state.typing) {
        goNext();
      }
    }, AUTO_DELAY);
  }

  /* ---------- 打字机 ---------- */

  function playText(text, onDone) {
    if (state.typingTimer) {
      clearTimeout(state.typingTimer);
      state.typingTimer = null;
    }
    cancelAuto();
    state.typeChars = toList(text);
    state.typeIndex = 0;
    state.typeDone = onDone || null;
    state.typing = true;
    els.text.textContent = '';
    els.text.classList.add('typing');
    els.advanceHint.classList.add('hidden');

    if (reducedMotion) {
      finishTyping();
      return;
    }
    tickTyping();
  }

  function tickTyping() {
    if (!state.typing) {
      return;
    }
    els.text.textContent += state.typeChars[state.typeIndex] || '';
    state.typeIndex += 1;
    if (state.typeIndex >= state.typeChars.length) {
      finishTyping();
      return;
    }
    state.typingTimer = setTimeout(tickTyping, TYPE_INTERVAL);
  }

  function finishTyping() {
    if (!state.typing) {
      return;
    }
    if (state.typingTimer) {
      clearTimeout(state.typingTimer);
      state.typingTimer = null;
    }
    state.typing = false;
    els.text.textContent = state.typeChars.join('');
    els.text.classList.remove('typing');
    var callback = state.typeDone;
    state.typeDone = null;
    if (callback) {
      callback();
    }
  }

  /* ---------- 节点推进 ---------- */

  function enterNode(nodeId) {
    var node = state.story && state.story.nodes[nodeId];
    if (!node) {
      showError('剧情节点不存在：' + nodeId);
      return;
    }

    stopTimers();
    state.pendingChoices = null;
    state.nodeId = nodeId;
    els.choices.innerHTML = '';
    els.choices.classList.add('hidden');
    els.advanceHint.classList.add('hidden');
    els.dialogue.classList.remove('hidden');

    if (node.type === 'ending') {
      updateHud(node);
      showEnding(node);
      return;
    }

    setMood(node.mood);
    updateHud(node);
    setScreen('story');
    saveProgress(nodeId);
    send('node', {
      nodeId: nodeId,
      nodeType: node.type,
      act: Number(node.act) || 1,
    });

    var speaker = node.speaker || '旁白';
    els.speaker.textContent = speaker;
    els.dialogue.dataset.speaker = speaker === '旁白' ? 'narrator' : 'character';

    if (node.type === 'dialogue') {
      playText(node.text || '', function () {
        els.advanceHint.classList.remove('hidden');
        scheduleAuto();
      });
      return;
    }

    if (node.type === 'choice') {
      playText(node.text || '', function () {
        renderChoices(node);
      });
      return;
    }

    showError('未知的剧情节点类型：' + node.type);
  }

  function goNext() {
    var node = current();
    if (!node || !node.next) {
      return;
    }
    enterNode(node.next);
  }

  function renderChoices(node) {
    state.pendingChoices = node.options.slice();
    els.advanceHint.classList.add('hidden');
    els.choices.innerHTML = '';

    node.options.forEach(function (option, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'choice';

      var badge = document.createElement('span');
      badge.className = 'choice-index';
      badge.textContent = String(index + 1);

      var label = document.createElement('span');
      label.className = 'choice-text';
      label.textContent = option.text;

      button.appendChild(badge);
      button.appendChild(label);
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        choose(index);
      });
      els.choices.appendChild(button);
    });

    els.choices.classList.remove('hidden');
    els.choices.scrollIntoView({ block: 'nearest' });
  }

  function choose(index) {
    var node = current();
    if (!node || node.type !== 'choice' || !state.pendingChoices) {
      return;
    }
    var option = node.options[index];
    if (!option) {
      return;
    }
    if (option.setFlag) {
      state.flags[option.setFlag] = true;
    }
    if (Array.isArray(option.setFlags)) {
      option.setFlags.forEach(function (flag) {
        state.flags[flag] = true;
      });
    }
    send('choice', {
      nodeId: state.nodeId,
      optionIndex: index,
      option: option.text,
    });
    state.pendingChoices = null;
    if (option.next) {
      enterNode(option.next);
    }
  }

  function onAdvanceTap() {
    if (state.screen !== 'story') {
      return;
    }
    if (state.typing) {
      finishTyping();
      return;
    }
    var node = current();
    if (node && node.type === 'dialogue') {
      cancelAuto();
      goNext();
    }
  }

  function toggleAuto() {
    state.auto = !state.auto;
    els.autoBtn.setAttribute('aria-pressed', state.auto ? 'true' : 'false');
    if (!state.auto) {
      cancelAuto();
      return;
    }
    var node = current();
    if (
      state.screen === 'story' &&
      !state.typing &&
      !state.pendingChoices &&
      node &&
      node.type === 'dialogue'
    ) {
      scheduleAuto();
    }
  }

  /* ---------- 剧情开局 ---------- */

  function restart() {
    if (!state.story) {
      return;
    }
    state.flags = {};
    safeRemove(SAVE_KEY);
    enterNode(state.story.start);
  }

  function continueGame() {
    var save = loadSave();
    if (!save) {
      showTitle();
      return;
    }
    state.flags = save.flags && typeof save.flags === 'object' ? save.flags : {};
    enterNode(save.nodeId);
  }

  /* ---------- 校验与加载 ---------- */

  function validateStory(story) {
    if (!story || typeof story !== 'object') {
      throw new Error('剧情数据格式不正确');
    }
    if (!story.nodes || typeof story.nodes !== 'object') {
      throw new Error('剧情数据缺少 nodes');
    }
    if (!story.title) {
      throw new Error('剧情数据缺少 title');
    }
    if (!story.start || !story.nodes[story.start]) {
      throw new Error('剧情起始节点 start 无效');
    }
    Object.keys(story.nodes).forEach(function (id) {
      var node = story.nodes[id];
      if (!node || typeof node !== 'object') {
        throw new Error('剧情节点 ' + id + ' 格式不正确');
      }
      if (node.type === 'dialogue') {
        if (!node.text) {
          throw new Error('对话节点 ' + id + ' 缺少 text');
        }
        if (!node.next || !story.nodes[node.next]) {
          throw new Error('对话节点 ' + id + ' 的 next 无效');
        }
      } else if (node.type === 'choice') {
        if (!node.text) {
          throw new Error('选择节点 ' + id + ' 缺少 text');
        }
        if (!Array.isArray(node.options) || node.options.length === 0) {
          throw new Error('选择节点 ' + id + ' 缺少 options');
        }
        node.options.forEach(function (option, index) {
          if (!option || !option.text) {
            throw new Error('选择节点 ' + id + ' 的第 ' + (index + 1) + ' 个选项缺少 text');
          }
          if (!option.next || !story.nodes[option.next]) {
            throw new Error('选择节点 ' + id + ' 的第 ' + (index + 1) + ' 个选项 next 无效');
          }
        });
      } else if (node.type === 'ending') {
        if (!node.text) {
          throw new Error('结局节点 ' + id + ' 缺少 text');
        }
      } else {
        throw new Error('剧情节点 ' + id + ' 的 type 不支持：' + node.type);
      }
    });
  }

  function computeTotalActs(story) {
    var total = 1;
    Object.keys(story.nodes).forEach(function (id) {
      var act = Number(story.nodes[id].act) || 1;
      if (act > total) {
        total = act;
      }
    });
    return total;
  }

  function loadStory() {
    stopTimers();
    setMood('title');
    showLoading();
    fetch(STORY_URL, { cache: 'no-store' })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (story) {
        validateStory(story);
        state.story = story;
        state.nodeId = null;
        state.pendingChoices = null;
        state.totalActs = computeTotalActs(story);
        state.endings = loadEndings();
        showTitle();
        send('ready', {
          title: story.title,
          endings: state.endings,
        });
      })
      .catch(function (error) {
        showError(
          '无法读取剧情数据' +
            (error && error.message ? '（' + error.message + '）' : '') +
            '。请确认 assets/story/chapter1.json 存在且格式正确。'
        );
      });
  }

  /* ---------- 事件绑定 ---------- */

  function onKeydown(event) {
    if (state.screen !== 'story') {
      return;
    }
    var tag = event.target && event.target.tagName;
    if (event.key === ' ' || event.key === 'Enter') {
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'A') {
        return;
      }
      event.preventDefault();
      onAdvanceTap();
      return;
    }
    if (state.pendingChoices) {
      var index = parseInt(event.key, 10);
      if (index >= 1 && index <= state.pendingChoices.length) {
        event.preventDefault();
        choose(index - 1);
      }
    }
  }

  function bindEvents() {
    els.dialogue.addEventListener('click', onAdvanceTap);
    els.autoBtn.addEventListener('click', toggleAuto);
    els.startBtn.addEventListener('click', restart);
    els.continueBtn.addEventListener('click', continueGame);
    els.replayBtn.addEventListener('click', restart);
    els.endingTitleBtn.addEventListener('click', showTitle);
    els.retryBtn.addEventListener('click', loadStory);
    document.addEventListener('keydown', onKeydown);

    window.addEventListener('message', function (event) {
      var data = event.data;
      if (!data || data.source !== 'bookhub-host') {
        return;
      }
      if (data.type === 'restart' && state.story) {
        restart();
      }
    });
  }

  bindEvents();
  loadStory();
})();
