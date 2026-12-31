/* 烬夜西苑 · 互动剧情 Demo
 * 画面：PixiJS + 电影感 2.5D 运镜（分层绘制素材 + 推拉摇移 + 粒子/雾/音效）
 * 开场：背景 / 玩家身份 / 任务 三段式动画；人物旁白与吕芳使用预生成 TTS 配音
 */
(function () {
  'use strict';

  var PIXI = window.PIXI;

  var IMAGES = {
    fire: './assets/art/fire-palace.jpg',
    corpse: './assets/art/corpse.jpg',
    jinyiwei: './assets/art/jinyiwei.jpg',
    alley: './assets/art/alley.jpg',
    courtyard: './assets/art/courtyard-wide.jpg',
    gate: './assets/art/gate.jpg',
    well: './assets/art/well.jpg',
    tree: './assets/art/tree.jpg',
    autopsy: './assets/art/autopsy.jpg',
    sealedOrder: './assets/art/sealed-order.jpg',
    prison: './assets/art/prison.jpg',
    tunnel: './assets/art/tunnel.jpg',
    banquet: './assets/art/banquet.jpg',
    study: './assets/art/study.jpg',
    alchemy: './assets/art/alchemy.jpg',
    meridian: './assets/art/meridian.jpg',
    cgChase: './assets/art/cg-chase.jpg',
    cgEdict: './assets/art/cg-edict.jpg',
    cgDanfang: './assets/art/cg-danfang.jpg',
    cgDawn: './assets/art/cg-dawn.jpg',
    princeCarriage: './assets/art/prince-carriage.jpg',
    danCorridor: './assets/art/dan-corridor.jpg',
  };

  var VOICE_BASE = './assets/audio/voice/';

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
      title: '石井里的火油',
      text:
        '你俯身去看那口石井。\n\n' +
        '井沿有一圈黑亮的油渍，指腹一捻，是桐油。井绳的断口整整齐齐——是刀割的，不是火烧的。\n\n' +
        '有人想把这院子，伪造成一场自己烧起来的意外。',
    },
    tree: {
      tag: '观察 · 存疑',
      title: '枯树上的白绫',
      text:
        '枯枝上挂着半幅白绫，被夜风吹得像一只不肯落地的手。\n\n' +
        '这不是丧幡。白绫的打结方式，是宫里的人在树上等人的记号。',
    },
    gate: {
      tag: '信息 · 人证',
      title: '门内的人影',
      text:
        '正殿的朱门半开着。\n\n' +
        '门里站着两个人影，一高一矮。你往前迈了一步，他们便退进黑暗里，只剩门缝透出的红光。\n\n' +
        '这院子里，还有人活着。',
    },
  };

  var INTRO_BEATS = [
    {
      image: 'fire',
      kicker: '嘉靖四十年 · 冬',
      line: '西苑永寿宫，夜火。',
      audio: 'intro-01.mp3',
      duration: 5868,
      gap: 500,
    },
    {
      image: 'corpse',
      kicker: '旁白',
      line: '火灭之后，人们在废墟里，找到了皇上的尸体。',
      audio: 'intro-02.mp3',
      duration: 5256,
      gap: 450,
    },
    {
      image: 'corpse',
      kicker: '旁白',
      line: '朝廷说，皇上驾崩了。',
      audio: 'intro-03.mp3',
      duration: 2844,
      gap: 400,
    },
    {
      image: 'corpse',
      kicker: '旁白',
      line: '可你蹲下去的时候，看见了一件事。',
      audio: 'intro-04.mp3',
      duration: 3636,
      gap: 350,
    },
    {
      image: 'corpse',
      kicker: '旁白',
      line: '他的指甲缝里，没有烟灰。',
      audio: 'intro-05.mp3',
      duration: 3312,
      gap: 600,
    },
    {
      image: 'jinyiwei',
      kicker: '北镇抚司',
      line: '沈砚',
      meta: '北镇抚司百户 · 锦衣卫',
      audio: 'intro-06.mp3',
      duration: 3060,
      gap: 500,
      kind: 'identity',
    },
    {
      image: 'jinyiwei',
      kicker: '吕芳 · 司礼监',
      line: '「沈砚，三日内查明永寿宫起火真相。记住，你查的不只是一场火。」',
      audio: 'intro-07.mp3',
      duration: 9936,
      gap: 500,
      kind: 'dialogue',
    },
    {
      image: 'jinyiwei',
      kicker: '旁白',
      line: '你越看，越觉得这具尸体不对劲。',
      audio: 'intro-08.mp3',
      duration: 3528,
      gap: 500,
    },
  ];

  var els = {
    app: document.getElementById('app'),
    stage: document.getElementById('stage'),
    loader: document.getElementById('loader'),
    screens: {
      title: document.getElementById('screen-title'),
      intro: document.getElementById('screen-intro'),
      alley: document.getElementById('screen-alley'),
      courtyard: document.getElementById('screen-courtyard'),
      end: document.getElementById('screen-end'),
      story: document.getElementById('screen-story'),
      death: document.getElementById('screen-death'),
      storyEnd: document.getElementById('screen-story-end'),
    },
    enterBtn: document.getElementById('enter-btn'),
    soundBtn: document.getElementById('sound-btn'),
    fade: document.getElementById('fade'),
    toast: document.getElementById('toast'),
    ashCanvas: document.getElementById('ash-canvas'),

    introProgressFill: document.getElementById('intro-progress-fill'),
    skipIntro: document.getElementById('skip-intro'),
    introContent: document.getElementById('intro-content'),
    introKicker: document.getElementById('intro-kicker'),
    introLine: document.getElementById('intro-line'),
    introMeta: document.getElementById('intro-meta'),
    introTask: document.getElementById('intro-task'),
    introContinue: document.getElementById('intro-continue'),

    alleyHint: document.getElementById('alley-hint'),
    alleyChoices: document.getElementById('alley-choices'),

    courtTouch: document.getElementById('court-touch'),
    hotspots: document.getElementById('court-hotspots'),
    gateHotspot: document.querySelector('.hotspot[data-hotspot="gate"]'),
    panLeft: document.getElementById('pan-left'),
    panRight: document.getElementById('pan-right'),
    panHint: document.getElementById('pan-hint'),
    backAlley: document.getElementById('back-alley'),
    hubBtn: document.getElementById('hub-btn'),
    clueCount: document.getElementById('clue-count'),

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
    screen: 'title',
    clues: [],
    started: false,
    muted: false,
    ready: false,
    introRunning: false,
    introIndex: -1,
    introTimers: [],
    doorReady: false,
    doorToast: false,
    modalOpen: false,
    modalOnClose: null,
    transitioning: false,
    busy: false,
    toastTimer: null,
    bumpTimer: null,
    doorTimer: null,
  };

  /* =========================================================
   * PixiJS 场景
   * ======================================================= */

  var app = null;
  var textures = {};
  var textureLoads = {};
  var pendingBackground = null;
  var bg = { key: null, tex: null, sprite: null };
  var camera = { u: 0.5, v: 0.5, zoom: 1 };
  var camTween = null;
  var drift = {
    active: false,
    base: { u: 0.5, v: 0.5, zoom: 1 },
    ampU: 0,
    ampV: 0,
    ampZoom: 0,
    start: 0,
  };

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function initPixi() {
    if (!PIXI) {
      throw new Error('PIXI not loaded');
    }
    app = new PIXI.Application({
      width: Math.max(1, els.stage.clientWidth),
      height: Math.max(1, els.stage.clientHeight),
      antialias: true,
      backgroundAlpha: 0,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      powerPreference: 'high-performance',
    });
    app.view.setAttribute('aria-hidden', 'true');
    els.stage.appendChild(app.view);
    app.ticker.add(tick);
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = function () {
        try {
          resolve(PIXI.Texture.from(image));
        } catch (error) {
          reject(error);
        }
      };
      image.onerror = function () {
        reject(new Error('图片加载失败：' + url));
      };
      image.src = url;
    });
  }

  function loadTexture(key) {
    if (textures[key]) {
      return Promise.resolve(textures[key]);
    }
    if (!IMAGES[key]) {
      return Promise.reject(new Error('未知图片：' + key));
    }
    if (!textureLoads[key]) {
      textureLoads[key] = loadImage(IMAGES[key]).then(
        function (texture) {
          textures[key] = texture;
          return texture;
        },
        function (error) {
          delete textureLoads[key];
          throw error;
        }
      );
    }
    return textureLoads[key];
  }

  function loadTextureKeys(keys) {
    return Promise.all(keys.map(loadTexture));
  }

  function loadTextures() {
    return loadTextureKeys(Object.keys(IMAGES));
  }

  function getCoverScale(tex, width, height) {
    return Math.max(width / tex.width, height / tex.height);
  }

  function clampCameraForTexture(tex, target) {
    var width = Math.max(1, els.stage.clientWidth);
    var height = Math.max(1, els.stage.clientHeight);
    var zoom = Math.max(1, Number(target.zoom) || 1);
    var scale = getCoverScale(tex, width, height) * zoom;
    var visibleW = width / (tex.width * scale);
    var visibleH = height / (tex.height * scale);
    var minU = visibleW >= 1 ? 0.5 : visibleW / 2;
    var maxU = visibleW >= 1 ? 0.5 : 1 - visibleW / 2;
    var minV = visibleH >= 1 ? 0.5 : visibleH / 2;
    var maxV = visibleH >= 1 ? 0.5 : 1 - visibleH / 2;
    return {
      u: clamp(Number(target.u) || 0.5, minU, maxU),
      v: clamp(Number(target.v) || 0.5, minV, maxV),
      zoom: zoom,
    };
  }

  function applyCamera() {
    if (!bg.sprite || !bg.tex) {
      return;
    }
    var width = Math.max(1, els.stage.clientWidth);
    var height = Math.max(1, els.stage.clientHeight);
    var scale = getCoverScale(bg.tex, width, height) * camera.zoom;
    bg.sprite.scale.set(scale);
    bg.sprite.position.set(
      width / 2 - (camera.u - 0.5) * bg.tex.width * scale,
      height / 2 - (camera.v - 0.5) * bg.tex.height * scale
    );
    updateHotspotPositions();
  }

  function setBackground(key, target) {
    var tex = textures[key];
    if (!tex || !app) {
      return;
    }
    if (bg.sprite) {
      app.stage.removeChild(bg.sprite);
      bg.sprite.destroy({ children: false, texture: false, baseTexture: false });
      bg.sprite = null;
    }

    var sprite = new PIXI.Sprite(tex);
    sprite.anchor.set(0.5);
    app.stage.addChildAt(sprite, 0);

    bg.key = key;
    bg.tex = tex;
    bg.sprite = sprite;

    var next = clampCameraForTexture(tex, target || { u: 0.5, v: 0.5, zoom: 1 });
    camera.u = next.u;
    camera.v = next.v;
    camera.zoom = next.zoom;
    applyCamera();
  }

  function ensureBackground(key, target) {
    if (!textures[key]) {
      if (!IMAGES[key]) {
        return;
      }
      pendingBackground = { key: key, target: target };
      loadTexture(key)
        .then(function () {
          if (pendingBackground && pendingBackground.key === key) {
            pendingBackground = null;
            ensureBackground(key, target);
          }
        })
        .catch(function (error) {
          console.error('[JinYe] 背景加载失败：' + key, error);
        });
      return;
    }
    pendingBackground = null;
    if (bg.key === key) {
      var next = clampCameraForTexture(textures[key], target || { u: 0.5, v: 0.5, zoom: 1 });
      camera.u = next.u;
      camera.v = next.v;
      camera.zoom = next.zoom;
      applyCamera();
      return;
    }
    setBackground(key, target);
  }

  function enableDrift(base, ampU, ampV, ampZoom) {
    if (!bg.tex) {
      return;
    }
    camTween = null;
    var clamped = clampCameraForTexture(bg.tex, base);
    drift.active = true;
    drift.base = clamped;
    drift.ampU = ampU || 0;
    drift.ampV = ampV || 0;
    drift.ampZoom = ampZoom || 0;
    drift.start = performance.now();
    camera.u = clamped.u;
    camera.v = clamped.v;
    camera.zoom = clamped.zoom;
    applyCamera();
  }

  function stopAutoCamera() {
    drift.active = false;
    camTween = null;
  }

  function setCameraTween(target, duration) {
    if (!bg.tex) {
      return;
    }
    drift.active = false;
    var to = clampCameraForTexture(bg.tex, target);
    if (!duration || duration <= 1) {
      camera.u = to.u;
      camera.v = to.v;
      camera.zoom = to.zoom;
      camTween = null;
      applyCamera();
      return;
    }
    camTween = {
      from: { u: camera.u, v: camera.v, zoom: camera.zoom },
      to: to,
      start: performance.now(),
      duration: duration,
    };
  }

  function tick() {
    if (!bg.sprite) {
      return;
    }
    if (camTween) {
      var progress = Math.min(1, (performance.now() - camTween.start) / camTween.duration);
      var eased = easeInOutCubic(progress);
      camera.u = camTween.from.u + (camTween.to.u - camTween.from.u) * eased;
      camera.v = camTween.from.v + (camTween.to.v - camTween.from.v) * eased;
      camera.zoom = camTween.from.zoom + (camTween.to.zoom - camTween.from.zoom) * eased;
      applyCamera();
      if (progress >= 1) {
        camTween = null;
      }
      return;
    }
    if (drift.active) {
      var time = (performance.now() - drift.start) / 1000;
      camera.u = drift.base.u + Math.sin(time * 0.21) * drift.ampU;
      camera.v = drift.base.v + Math.sin(time * 0.17 + 1.2) * drift.ampV;
      camera.zoom = drift.base.zoom + (Math.sin(time * 0.13) * 0.5 + 0.5) * drift.ampZoom;
      applyCamera();
    }
  }

  function updateHotspotPositions() {
    if (!bg.sprite || !bg.tex || state.screen !== 'courtyard') {
      return;
    }
    var scale = bg.sprite.scale.x;
    var buttons = els.hotspots.querySelectorAll('.hotspot');
    for (var i = 0; i < buttons.length; i += 1) {
      var button = buttons[i];
      var u = parseFloat(button.getAttribute('data-u'));
      var v = parseFloat(button.getAttribute('data-v'));
      if (isNaN(u) || isNaN(v)) {
        continue;
      }
      button.style.left = bg.sprite.x + (u - 0.5) * bg.tex.width * scale + 'px';
      button.style.top = bg.sprite.y + (v - 0.5) * bg.tex.height * scale + 'px';
    }
  }

  function handleResize() {
    if (app) {
      var width = Math.max(1, els.stage.clientWidth);
      var height = Math.max(1, els.stage.clientHeight);
      app.renderer.resize(width, height);
    }
    if (bg.tex) {
      if (drift.active) {
        drift.base = clampCameraForTexture(bg.tex, drift.base);
      }
      if (camTween) {
        camTween.to = clampCameraForTexture(bg.tex, camTween.to);
      }
      applyCamera();
    }
    resizeParticles();
  }

  /* =========================================================
   * 程序化环境声 / 门轴声 / 结局低频
   * ======================================================= */

  var AudioFX = (function () {
    var ctx = null;
    var master = null;
    var noiseBuffer = null;
    var windGain = null;
    var airGain = null;
    var heartbeatTimer = null;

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

        var length = Math.floor(ctx.sampleRate * 4);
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
        // 旧版是程序合成的持续风声，听感嘈杂，已停用；背景音乐改为音频轨。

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
        // 同上：不再启动持续空气噪声。

        [55, 82.5, 110].forEach(function (freq, index) {
          var osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          var gain = ctx.createGain();
          gain.gain.value = index === 0 ? 0.032 : index === 1 ? 0.022 : 0.01;
          osc.connect(gain);
          gain.connect(master);
          // 不再启动持续低鸣；改由 Music 轨负责氛围。
        });
      } catch (error) {
        ctx = null;
        master = null;
      }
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

    function ramp(scene) {
      if (!ctx || !windGain || !airGain) {
        return;
      }
      var base = 0.2;
      var air = 0.05;
      if (scene === 'intro') {
        base = 0.56;
        air = 0.16;
      } else if (scene === 'alley') {
        base = 0.72;
        air = 0.17;
      } else if (scene === 'courtyard') {
        base = 0.38;
        air = 0.07;
      } else if (scene === 'end') {
        base = 0.14;
        air = 0.03;
      } else if (scene === 'title') {
        base = 0.2;
        air = 0.04;
      }
      windGain.gain.setTargetAtTime(base, ctx.currentTime, 1.4);
      airGain.gain.setTargetAtTime(air, ctx.currentTime, 1.4);
    }

    return {
      start: function () {
        init();
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
      },
      setScene: function (scene) {
        if (!ctx) {
          return;
        }
        ramp(scene);
        if (scene === 'courtyard') {
          startHeartbeat();
        } else {
          stopHeartbeat();
        }
      },
      setMuted: function (muted) {
        if (!ctx || !master) {
          return;
        }
        master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.08);
      },
      creak: function () {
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
      },
      boom: function () {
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
      },
      click: function () {
        if (!ctx) {
          return;
        }
        var at = ctx.currentTime + 0.005;
        var osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, at);
        osc.frequency.exponentialRampToValueAtTime(430, at + 0.06);
        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.12, at + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
        osc.connect(gain);
        gain.connect(master);
        osc.start(at);
        osc.stop(at + 0.11);

        if (!noiseBuffer) {
          return;
        }
        var noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        var filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1450;
        filter.Q.value = 1.2;
        var noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.0001, at);
        noiseGain.gain.exponentialRampToValueAtTime(0.035, at + 0.004);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.035);
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(master);
        noise.start(at);
        noise.stop(at + 0.06);
      },
      enter: function () {
        if (!ctx) {
          return;
        }
        var at = ctx.currentTime + 0.01;
        [98, 146.83, 196, 293.66].forEach(function (freq, index) {
          var osc = ctx.createOscillator();
          osc.type = index === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, at);
          var gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(0.13 / (index + 1), at + 0.035);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.8 + index * 0.12);
          osc.connect(gain);
          gain.connect(master);
          osc.start(at);
          osc.stop(at + 2.2);
        });

        var thump = ctx.createOscillator();
        thump.type = 'sine';
        thump.frequency.setValueAtTime(76, at);
        thump.frequency.exponentialRampToValueAtTime(38, at + 0.55);
        var thumpGain = ctx.createGain();
        thumpGain.gain.setValueAtTime(0.0001, at);
        thumpGain.gain.exponentialRampToValueAtTime(0.2, at + 0.025);
        thumpGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
        thump.connect(thumpGain);
        thumpGain.connect(master);
        thump.start(at);
        thump.stop(at + 0.95);

        if (noiseBuffer) {
          var noise = ctx.createBufferSource();
          noise.buffer = noiseBuffer;
          noise.loop = true;
          var filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.Q.value = 0.85;
          filter.frequency.setValueAtTime(620, at);
          filter.frequency.exponentialRampToValueAtTime(2200, at + 0.22);
          filter.frequency.exponentialRampToValueAtTime(480, at + 0.9);
          var noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(0.0001, at);
          noiseGain.gain.exponentialRampToValueAtTime(0.075, at + 0.16);
          noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 1.0);
          noise.connect(filter);
          filter.connect(noiseGain);
          noiseGain.connect(master);
          noise.start(at);
          noise.stop(at + 1.05);
        }
      },
      death: function () {
        if (!ctx) {
          return;
        }
        var at = ctx.currentTime + 0.015;
        var sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(82, at);
        sub.frequency.exponentialRampToValueAtTime(27, at + 1.1);
        var subGain = ctx.createGain();
        subGain.gain.setValueAtTime(0.0001, at);
        subGain.gain.exponentialRampToValueAtTime(0.3, at + 0.025);
        subGain.gain.exponentialRampToValueAtTime(0.0001, at + 1.9);
        sub.connect(subGain);
        subGain.connect(master);
        sub.start(at);
        sub.stop(at + 2.0);

        [82.41, 103.83, 146.83, 196].forEach(function (freq, index) {
          var osc = ctx.createOscillator();
          osc.type = index < 2 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, at);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.992, at + 1.6);
          var gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(0.11 / (index + 1), at + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.1 + index * 0.18);
          osc.connect(gain);
          gain.connect(master);
          osc.start(at);
          osc.stop(at + 2.6);
        });

        [622.25, 659.25].forEach(function (freq) {
          var osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, at);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.985, at + 0.9);
          var gain = ctx.createGain();
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(0.035, at + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
          osc.connect(gain);
          gain.connect(master);
          osc.start(at);
          osc.stop(at + 1.2);
        });

        if (noiseBuffer) {
          var noise = ctx.createBufferSource();
          noise.buffer = noiseBuffer;
          noise.loop = true;
          var filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.Q.value = 0.7;
          filter.frequency.setValueAtTime(160, at);
          filter.frequency.exponentialRampToValueAtTime(860, at + 0.35);
          filter.frequency.exponentialRampToValueAtTime(90, at + 1.7);
          var noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(0.0001, at);
          noiseGain.gain.exponentialRampToValueAtTime(0.12, at + 0.22);
          noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 1.8);
          noise.connect(filter);
          filter.connect(noiseGain);
          noiseGain.connect(master);
          noise.start(at);
          noise.stop(at + 1.9);
        }
      },
      transition: function () {
        if (!ctx) {
          return;
        }
        var at = ctx.currentTime + 0.01;
        if (noiseBuffer) {
          var noise = ctx.createBufferSource();
          noise.buffer = noiseBuffer;
          noise.loop = true;
          var filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(170, at);
          filter.frequency.exponentialRampToValueAtTime(1080, at + 0.36);
          filter.frequency.exponentialRampToValueAtTime(220, at + 0.8);
          filter.Q.value = 0.55;
          var noiseGain = ctx.createGain();
          noiseGain.gain.setValueAtTime(0.0001, at);
          noiseGain.gain.exponentialRampToValueAtTime(0.11, at + 0.18);
          noiseGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.86);
          noise.connect(filter);
          filter.connect(noiseGain);
          noiseGain.connect(master);
          noise.start(at);
          noise.stop(at + 0.9);
        }
        var osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(72, at);
        osc.frequency.exponentialRampToValueAtTime(38, at + 0.72);
        var gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.12, at + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.02);
        osc.connect(gain);
        gain.connect(master);
        osc.start(at);
        osc.stop(at + 1.1);
      },
    };
  })();

  /* =========================================================
   * 背景音乐（授权恐怖配乐）
   * ======================================================= */

  var BGM_BASE = './assets/audio/bgm/';
  var BGM_VOLUME_KEY = 'jinye.bgmVolume';

  var Music = (function () {
    var tracks = {
      title: new Audio(BGM_BASE + 'horror-piano-theme.mp3'),
      explore: new Audio(BGM_BASE + 'eternal-terror.mp3'),
    };
    var bgmVolume = (function () {
      try {
        var stored = window.localStorage.getItem(BGM_VOLUME_KEY);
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
    })();
    var current = null;
    var started = false;
    var muted = false;
    var fadeTimers = {};

    Object.keys(tracks).forEach(function (name) {
      var audio = tracks[name];
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
    });

    function clearFade(name) {
      if (fadeTimers[name]) {
        clearInterval(fadeTimers[name]);
        fadeTimers[name] = null;
      }
    }

    function fadeTo(name, target, duration) {
      var audio = tracks[name];
      if (!audio) {
        return;
      }
      clearFade(name);
      var start = audio.volume;
      var begin = performance.now();
      fadeTimers[name] = setInterval(function () {
        var progress = Math.min(1, (performance.now() - begin) / duration);
        audio.volume = clamp(start + (target - start) * progress, 0, 1);
        if (progress >= 1) {
          clearFade(name);
          if (target === 0) {
            audio.pause();
          }
        }
      }, 40);
    }

    function play(name) {
      var audio = tracks[name];
      if (!audio || current === name) {
        return;
      }
      if (current && tracks[current]) {
        var previous = tracks[current];
        fadeTo(current, 0, 800);
        setTimeout(function () {
          if (current !== name) {
            previous.pause();
          }
        }, 860);
      }
      current = name;
      if (!muted && started) {
        audio.currentTime = 0;
        if (bgmVolume > 0) {
          var promise = audio.play();
          if (promise && promise.catch) {
            promise.catch(function () {});
          }
        }
        fadeTo(name, bgmVolume, 1000);
      } else {
        audio.volume = 0;
      }
    }

    function resumeCurrent() {
      if (!started || muted || !current || bgmVolume <= 0) {
        return;
      }
      var audio = tracks[current];
      if (audio.paused) {
        var promise = audio.play();
        if (promise && promise.catch) {
          promise.catch(function () {});
        }
      }
      fadeTo(current, bgmVolume, 700);
    }

    return {
      start: function () {
        started = true;
        resumeCurrent();
      },
      play: play,
      setMuted: function (next) {
        muted = !!next;
        Object.keys(tracks).forEach(function (name) {
          tracks[name].muted = muted;
        });
      },
      setVolume: function (next) {
        var parsed = Number(next);
        if (!Number.isFinite(parsed)) {
          return;
        }
        bgmVolume = Math.min(1, Math.max(0, parsed));
        try {
          window.localStorage.setItem(BGM_VOLUME_KEY, String(bgmVolume));
        } catch (error) {
          /* ignore */
        }
        if (!started || muted || !current) {
          return;
        }
        var audio = tracks[current];
        if (bgmVolume > 0 && audio.paused) {
          var promise = audio.play();
          if (promise && promise.catch) {
            promise.catch(function () {});
          }
        }
        fadeTo(current, bgmVolume, 160);
      },
      getVolume: function () {
        return bgmVolume;
      },
      pause: function () {
        Object.keys(tracks).forEach(function (name) {
          tracks[name].pause();
          clearFade(name);
        });
      },
      resume: resumeCurrent,
    };
  })();

  /* =========================================================
   * 人物配音
   * ======================================================= */

  var voiceAudio = new Audio();
  voiceAudio.preload = 'auto';
  var voiceEndResolvers = [];
  var voiceClipCache = {};
  var voiceDurationCache = {};
  var voiceDurationPending = {};

  function finishVoiceWaiters() {
    if (!voiceEndResolvers.length) {
      return;
    }
    var waiters = voiceEndResolvers;
    voiceEndResolvers = [];
    waiters.forEach(function (resolve) {
      resolve();
    });
  }

  voiceAudio.addEventListener('ended', finishVoiceWaiters);
  voiceAudio.addEventListener('error', finishVoiceWaiters);

  function playVoice(file) {
    finishVoiceWaiters();
    if (!file || document.hidden) {
      return Promise.resolve(false);
    }
    voiceAudio.pause();
    voiceAudio.src = VOICE_BASE + file;
    voiceAudio.muted = state.muted;
    voiceAudio.currentTime = 0;
    var ended = new Promise(function (resolve) {
      voiceEndResolvers.push(resolve);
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
      audio.src = VOICE_BASE + file;
      voiceClipCache[file] = audio;
    }
    return voiceClipCache[file];
  }

  function preloadVoiceFiles(files) {
    (files || []).forEach(function (file) {
      cacheVoiceClip(file);
    });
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

  function preloadVoices() {
    preloadVoiceFiles([
      'intro-01.mp3',
      'intro-02.mp3',
      'intro-03.mp3',
      'intro-04.mp3',
      'intro-05.mp3',
      'intro-06.mp3',
      'intro-07.mp3',
      'intro-08.mp3',
      'whisper.mp3',
    ]);
  }

  /* =========================================================
   * 灰烬与火星粒子
   * ======================================================= */

  var particles = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    items: [],
    count: 52,
  };

  function makeParticle(initial) {
    return {
      x: Math.random() * particles.width,
      y: initial ? Math.random() * particles.height : -12,
      radius: 0.7 + Math.random() * 2.2,
      vx: 0.18 + Math.random() * 0.9,
      vy: 0.1 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.1 + Math.random() * 0.4,
      ember: Math.random() < 0.08,
      tilt: Math.random() * Math.PI,
    };
  }

  function seedParticles() {
    particles.items = [];
    for (var i = 0; i < particles.count; i += 1) {
      particles.items.push(makeParticle(true));
    }
  }

  function resizeParticles() {
    if (!particles.canvas) {
      return;
    }
    var rect = particles.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    particles.width = rect.width;
    particles.height = rect.height;
    particles.canvas.width = Math.round(rect.width * dpr);
    particles.canvas.height = Math.round(rect.height * dpr);
    particles.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!particles.items.length) {
      seedParticles();
    }
  }

  function animateParticles(now) {
    if (particles.ctx && particles.width && particles.height) {
      particles.ctx.clearRect(0, 0, particles.width, particles.height);
      for (var i = 0; i < particles.items.length; i += 1) {
        var p = particles.items[i];
        p.x += p.vx + Math.sin(now * 0.0005 + p.phase) * 0.25;
        p.y += p.vy;
        if (p.x > particles.width + 10) {
          p.x = -10;
          p.y = Math.random() * particles.height * 0.7;
        }
        if (p.y > particles.height + 10) {
          p.y = -10;
          p.x = Math.random() * particles.width;
        }
        particles.ctx.globalAlpha = p.alpha;
        particles.ctx.fillStyle = p.ember ? 'rgba(226, 54, 48, 0.9)' : 'rgba(214, 200, 174, 0.75)';
        particles.ctx.beginPath();
        particles.ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.5, p.tilt, 0, Math.PI * 2);
        particles.ctx.fill();
      }
      particles.ctx.globalAlpha = 1;
    }
    window.requestAnimationFrame(animateParticles);
  }

  function initParticles() {
    particles.canvas = els.ashCanvas;
    particles.ctx = particles.canvas.getContext('2d');
    resizeParticles();
    seedParticles();
    window.requestAnimationFrame(animateParticles);
  }

  /* =========================================================
   * 通用界面：弹层、提示、转场
   * ======================================================= */

  function openModal(options) {
    state.modalOpen = true;
    state.modalOnClose = options.onClose || null;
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
    var callback = state.modalOnClose;
    state.modalOnClose = null;
    if (callback) {
      try {
        callback();
      } catch (error) {
        /* ignore */
      }
    }
    if (state.doorToast) {
      state.doorToast = false;
      showToast('正殿的门，似乎能推开了……');
    }
  }

  function openMusicVolumePanel() {
    var wrap = document.createElement('div');
    wrap.className = 'bgm-control';

    var row = document.createElement('div');
    row.className = 'bgm-control-row';

    var label = document.createElement('label');
    label.className = 'bgm-control-label';
    label.setAttribute('for', 'bgm-volume');
    label.textContent = '背景音乐音量';

    var valueOutput = document.createElement('output');
    valueOutput.className = 'bgm-control-value';
    valueOutput.setAttribute('for', 'bgm-volume');
    valueOutput.textContent = Math.round(Music.getVolume() * 100) + '%';

    row.appendChild(label);
    row.appendChild(valueOutput);

    var slider = document.createElement('input');
    slider.id = 'bgm-volume';
    slider.className = 'bgm-volume-slider';
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.step = '1';
    slider.value = String(Math.round(Music.getVolume() * 100));
    slider.setAttribute('aria-label', '背景音乐音量');
    slider.addEventListener('input', function () {
      var next = Math.min(1, Math.max(0, Number(slider.value) / 100));
      Music.setVolume(next);
      valueOutput.textContent = Math.round(next * 100) + '%';
      updateSoundBtn();
    });

    var hint = document.createElement('p');
    hint.className = 'bgm-control-hint';
    hint.textContent = '仅调整背景音乐，不影响旁白与提示音。';

    wrap.appendChild(row);
    wrap.appendChild(slider);
    wrap.appendChild(hint);

    openModal({
      tag: '声音',
      title: '背景音乐',
      body: wrap,
      actions: [{ label: '完成', variant: 'btn-ghost', onClick: closeModal }],
    });
  }

  function showToast(text) {
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    els.toast.textContent = text;
    els.toast.classList.remove('hidden');
    state.toastTimer = setTimeout(function () {
      els.toast.classList.add('hidden');
    }, 2200);
  }

  var fadeState = { busy: false, midTimer: null, hideTimer: null };

  function fadeTransition(mid) {
    if (fadeState.busy) {
      return;
    }
    fadeState.busy = true;
    els.fade.classList.add('show');
    fadeState.midTimer = setTimeout(function () {
      try {
        mid();
      } finally {
        fadeState.hideTimer = setTimeout(function () {
          els.fade.classList.remove('show');
          fadeState.busy = false;
        }, 70);
      }
    }, 400);
  }

  function cancelFade() {
    if (fadeState.midTimer) {
      clearTimeout(fadeState.midTimer);
      fadeState.midTimer = null;
    }
    if (fadeState.hideTimer) {
      clearTimeout(fadeState.hideTimer);
      fadeState.hideTimer = null;
    }
    els.fade.classList.remove('show');
    fadeState.busy = false;
  }

  function showScreen(name) {
    Object.keys(els.screens).forEach(function (key) {
      els.screens[key].classList.toggle('hidden', key !== name);
    });
    state.screen = name;
    updateSoundBtn();
    if (name === 'courtyard') {
      window.requestAnimationFrame(function () {
        applyCamera();
        updateHotspotPositions();
      });
    }
  }

  function updateSoundBtn() {
    els.soundBtn.classList.toggle('hidden', !state.started);
    var volume = Music.getVolume();
    els.soundBtn.classList.toggle('is-muted', volume <= 0.001);
    els.soundBtn.setAttribute('aria-label', '背景音乐音量 ' + Math.round(volume * 100) + '%');
  }

  /* =========================================================
   * 开场
   * ======================================================= */

  function introLater(fn, ms) {
    var id = setTimeout(fn, ms);
    state.introTimers.push(id);
    return id;
  }

  function clearIntroTimers() {
    state.introTimers.forEach(function (id) {
      clearTimeout(id);
    });
    state.introTimers = [];
  }

  function resetIntroUi() {
    els.introContent.classList.remove('hidden');
    els.introContent.className = 'intro-content';
    els.introTask.classList.add('hidden');
    els.introContinue.classList.add('hidden');
    els.skipIntro.classList.remove('hidden');
    els.introProgressFill.style.width = '0%';
    els.introKicker.textContent = '';
    els.introLine.textContent = '';
    els.introMeta.textContent = '';
  }

  function beginIntro(withFade) {
    clearIntroTimers();
    stopVoice();
    resetIntroUi();
    state.introRunning = true;
    state.introIndex = -1;

    function start() {
      showScreen('intro');
      ensureBackground('fire', { u: 0.5, v: 0.5, zoom: 1.06 });
      enableDrift({ u: 0.5, v: 0.5, zoom: 1.06 }, 0.0012, 0.0008, 0.028);
      Music.play('title');
      if (withFade) {
        AudioFX.transition();
      }
      scheduleIntroBeat(0);
    }

    if (withFade) {
      fadeTransition(start);
    } else {
      start();
    }
  }

  function scheduleIntroBeat(index) {
    if (!state.introRunning) {
      return;
    }
    if (index >= INTRO_BEATS.length) {
      finishIntro();
      return;
    }

    var beat = INTRO_BEATS[index];
    state.introIndex = index;

    function runBeat() {
      if (!state.introRunning) {
        return;
      }
      els.introProgressFill.style.width = Math.round(((index + 1) / INTRO_BEATS.length) * 100) + '%';
      showIntroBeat(beat);
      introLater(function () {
        scheduleIntroBeat(index + 1);
      }, beat.duration + (beat.gap || 400));
    }

    if (beat.image && bg.key !== beat.image) {
      stopVoice();
      fadeTransition(function () {
        if (!state.introRunning) {
          return;
        }
        ensureBackground(beat.image, { u: 0.5, v: 0.5, zoom: 1.06 });
        enableDrift({ u: 0.5, v: 0.5, zoom: 1.06 }, 0.0012, 0.0008, 0.026);
        els.introContent.classList.remove('hidden');
        runBeat();
      });
    } else {
      runBeat();
    }
  }

  function showIntroBeat(beat) {
    var kindClass = '';
    if (beat.kind === 'identity') {
      kindClass = ' is-identity';
    } else if (beat.kind === 'dialogue') {
      kindClass = ' is-dialogue';
    }
    els.introContent.className = 'intro-content' + kindClass;
    els.introKicker.textContent = beat.kicker || '';
    els.introLine.textContent = beat.line || '';
    els.introMeta.textContent = beat.meta || '';

    els.introLine.style.animation = 'none';
    void els.introLine.offsetWidth;
    els.introLine.style.animation = '';

    playVoice(beat.audio);
  }

  function finishIntro() {
    state.introRunning = false;
    clearIntroTimers();
    stopVoice();
    els.introProgressFill.style.width = '100%';
    els.introContent.classList.add('hidden');
    els.introTask.classList.remove('hidden');
    els.introContinue.classList.remove('hidden');
    els.skipIntro.classList.add('hidden');
  }

  function leaveIntroToAlley() {
    state.introRunning = false;
    clearIntroTimers();
    stopVoice();
    cancelFade();
    els.introTask.classList.add('hidden');
    els.introContinue.classList.add('hidden');
    els.skipIntro.classList.add('hidden');
    fadeTransition(function () {
      if (window.JinYeStory && typeof window.JinYeStory.start === 'function') {
        Promise.resolve(window.JinYeStory.start()).catch(function (error) {
          console.error('[JinYe] story start failed', error);
          enterAlley();
        });
        return;
      }
      enterAlley();
    });
  }

  /* =========================================================
   * 巷子 / 院子 / 线索
   * ======================================================= */

  function enterAlley() {
    showScreen('alley');
    ensureBackground('alley', { u: 0.5, v: 0.5, zoom: 1.05 });
    enableDrift({ u: 0.5, v: 0.5, zoom: 1.05 }, 0.0014, 0.0008, 0.022);
    Music.play('explore');
    els.alleyHint.textContent = '风里有一股烧焦的味道';
    els.alleyChoices.classList.remove('hidden');
    updateSoundBtn();
  }

  function enterCourtyard() {
    showScreen('courtyard');
    ensureBackground('courtyard', { u: 0.7, v: 0.5, zoom: 1 });
    stopAutoCamera();
    camera.u = clampCameraForTexture(bg.tex, { u: 0.7, v: 0.5, zoom: 1 }).u;
    camera.v = 0.5;
    camera.zoom = 1;
    applyCamera();
    Music.play('explore');
    updateClueUi(false);
    updateGateReady();
    els.panHint.classList.remove('hidden');
    window.requestAnimationFrame(function () {
      applyCamera();
      updateHotspotPositions();
    });
  }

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

  function updateGateReady() {
    var ready = state.clues.length >= 2;
    els.gateHotspot.classList.toggle('ready', ready);
    if (state.screen === 'courtyard') {
      els.panHint.classList.remove('hidden');
      els.panHint.textContent = ready
        ? '正殿的门，似乎能推开了'
        : '按住画面左右拖动 · 点击发光的红点';
    }
  }

  function addClue(id) {
    if (state.clues.indexOf(id) !== -1) {
      return false;
    }
    state.clues.push(id);
    updateClueUi(true);
    if (state.clues.length >= 2) {
      if (!els.gateHotspot.classList.contains('ready')) {
        state.doorToast = true;
      }
      updateGateReady();
    }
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
        body: '这座院子还很安静。\n去石井、枯树、正殿门看看。',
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

  function onAlleyChoice(event) {
    var button = event.target.closest ? event.target.closest('[data-choice]') : null;
    if (!button || state.screen !== 'alley') {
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
        onClose: stopVoice,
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
      playVoice('whisper.mp3');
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

  function pushDoor() {
    if (state.busy || fadeState.busy || state.screen !== 'alley') {
      return;
    }
    state.busy = true;
    state.doorTimer = setTimeout(function () {
      fadeTransition(function () {
        enterCourtyard();
        state.busy = false;
      });
    }, 380);
    AudioFX.creak();
    setCameraTween({ u: 0.21, v: 0.46, zoom: 2.15 }, 720);
  }

  function panBy(direction) {
    if (state.screen !== 'courtyard' || state.modalOpen || fadeState.busy || !bg.tex) {
      return;
    }
    var width = Math.max(1, els.stage.clientWidth);
    var cover = getCoverScale(bg.tex, width, Math.max(1, els.stage.clientHeight));
    var visibleW = width / (bg.tex.width * cover * camera.zoom);
    var target = clampCameraForTexture(bg.tex, {
      u: camera.u + direction * visibleW * 0.6,
      v: camera.v,
      zoom: camera.zoom,
    });
    els.panHint.classList.add('hidden');
    setCameraTween(target, 340);
  }

  function onHotspot(id) {
    var isNew;
    if (id === 'gate') {
      isNew = addClue('gate');
      var ready = state.clues.length >= 2;
      var actions = [];
      if (ready) {
        actions.push({
          label: '推门进去',
          variant: 'btn-blood',
          onClick: function () {
            state.doorToast = false;
            closeModal();
            enterGate();
          },
        });
        actions.push({ label: '再看一眼', variant: 'btn-ghost', onClick: closeModal });
      } else {
        actions.push({ label: '离开', variant: 'btn-ghost', onClick: closeModal });
      }
      openModal({
        tag: CLUES.gate.tag,
        title: CLUES.gate.title,
        body: CLUES.gate.text + (isNew ? '\n\n已记入卷宗。' : ''),
        actions: actions,
      });
      return;
    }
    if (CLUES[id]) {
      openClue(id);
    }
  }

  function enterGate() {
    if (state.busy || fadeState.busy) {
      return;
    }
    state.busy = true;
    stopVoice();
    AudioFX.creak();
    setCameraTween({ u: 0.777, v: 0.46, zoom: 1.45 }, 650);
    state.doorTimer = setTimeout(function () {
      fadeTransition(function () {
        endDemo();
        state.busy = false;
      });
    }, 400);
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
      '。\n\n但正殿里等着你的，不只是一个人。';
    showScreen('end');
    ensureBackground('courtyard', { u: 0.777, v: 0.46, zoom: 1.4 });
    enableDrift({ u: 0.777, v: 0.46, zoom: 1.38 }, 0.0012, 0.0008, 0.018);
    AudioFX.boom();
    updateSoundBtn();
  }

  function prepareNewRun() {
    clearIntroTimers();
    cancelFade();
    stopVoice();
    state.introRunning = false;
    state.busy = false;
    if (state.doorTimer) {
      clearTimeout(state.doorTimer);
      state.doorTimer = null;
    }
    state.doorToast = false;
    closeModal();
    state.clues = [];
    state.doorReady = false;
    els.gateHotspot.classList.remove('ready');
    updateClueUi(false);
    els.panHint.classList.remove('hidden');
    els.panHint.textContent = '按住画面左右拖动 · 点击发光的红点';
    els.alleyChoices.classList.remove('hidden');
    els.introTask.classList.add('hidden');
    els.introContinue.classList.add('hidden');
    els.skipIntro.classList.remove('hidden');
  }

  function showTitle() {
    showScreen('title');
    ensureBackground('fire', { u: 0.5, v: 0.5, zoom: 1.045 });
    enableDrift({ u: 0.5, v: 0.5, zoom: 1.045 }, 0.0012, 0.0008, 0.022);
    Music.play('title');
    updateSoundBtn();
  }

  /* =========================================================
   * 交互绑定
   * ======================================================= */

  function bindTouchPan() {
    var drag = null;

    els.courtTouch.addEventListener('pointerdown', function (event) {
      if (state.screen !== 'courtyard' || state.modalOpen || fadeState.busy || !bg.tex) {
        return;
      }
      if (event.button !== undefined && event.button !== 0) {
        return;
      }
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startU: camera.u,
        startV: camera.v,
      };
      stopAutoCamera();
      try {
        els.courtTouch.setPointerCapture(event.pointerId);
      } catch (error) {
        /* ignore */
      }
      els.courtTouch.classList.add('dragging');
    });

    els.courtTouch.addEventListener('pointermove', function (event) {
      if (!drag || event.pointerId !== drag.pointerId || !bg.tex) {
        return;
      }
      var width = Math.max(1, els.stage.clientWidth);
      var height = Math.max(1, els.stage.clientHeight);
      var scale = getCoverScale(bg.tex, width, height) * camera.zoom;
      var du = -(event.clientX - drag.startX) / (bg.tex.width * scale);
      if (Math.abs(event.clientX - drag.startX) > 5) {
        els.panHint.classList.add('hidden');
      }
      var target = clampCameraForTexture(bg.tex, {
        u: drag.startU + du,
        v: drag.startV,
        zoom: camera.zoom,
      });
      camera.u = target.u;
      camera.v = target.v;
      applyCamera();
    });

    function endDrag(event) {
      if (!drag || (event && event.pointerId !== drag.pointerId)) {
        return;
      }
      drag = null;
      els.courtTouch.classList.remove('dragging');
    }

    els.courtTouch.addEventListener('pointerup', endDrag);
    els.courtTouch.addEventListener('pointercancel', endDrag);
  }

  function bindEvents() {
    // 普通按钮点击不播放音效；仅“点击入卷”保留入卷音效。
    document.addEventListener('click', function (event) {
      var target = event.target;
      var button = target && target.closest ? target.closest('button') : null;
      if (!button || button.disabled) {
        return;
      }
      AudioFX.start();
      if (button.id === 'enter-btn') {
        AudioFX.enter();
      }
    }, true);

    els.enterBtn.addEventListener('click', function () {
      if (!state.ready || state.transitioning) {
        return;
      }
      AudioFX.start();
      Music.start();
      state.started = true;
      updateSoundBtn();
      beginIntro(false);
    });

    els.soundBtn.addEventListener('click', function () {
      openMusicVolumePanel();
    });

    els.skipIntro.addEventListener('click', function () {
      if (state.screen !== 'intro' || fadeState.busy) {
        return;
      }
      leaveIntroToAlley();
    });

    els.introContinue.addEventListener('click', function () {
      if (state.screen !== 'intro' || fadeState.busy) {
        return;
      }
      leaveIntroToAlley();
    });

    els.alleyChoices.addEventListener('click', onAlleyChoice);

    els.panLeft.addEventListener('click', function () {
      panBy(-1);
    });
    els.panRight.addEventListener('click', function () {
      panBy(1);
    });

    els.backAlley.addEventListener('click', function () {
      if (state.modalOpen || fadeState.busy) {
        return;
      }
      closeModal();
      fadeTransition(function () {
        enterAlley();
      });
    });

    els.hubBtn.addEventListener('click', function () {
      if (fadeState.busy) {
        return;
      }
      openHub();
    });

    els.restartBtn.addEventListener('click', function () {
      if (fadeState.busy) {
        return;
      }
      AudioFX.start();
      Music.start();
      prepareNewRun();
      state.started = true;
      updateSoundBtn();
      beginIntro(true);
    });

    els.titleBtn.addEventListener('click', function () {
      if (fadeState.busy) {
        return;
      }
      prepareNewRun();
      fadeTransition(function () {
        showTitle();
      });
    });

    var backdrop = els.modal.querySelector('.modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', closeModal);
    }

    Array.prototype.forEach.call(document.querySelectorAll('.hotspot'), function (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        onHotspot(button.getAttribute('data-hotspot'));
      });
    });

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

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopVoice();
        Music.pause();
      } else {
        Music.resume();
      }
    });

    window.addEventListener('pagehide', function () {
      stopVoice();
      Music.pause();
    });

    bindTouchPan();
    window.addEventListener('resize', handleResize);
  }

  /* =========================================================
   * 启动
   * ======================================================= */

  function showLoaderError(message) {
    if (!els.loader) {
      return;
    }
    els.loader.classList.remove('is-hiding', 'hidden');
    els.loader.innerHTML = '';
    var text = document.createElement('p');
    text.textContent = message;
    els.loader.appendChild(text);
  }

  function hideLoader() {
    els.loader.classList.add('is-hiding');
    setTimeout(function () {
      els.loader.classList.add('hidden');
    }, 520);
  }

  function boot() {
    initParticles();
    bindEvents();

    if (!PIXI) {
      showLoaderError('当前浏览器不支持 WebGL，无法播放这段故事。');
      return;
    }

    try {
      initPixi();
    } catch (error) {
      showLoaderError('画面初始化失败，请换一个浏览器或重试。');
      return;
    }

    // 首屏只等标题和开场要用到的 3 张图；其余素材进标题后继续后台加载。
    // 1000ms 后强制出标题，配合 520ms 淡出和脚本启动时间，首屏约 2 秒。
    var revealed = false;
    var remainingStarted = false;
    var revealTimer = null;

    function startRemainingPreload() {
      if (remainingStarted) {
        return;
      }
      remainingStarted = true;
      loadTextures()
        .then(function () {
          if (window.JinYe) {
            window.JinYe.assetsReady = true;
          }
        })
        .catch(function (error) {
          console.error('[JinYe] 其余素材加载失败', error);
          if (window.JinYe) {
            window.JinYe.assetsReady = true;
          }
        });
    }

    function revealTitle() {
      if (revealed) {
        return;
      }
      revealed = true;
      if (revealTimer) {
        window.clearTimeout(revealTimer);
        revealTimer = null;
      }
      state.ready = true;
      showTitle();
      hideLoader();
      preloadVoices();
      startRemainingPreload();
    }

    revealTimer = window.setTimeout(revealTitle, 1000);
    loadTextureKeys(['fire', 'corpse', 'jinyiwei'])
      .then(revealTitle)
      .catch(function (error) {
        console.error('[JinYe] 首屏素材加载失败，仍按 2 秒上限展开卷宗', error);
      });
  }

  window.JinYe = {
    showScreen: showScreen,
    ensureBackground: ensureBackground,
    enableDrift: enableDrift,
    fadeTransition: fadeTransition,
    openModal: openModal,
    closeModal: closeModal,
    showToast: showToast,
    showTitle: showTitle,
    prepareNewRun: prepareNewRun,
    playVoice: playVoice,
    stopVoice: stopVoice,
    preloadVoiceFiles: preloadVoiceFiles,
    getVoiceDuration: getVoiceDuration,
    Music: Music,
    AudioFX: AudioFX,
    refreshSoundBtn: updateSoundBtn,
    state: state,
    assetsReady: false,
  };

  boot();
})();
