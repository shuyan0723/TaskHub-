/* 烬夜西苑 · 序章 Demo
 * 暗黑血红风格的锦衣卫查案试玩：巷子三选一 → 拖动看院子 → 水井/窗纸/枯树取证 → 推开正房。
 * 不使用外部图片与音频；环境声、门轴声与结局低频提示为 Web Audio 程序化生成。
 */
(function () {
  'use strict';

  var CLUES = {
    edict: {
      tag: '人证 · 耳闻',
      title: '门后的半句话',
      text:
        '门后有人压着嗓子说话。\n\n' +
        '「……遗诏……绝不能留活口……」\n\n' +
        '你再想听下去，里面忽然安静了。',
    },
    well: {
      tag: '信息 · 物证',
      title: '井沿的火油',
      text:
        '你俯身朝井里看。\n\n' +
        '井沿有一圈黑亮的油渍，指腹一捻，是桐油。井绳的断口整整齐齐——那是刀割的，不是火烧的。\n\n' +
        '有人想让这座院子，看起来像是自己烧起来的。',
    },
    window: {
      tag: '信息 · 人证',
      title: '窗后的人影',
      text:
        '窗纸上映着一高一矮两道人影。\n\n' +
        '你刚走近，那道矮影便缩了下去，像是有人蹲在窗后屏住了呼吸。\n\n' +
        '这院子里，还有活人。',
    },
    tree: {
      tag: '观察 · 存疑',
      title: '枯树上的白绫',
      text:
        '枯枝上挂着半幅白绫，被风吹得像一只不肯落地的手。\n\n' +
        '这不是丧幡。白绫的打结方式，是宫里的人在树上等人的记号。',
    },
  };

  var els = {
    app: document.getElementById('app'),
    screens: {
      intro: document.getElementById('screen-intro'),
      alley: document.getElementById('screen-alley'),
      courtyard: document.getElementById('screen-courtyard'),
      end: document.getElementById('screen-end'),
    },
    enterBtn: document.getElementById('enter-btn'),
    soundBtn: document.getElementById('sound-btn'),
    fade: document.getElementById('fade'),
    toast: document.getElementById('toast'),

    alleyScene: document.getElementById('alley-scene'),
    alleyChoices: document.getElementById('alley-choices'),
    alleyHint: document.getElementById('alley-hint'),
    alleyAsh: document.getElementById('alley-ash'),

    panViewport: document.getElementById('pan-viewport'),
    panWorld: document.getElementById('pan-world'),
    panLeft: document.getElementById('pan-left'),
    panRight: document.getElementById('pan-right'),
    panHint: document.getElementById('pan-hint'),
    backAlley: document.getElementById('back-alley'),
    hubBtn: document.getElementById('hub-btn'),
    clueCount: document.getElementById('clue-count'),
    doorHotspot: document.getElementById('door-hotspot'),
    courtAsh: document.getElementById('court-ash'),

    restartBtn: document.getElementById('restart-btn'),
    titleBtn: document.getElementById('title-btn'),
    endSummary: document.getElementById('end-summary'),

    modal: document.getElementById('modal'),
    modalTag: document.getElementById('modal-tag'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalActions: document.getElementById('modal-actions'),
  };

  var state = {
    screen: 'intro',
    clues: [],
    muted: false,
    started: false,
    modalOpen: false,
    transitioning: false,
    doorReadyToast: false,
    autoDoorTimer: null,
    toastTimer: null,
    bumpTimer: null,
    panInit: false,
    offset: 0,
    maxOffset: 0,
    panAnim: 0,
  };

  /* =========================================================
   * 程序化声音
   * ======================================================= */

  var audio = (function () {
    var ctx = null;
    var master = null;
    var noiseBuffer = null;
    var windGain = null;
    var airGain = null;
    var heartbeatTimer = null;
    var currentScene = 'intro';

    function init() {
      if (ctx) {
        return;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) {
        return;
      }
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = state.muted ? 0 : 0.9;
        master.connect(ctx.destination);

        var seconds = 4;
        var length = Math.floor(ctx.sampleRate * seconds);
        noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        var b0 = 0;
        var b1 = 0;
        var b2 = 0;
        for (var i = 0; i < length; i += 1) {
          var white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
        }

        // 风：带通噪声 + 缓慢阵风
        var windSrc = ctx.createBufferSource();
        windSrc.buffer = noiseBuffer;
        windSrc.loop = true;
        var band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = 390;
        band.Q.value = 0.55;
        windGain = ctx.createGain();
        windGain.gain.value = 0.5;
        windSrc.connect(band);
        band.connect(windGain);
        windGain.connect(master);
        windSrc.start();

        var freqLfo = ctx.createOscillator();
        freqLfo.frequency.value = 0.08;
        var freqDepth = ctx.createGain();
        freqDepth.gain.value = 140;
        freqLfo.connect(freqDepth);
        freqDepth.connect(band.frequency);
        freqLfo.start();

        var gustLfo = ctx.createOscillator();
        gustLfo.frequency.value = 0.13;
        var gustDepth = ctx.createGain();
        gustDepth.gain.value = 0.17;
        gustLfo.connect(gustDepth);
        gustDepth.connect(windGain.gain);
        gustLfo.start();

        // 更高的一层空气声
        var airSrc = ctx.createBufferSource();
        airSrc.buffer = noiseBuffer;
        airSrc.loop = true;
        var airFilter = ctx.createBiquadFilter();
        airFilter.type = 'bandpass';
        airFilter.frequency.value = 1300;
        airFilter.Q.value = 0.4;
        airGain = ctx.createGain();
        airGain.gain.value = 0.1;
        airSrc.connect(airFilter);
        airFilter.connect(airGain);
        airGain.connect(master);
        airSrc.start();

        // 极低的持续音
        [55, 82.5, 110].forEach(function (freq, index) {
          var osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          var gain = ctx.createGain();
          gain.gain.value = index === 0 ? 0.032 : index === 1 ? 0.022 : 0.01;
          osc.connect(gain);
          gain.connect(master);
          osc.start();
        });
      } catch (error) {
        ctx = null;
        master = null;
      }
    }

    function rampWind(scene) {
      if (!ctx || !windGain || !airGain) {
        return;
      }
      var base = 0.5;
      var air = 0.1;
      if (scene === 'alley') {
        base = 0.72;
        air = 0.17;
      } else if (scene === 'courtyard') {
        base = 0.38;
        air = 0.07;
      } else if (scene === 'end') {
        base = 0.14;
        air = 0.03;
      } else {
        base = 0.18;
        air = 0.04;
      }
      windGain.gain.setTargetAtTime(base, ctx.currentTime, 1.4);
      airGain.gain.setTargetAtTime(air, ctx.currentTime, 1.4);
    }

    function thump(at, strength) {
      if (!ctx) {
        return;
      }
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(64, at);
      osc.frequency.exponentialRampToValueAtTime(36, at + 0.18);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(strength, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + 0.28);
    }

    function beat() {
      if (!ctx) {
        return;
      }
      var at = ctx.currentTime + 0.04;
      thump(at, 0.07);
      thump(at + 0.18, 0.042);
    }

    function startHeartbeat() {
      if (!ctx || heartbeatTimer) {
        return;
      }
      beat();
      heartbeatTimer = setInterval(beat, 1320);
    }

    function stopHeartbeat() {
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    }

    function start() {
      init();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
    }

    function setScene(scene) {
      currentScene = scene;
      if (!ctx) {
        return;
      }
      rampWind(scene);
      if (scene === 'courtyard') {
        startHeartbeat();
      } else {
        stopHeartbeat();
      }
    }

    function setMuted(muted) {
      if (!ctx || !master) {
        return;
      }
      master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.08);
    }

    function creak() {
      if (!ctx) {
        return;
      }
      var at = ctx.currentTime + 0.02;
      var duration = 1.15;
      var osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(74, at);
      osc.frequency.linearRampToValueAtTime(150, at + 0.18);
      osc.frequency.linearRampToValueAtTime(82, at + 0.55);
      osc.frequency.linearRampToValueAtTime(126, at + 0.88);
      osc.frequency.linearRampToValueAtTime(58, at + duration);
      var band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 640;
      band.Q.value = 8;
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.045, at + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(band);
      band.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + duration + 0.1);

      if (!noiseBuffer) {
        return;
      }
      var noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      var scrape = ctx.createBiquadFilter();
      scrape.type = 'bandpass';
      scrape.frequency.value = 1100;
      scrape.Q.value = 2;
      var noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, at);
      noiseGain.gain.exponentialRampToValueAtTime(0.018, at + 0.12);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
      noise.connect(scrape);
      scrape.connect(noiseGain);
      noiseGain.connect(master);
      noise.start(at);
      noise.stop(at + 0.95);
    }

    function boom() {
      if (!ctx) {
        return;
      }
      var at = ctx.currentTime + 0.02;
      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(68, at);
      osc.frequency.exponentialRampToValueAtTime(32, at + 1.35);
      var gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.26, at + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.7);
      osc.connect(gain);
      gain.connect(master);
      osc.start(at);
      osc.stop(at + 1.8);

      if (noiseBuffer) {
        var noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        var low = ctx.createBiquadFilter();
        low.type = 'lowpass';
        low.frequency.value = 170;
        var noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.0001, at);
        noiseGain.gain.exponentialRampToValueAtTime(0.07, at + 0.05);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 1.2);
        noise.connect(low);
        low.connect(noiseGain);
        noiseGain.connect(master);
        noise.start(at);
        noise.stop(at + 1.3);
      }
    }

    return {
      start: start,
      setScene: setScene,
      setMuted: setMuted,
      creak: creak,
      boom: boom,
      scene: function () {
        return currentScene;
      },
    };
  })();

  /* =========================================================
   * 灰烬粒子
   * ======================================================= */

  function createParticles(canvas, options) {
    var context = canvas.getContext('2d');
    var width = 0;
    var height = 0;
    var particles = [];
    var count = options.count || 50;
    var emberRate = options.emberRate || 0.06;

    function makeParticle(initial) {
      return {
        x: Math.random() * width,
        y: initial ? Math.random() * height : -12,
        radius: 0.7 + Math.random() * 1.8,
        vx: 0.2 + Math.random() * 0.9,
        vy: 0.12 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.1 + Math.random() * 0.38,
        ember: Math.random() < emberRate,
        tilt: Math.random() * Math.PI,
      };
    }

    function seed() {
      particles = [];
      for (var i = 0; i < count; i += 1) {
        particles.push(makeParticle(true));
      }
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!particles.length) {
        seed();
      }
    }

    function frame(now) {
      if (width && height) {
        context.clearRect(0, 0, width, height);
        for (var i = 0; i < particles.length; i += 1) {
          var p = particles[i];
          p.x += p.vx + Math.sin(now * 0.0005 + p.phase) * 0.25;
          p.y += p.vy;
          if (p.x > width + 10) {
            p.x = -10;
            p.y = Math.random() * height * 0.7;
          }
          if (p.y > height + 10) {
            p.y = -10;
            p.x = Math.random() * width;
          }
          context.globalAlpha = p.alpha;
          context.fillStyle = p.ember ? 'rgba(211, 38, 47, 0.85)' : 'rgba(208, 196, 172, 0.75)';
          context.beginPath();
          context.ellipse(p.x, p.y, p.radius, p.radius * 0.5, p.tilt, 0, Math.PI * 2);
          context.fill();
        }
        context.globalAlpha = 1;
      }
      window.requestAnimationFrame(frame);
    }

    resize();
    seed();
    window.requestAnimationFrame(frame);

    return { resize: resize };
  }

  var alleyParticles = null;
  var courtParticles = null;

  /* =========================================================
   * 弹层
   * ======================================================= */

  function openModal(options) {
    state.modalOpen = true;
    els.modalTag.textContent = options.tag || '';
    els.modalTitle.textContent = options.title || '';
    els.modalBody.innerHTML = '';

    if (options.body instanceof Node) {
      els.modalBody.appendChild(options.body);
    } else {
      var text = document.createElement('p');
      text.textContent = options.body || '';
      els.modalBody.appendChild(text);
    }

    els.modalActions.innerHTML = '';
    (options.actions || []).forEach(function (action) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn ' + (action.variant || 'btn-ghost');
      button.textContent = action.label;
      button.addEventListener('click', function () {
        if (action.onClick) {
          action.onClick();
        } else {
          closeModal();
        }
      });
      els.modalActions.appendChild(button);
    });

    els.modal.classList.remove('hidden');
  }

  function closeModal() {
    if (!state.modalOpen && els.modal.classList.contains('hidden')) {
      return;
    }
    els.modal.classList.add('hidden');
    state.modalOpen = false;
    if (state.doorReadyToast) {
      state.doorReadyToast = false;
      showToast('正房的门，似乎能推开了……');
    }
  }

  function showToast(text) {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    els.toast.textContent = text;
    els.toast.classList.remove('hidden');
    state.toastTimer = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 2100);
  }

  /* =========================================================
   * 线索
   * ======================================================= */

  function updateClueUi(bump) {
    els.clueCount.textContent = String(state.clues.length);
    if (!bump) {
      return;
    }
    els.hubBtn.classList.remove('bump');
    void els.hubBtn.offsetWidth;
    els.hubBtn.classList.add('bump');
    if (state.bumpTimer) {
      clearTimeout(state.bumpTimer);
    }
    state.bumpTimer = setTimeout(function () {
      els.hubBtn.classList.remove('bump');
    }, 500);
  }

  function unlockDoorIfReady() {
    if (state.clues.length >= 2 && !els.doorHotspot.classList.contains('ready')) {
      els.doorHotspot.classList.add('ready');
      state.doorReadyToast = true;
      if (state.screen === 'courtyard') {
        els.panHint.classList.remove('hidden');
        els.panHint.textContent = '正房的门，似乎能推开了';
      }
    }
  }

  function addClue(id) {
    if (state.clues.indexOf(id) !== -1) {
      return false;
    }
    state.clues.push(id);
    updateClueUi(true);
    unlockDoorIfReady();
    return true;
  }

  function openClue(id) {
    var clue = CLUES[id];
    if (!clue) {
      return;
    }
    var isNew = addClue(id);
    openModal({
      tag: clue.tag,
      title: clue.title,
      body: clue.text + (isNew ? '\n\n已记入卷宗。' : ''),
      actions: [{ label: '收好', variant: 'btn-ghost', onClick: closeModal }],
    });
  }

  function openHub() {
    if (!state.clues.length) {
      openModal({
        tag: '卷宗',
        title: '还没有记下什么',
        body: '这座院子还很安静。\n去井边、窗下、树下看看。',
        actions: [{ label: '合上卷宗', variant: 'btn-ghost', onClick: closeModal }],
      });
      return;
    }

    var list = document.createElement('div');
    list.className = 'hub-list';
    state.clues.forEach(function (id) {
      var clue = CLUES[id];
      if (!clue) {
        return;
      }
      var item = document.createElement('div');
      item.className = 'hub-item';

      var tag = document.createElement('p');
      tag.className = 'hub-item-tag';
      tag.textContent = clue.tag;

      var title = document.createElement('p');
      title.className = 'hub-item-title';
      title.textContent = clue.title;

      var text = document.createElement('p');
      text.className = 'hub-item-text';
      text.textContent = clue.text;

      item.appendChild(tag);
      item.appendChild(title);
      item.appendChild(text);
      list.appendChild(item);
    });

    openModal({
      tag: '卷宗',
      title: '已录信息',
      body: list,
      actions: [{ label: '合上卷宗', variant: 'btn-ghost', onClick: closeModal }],
    });
  }

  /* =========================================================
   * 屏幕与转场
   * ======================================================= */

  function updateSoundBtn() {
    els.soundBtn.classList.toggle('hidden', !state.started);
    els.soundBtn.textContent = state.muted ? '静' : '声';
    els.soundBtn.setAttribute('aria-pressed', state.muted ? 'false' : 'true');
    els.soundBtn.setAttribute('aria-label', state.muted ? '开启音效' : '关闭音效');
  }

  function showScreen(name) {
    Object.keys(els.screens).forEach(function (key) {
      els.screens[key].classList.toggle('hidden', key !== name);
    });
    state.screen = name;
    audio.setScene(name);
    updateSoundBtn();

    if (name === 'alley') {
      window.requestAnimationFrame(function () {
        if (alleyParticles) {
          alleyParticles.resize();
        }
      });
    }

    if (name === 'courtyard') {
      state.panInit = false;
      els.panHint.classList.remove('hidden');
      els.panHint.textContent =
        state.clues.length >= 2 ? '正房的门，似乎能推开了' : '按住画面左右拖动 · 点击发光的红点';
      window.requestAnimationFrame(function () {
        fitCourt();
        if (courtParticles) {
          courtParticles.resize();
        }
      });
    }
  }

  function fadeTo(callback, delay) {
    if (state.transitioning) {
      return;
    }
    state.transitioning = true;
    els.fade.classList.add('show');
    setTimeout(function () {
      try {
        callback();
      } finally {
        setTimeout(function () {
          els.fade.classList.remove('show');
          state.transitioning = false;
        }, 120);
      }
    }, delay || 480);
  }

  /* =========================================================
   * 巷子
   * ======================================================= */

  function startAlley() {
    if (state.autoDoorTimer) {
      clearTimeout(state.autoDoorTimer);
      state.autoDoorTimer = null;
    }
    els.alleyScene.classList.remove('door-open');
    els.alleyScene.classList.remove('door-ajar');
    els.alleyHint.textContent = '风里有一股烧焦的味道';
    showScreen('alley');
    state.autoDoorTimer = setTimeout(function () {
      state.autoDoorTimer = null;
      if (state.screen !== 'alley' || state.transitioning) {
        return;
      }
      els.alleyScene.classList.add('door-ajar');
      els.alleyHint.textContent = '门，自己开了一条缝……';
      audio.creak();
    }, 1500);
  }

  function pushDoor() {
    if (state.transitioning || state.screen !== 'alley') {
      return;
    }
    if (state.autoDoorTimer) {
      clearTimeout(state.autoDoorTimer);
      state.autoDoorTimer = null;
    }
    els.alleyScene.classList.remove('door-ajar');
    els.alleyScene.classList.add('door-open');
    audio.creak();
    fadeTo(function () {
      showScreen('courtyard');
    }, 760);
  }

  function onAlleyChoice(event) {
    var button = event.target.closest ? event.target.closest('[data-choice]') : null;
    if (!button) {
      return;
    }
    var choice = button.getAttribute('data-choice');

    if (choice === 'push') {
      closeModal();
      pushDoor();
      return;
    }

    if (choice === 'listen') {
      var isNew = addClue('edict');
      openModal({
        tag: '人证 · 耳闻',
        title: '门后的半句话',
        body:
          '门后有人压着嗓子说话。\n\n' +
          '「……遗诏……绝不能留活口……」\n\n' +
          '你再想听下去，里面忽然安静了。' +
          (isNew ? '\n\n已记入卷宗。' : ''),
        actions: [
          {
            label: '推门进去',
            variant: 'btn-blood',
            onClick: function () {
              closeModal();
              pushDoor();
            },
          },
          { label: '退回墙根', variant: 'btn-ghost', onClick: closeModal },
        ],
      });
      return;
    }

    if (choice === 'retreat') {
      openModal({
        tag: '观察 · 巷口',
        title: '有人在等你',
        body:
          '你退到巷口。一个提着白灯笼的老太监，不知何时站在了那里。\n\n' +
          '他不说话，只抬起手，指了指那扇门。\n\n' +
          '灯笼底下，他的袖口沾着一点香灰。',
        actions: [{ label: '回到门前', variant: 'btn-ghost', onClick: closeModal }],
      });
    }
  }

  /* =========================================================
   * 院子：拖动视角、热点
   * ======================================================= */

  function fitCourt() {
    if (state.screen !== 'courtyard') {
      return;
    }
    var height = els.panViewport.clientHeight;
    var viewportWidth = els.panViewport.clientWidth;
    if (!height || !viewportWidth) {
      return;
    }
    var worldWidth = Math.max(height * 2, viewportWidth);
    els.panWorld.style.width = worldWidth + 'px';
    state.maxOffset = Math.max(0, worldWidth - viewportWidth);
    if (!state.panInit) {
      state.panInit = true;
      state.offset = state.maxOffset / 2;
    } else {
      state.offset = Math.min(Math.max(state.offset, 0), state.maxOffset);
    }
    applyPan();
  }

  function applyPan() {
    els.panWorld.style.transform = 'translate3d(' + -state.offset + 'px, 0, 0)';
  }

  function hidePanHint() {
    els.panHint.classList.add('hidden');
  }

  function animatePan(target) {
    window.cancelAnimationFrame(state.panAnim);
    var start = state.offset;
    var clamped = Math.min(Math.max(target, 0), state.maxOffset);
    var begin = performance.now();
    var duration = 320;

    function step(now) {
      var progress = Math.min(1, (now - begin) / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      state.offset = start + (clamped - start) * eased;
      applyPan();
      if (progress < 1) {
        state.panAnim = window.requestAnimationFrame(step);
      }
    }

    state.panAnim = window.requestAnimationFrame(step);
  }

  function panBy(direction) {
    if (state.screen !== 'courtyard' || state.modalOpen || state.transitioning) {
      return;
    }
    hidePanHint();
    animatePan(state.offset + direction * els.panViewport.clientWidth * 0.55);
  }

  function onHotspot(id) {
    if (state.transitioning) {
      return;
    }
    if (id === 'door') {
      if (state.clues.length < 2) {
        openModal({
          tag: '线索不足',
          title: '正房的门',
          body: '门从里面闩着，门缝里透出一线暖光。\n\n这座院子，你还没看透。',
          actions: [{ label: '离开', variant: 'btn-ghost', onClick: closeModal }],
        });
        return;
      }
      closeModal();
      fadeTo(function () {
        endDemo();
      }, 620);
      return;
    }
    if (CLUES[id]) {
      openClue(id);
    }
  }

  function endDemo() {
    var titles = state.clues.map(function (id) {
      return CLUES[id].title;
    });
    els.endSummary.textContent =
      '你找到了 ' +
      state.clues.length +
      ' 条信息：' +
      (titles.length ? titles.join('、') : '什么都没有') +
      '。\n\n但正房里等着你的，不只是一个人。';
    els.panHint.classList.remove('hidden');
    showScreen('end');
    audio.boom();
  }

  /* =========================================================
   * 重置、事件绑定
   * ======================================================= */

  function resetGame() {
    if (state.autoDoorTimer) {
      clearTimeout(state.autoDoorTimer);
      state.autoDoorTimer = null;
    }
    state.clues = [];
    state.doorReadyToast = false;
    state.panInit = false;
    els.doorHotspot.classList.remove('ready');
    els.alleyScene.classList.remove('door-ajar');
    els.alleyScene.classList.remove('door-open');
    els.panHint.classList.remove('hidden');
    els.panHint.textContent = '按住画面左右拖动 · 点击发光的红点';
    updateClueUi(false);
    closeModal();
  }

  function bindEvents() {
    els.enterBtn.addEventListener('click', function () {
      audio.start();
      state.started = true;
      updateSoundBtn();
      startAlley();
    });

    els.soundBtn.addEventListener('click', function () {
      state.muted = !state.muted;
      audio.setMuted(state.muted);
      updateSoundBtn();
    });

    els.alleyChoices.addEventListener('click', onAlleyChoice);

    els.panLeft.addEventListener('click', function () {
      panBy(-1);
    });
    els.panRight.addEventListener('click', function () {
      panBy(1);
    });

    els.backAlley.addEventListener('click', function () {
      if (state.modalOpen || state.transitioning) {
        return;
      }
      closeModal();
      fadeTo(function () {
        startAlley();
      }, 420);
    });

    els.hubBtn.addEventListener('click', function () {
      if (state.transitioning) {
        return;
      }
      openHub();
    });

    els.restartBtn.addEventListener('click', function () {
      resetGame();
      fadeTo(function () {
        startAlley();
      }, 480);
    });

    els.titleBtn.addEventListener('click', function () {
      resetGame();
      fadeTo(function () {
        showScreen('intro');
      }, 480);
    });

    // 拖动查看左右
    var drag = null;

    els.panViewport.addEventListener('pointerdown', function (event) {
      if (state.screen !== 'courtyard' || state.modalOpen || state.transitioning) {
        return;
      }
      if (event.target && event.target.closest && event.target.closest('.hotspot')) {
        return;
      }
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startOffset: state.offset,
      };
      window.cancelAnimationFrame(state.panAnim);
      try {
        els.panViewport.setPointerCapture(event.pointerId);
      } catch (error) {
        /* 某些 WebView 不支持指针捕获，忽略即可 */
      }
      els.panViewport.classList.add('dragging');
    });

    els.panViewport.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.pointerId) {
        return;
      }
      var dx = event.clientX - drag.startX;
      if (Math.abs(dx) > 5) {
        hidePanHint();
      }
      state.offset = Math.min(Math.max(drag.startOffset - dx, 0), state.maxOffset);
      applyPan();
    });

    function endDrag(event) {
      if (!drag || (event && event.pointerId !== drag.pointerId)) {
        return;
      }
      drag = null;
      els.panViewport.classList.remove('dragging');
    }

    els.panViewport.addEventListener('pointerup', endDrag);
    els.panViewport.addEventListener('pointercancel', endDrag);

    Array.prototype.forEach.call(document.querySelectorAll('.hotspot'), function (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        onHotspot(button.getAttribute('data-hotspot'));
      });
    });

    var backdrop = els.modal.querySelector('.modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', closeModal);
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.modalOpen) {
        closeModal();
        return;
      }
      if (state.modalOpen) {
        return;
      }
      if (state.screen === 'courtyard') {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          panBy(-1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          panBy(1);
        }
      }
    });

    window.addEventListener('resize', function () {
      if (state.screen === 'courtyard') {
        fitCourt();
      }
      if (alleyParticles) {
        alleyParticles.resize();
      }
      if (courtParticles) {
        courtParticles.resize();
      }
    });
  }

  function boot() {
    if (els.alleyAsh) {
      alleyParticles = createParticles(els.alleyAsh, { count: 46, emberRate: 0.08 });
    }
    if (els.courtAsh) {
      courtParticles = createParticles(els.courtAsh, { count: 44, emberRate: 0.06 });
    }
    bindEvents();
    updateSoundBtn();
  }

  boot();
})();
