# 烬夜西苑 · 大明剧情游戏 Demo

当前是「游戏中心」里的可玩序章 Demo：暗黑写实国风、血红色调、PixiJS 2.5D 电影感运镜，带开场动画和人物配音。

## 当前流程

1. 标题页：永寿宫大火背景，点击「点击入卷」。
2. 开场动画（约 40 秒，可跳过）：
   - 永寿宫夜火；
   - 火灭后找到烧焦的皇上尸体；
   - 玩家身份：**沈砚，北镇抚司百户**；
   - 吕芳下达密令：三日内查明起火真相，找出纵火者，活着走出西苑；
   - 任务卡 + 「进入西苑」。
3. 序章 · 巷风：暗巷、红门、三个选择（推门进去 / 贴墙听一听 / 退到巷口）。
4. 永寿宫 · 偏院：按住画面左右拖动或用箭头查看，点击红点调查石井、枯树、正殿门，记入卷宗；线索满 2 条后推开正殿门。
5. 结束页：Demo 结束，可重玩或回到扉页。

## 画面与声音

- **画面**：PixiJS 7.4.3（MIT，`vendor/pixi.min.js`）负责 2.5D 场景渲染、推拉运镜和视差；画面为 AI 生成的概念图（`assets/art/`）。
- **动画**：镜头呼吸/推拉、黑场转场、灰烬与火星粒子、雾层、暗角、胶片颗粒、文字渐显；角色目前使用立绘 + 镜头/光影微动。后续正式版关键角色计划接入 Spine/Live2D。
- **声音**：风声、低频环境音、心跳、门轴声、结局低频提示音使用 Web Audio 程序化生成；旁白、吕芳、门后低语为 MiniMax TTS 预生成 MP3（`assets/audio/voice/`）。右上角「声 / 静」可开关。
- **本地运行**：Web 端使用同源静态副本（`frontend/public/game`），通过 `scripts/sync-game.mjs` 从后端 `static/game` 同步；原生端由 WebView 加载后端 `/game`。改动游戏素材后执行 `node scripts/sync-game.mjs`（或在 `frontend` 下 `pnpm sync:game`）。

## 目录

```text
game/README.md
frontend/src/app/(app)/game.tsx           # 宿主页面：Web iframe / 原生 WebView
frontend/public/game/                     # Web 端同源副本（由脚本同步）
scripts/sync-game.mjs                     # 同步脚本
src/main/resources/static/game/
├─ index.html
├─ assets/style.css
├─ src/main.js
├─ assets/art/                            # 生成的场景/角色概念图
├─ assets/audio/voice/                    # TTS 配音
└─ vendor/pixi.min.js                     # PixiJS 7.4.3 + LICENSE
```

## 注意

- 这是 Demo，不是完整剧情；开场之后仍有大量剧情、多结局、人物立绘/Spine 动画、正式 BGM 待接入。
- 配音使用 MiniMax TTS，没有复刻任何演员或影视作品原声。
- 画面为 AI 生成的 Demo 概念图；正式版建议由画师统一重绘或精修。
- 后端重新打包并重启后，原生端才能加载最新静态产物：`mvn -DskipTests package`。
