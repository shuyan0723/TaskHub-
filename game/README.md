# 烬夜西苑 · 大明剧情游戏 Demo

当前是「游戏中心」里的序章 + 第一幕试玩：暗黑写实国风、血红色调、PixiJS 2.5D 电影感运镜，开场动画之后进入节点式剧情。

## 当前流程

1. 标题页：永寿宫大火背景，可「点击入卷」，也可在有存档时「继续上次」。
2. 开场动画（约 40 秒，可跳过）：夜火、焦尸、沈砚身份、吕芳密令、任务卡。
3. 节点剧情：
   - 序章《焦土》5 个节点：火场初临、焦尸初验、密令三更、陈洪封场、偏院夜行；
   - 第一幕《暗流》5 个节点：三口之物、井绳之下、树影里的药、正殿未启、第二封密信；
   - 每个节点固定 3 个选项；错误选项可能进入死亡结局；
   - 死亡后可以回到上一个选择重试，也可以从头再来；
   - 每进入一个节点自动存档，标题页可继续；
   - 第一幕结束进入章节收束，后续第二幕《地火》待开放。
4. 试玩版当前含 3 个死亡节点（D1–D3）与章节收束；完整版规划为 24 个三选一节点、8 个死亡节点、4 个主线结局 + 8 个死亡结局。

## 数据与引擎结构

剧情不再写在 `main.js` 里，按幕拆成数据文件：

```text
src/main/resources/static/game/
├─ story/
│  ├─ index.json        # 章节索引
│  ├─ prologue.json     # 序章节点
│  ├─ act1.json         # 第一幕节点
│  ├─ clues.json        # 线索文本
│  └─ endings.json      # 主线结局、死亡结局、章节收束
├─ src/
│  ├─ main.js           # 原开场、标题、Pixi 画面、音频与宿主接口
│  └─ story-engine.js   # 三选一节点引擎、flag、存档、死亡重试
├─ assets/art/          # 场景、人物画像、CG
└─ assets/audio/        # BGM、TTS、短音效
```

- 主流程进入节点引擎后，不再走旧的巷子/院子演示流程（旧流程保留作素材加载失败时的回退）。
- 节点数据校验：

```powershell
node game/tools/validate-story.mjs
```

## 画面与声音

- **画面**：PixiJS 7.4.3（MIT，`vendor/pixi.min.js`）负责场景渲染、推拉运镜和视差；场景与人物画像为 AI 生成的 Demo 概念图。
- **人物画像**：当前已有沈砚、吕芳、陈洪、小太监；节点剧情会在角色说话时显示对应画像。
- **声音**：两首授权恐怖 BGM；旁白、吕芳、门后低语为 MiniMax TTS 预生成 MP3；门轴声、结局低频提示音保留；旧的持续风声、空气噪声、低鸣、心跳已停用。
- 右上角「声 / 静」可开关全部声音。

## 本地运行

Web 端使用同源静态副本（`frontend/public/game`），通过 `scripts/sync-game.mjs` 从后端 `static/game` 同步；原生端由 WebView 加载后端 `/game`。改动游戏素材后执行：

```powershell
node scripts/sync-game.mjs
```

原生端需要重新打包后端：

```powershell
mvn -DskipTests package
```

## 目录

```text
game/README.md
game/tools/validate-story.mjs
frontend/src/app/(app)/game.tsx           # 宿主页面：Web iframe / 原生 WebView
frontend/public/game/                     # Web 端同源副本（由脚本同步）
scripts/sync-game.mjs                     # 同步脚本
src/main/resources/static/game/
├─ index.html
├─ assets/style.css
├─ assets/art/
├─ assets/audio/bgm/
├─ assets/audio/voice/
├─ story/
├─ src/main.js
├─ src/story-engine.js
├─ CREDITS.md
└─ vendor/pixi.min.js
```

## 注意

- 这是 Demo 试玩，不是完整游戏；第二幕至终幕、完整多结局、更多场景与人物画像、关键角色 Spine/Live2D 尚待完成。
- 当前节点引擎先实现序章与第一幕；后续每一幕继续按 `story/` 下的独立文件追加，不把剧情重新写回 `main.js`。
- 配音使用 MiniMax TTS，没有复刻任何演员或影视作品原声。
- 画面为 AI 生成的 Demo 概念图；正式版建议由画师统一重绘或精修。
- 后端重新打包并重启后，原生端才能加载最新静态产物。
