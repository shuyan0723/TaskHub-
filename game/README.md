# 烬夜西苑 · 大明剧情游戏

当前为「游戏中心」里的完整叙事版本：暗黑写实国风、血红色调、PixiJS 2.5D 电影感运镜，三选一节点驱动，含多幕、多结局与死亡重试。

## 当前流程

1. 标题页：永寿宫大火背景，可「点击入卷」，也可在有存档时「继续上次」。
2. 开场动画（约 40 秒，可跳过）：夜火、焦尸、沈砚身份、吕芳密令、任务卡。
3. 节点剧情（共 5 段 24 个节点，每个节点固定 3 个选项）：
   - 序章《焦土》5 个节点；
   - 第一幕《暗流》5 个节点；
   - 第二幕《地火》5 个节点；
   - 第三幕《见龙》5 个节点；
   - 终幕《午时》4 个节点。
4. 死亡节点 D1–D8 共 8 个：选错进入「死局」页，可回到上一个选择重试，也可从头再来。
5. 每进入一个节点自动存档，标题页可「继续上次」。
6. 终幕最后一节点后进入主线结局：真结局《烬夜天明》、存活结局《锦衣夜行》、投靠结局《新刀》、失败结局《烬余》。
7. 结局收集记录在本地：主结局 X/4、死亡结局 Y/8（与单局存档分开，不会因重开丢失）。

## 主线结局判定

终幕第 24 节点：

- 选「沉默换命，退隐」→ **锦衣夜行**（存活结局）
- 选「献出证据，投效新君」→ **新刀**（投靠结局）
- 选「公开证据，逼嘉靖认罪」→ 满足下列条件进入 **烬夜天明**（真结局），否则 **烬余**（失败结局）：
  - 持有半封密诏或其副本（第二幕节点 15 的 A/B）
  - 保全证人（第二幕节点 12 选 A）
  - 提前布置保命符/丹房暗门（第三幕节点 18 选 B）
  - 未曾把密诏交给徐阶或以密诏换手谕（第三幕节点 17 不选 C、节点 20 不选 B）
  - 圣眷 ≥ 2 且杀机 ≤ 4

> 真结局不能只靠最后一选，需要前面节点积累的证据与选择。

## 数据与引擎结构

剧情按幕拆成数据文件：

```text
src/main/resources/static/game/
├─ story/
│  ├─ index.json        # 章节索引（终章标记 final）
│  ├─ prologue.json     # 序章节点
│  ├─ act1.json         # 第一幕节点
│  ├─ act2.json         # 第二幕节点
│  ├─ act3.json         # 第三幕节点
│  ├─ finale.json       # 终幕节点（最终主线结局判定）
│  ├─ clues.json        # 线索文本
│  └─ endings.json      # 4 个主线结局、8 个死亡结局、章节收束
├─ src/
│  ├─ main.js           # 原开场、标题、Pixi 画面、音频与宿主接口
│  └─ story-engine.js   # 三选一节点引擎、flag、存档、死亡重试、结局判定
├─ assets/art/          # 场景、人物画像、CG
└─ assets/audio/        # BGM、TTS、短音效
```

- 主流程进入节点引擎后，不再走旧的巷子/院子演示流程（旧流程保留作素材加载失败时的回退）。
- 节点数据校验：

```powershell
node game/tools/validate-story.mjs
node game/tools/test-routes.mjs
```

校验内容：每个节点正好 3 个选项、无断链、死亡结局/线索/章节收束引用有效、终章唯一；`test-routes.mjs` 会跑 12 条固定路线，确认 4 个主线结局、8 个死亡结局都能到达。

## 画面与声音

- **画面**：PixiJS 7.4.3（MIT，`vendor/pixi.min.js`）负责场景渲染、推拉运镜和视差；场景与人物画像为 AI 生成的 Demo 概念图。
- **人物画像**：沈砚、吕芳、陈洪、小太监、严世蕃、徐阶、嘉靖、裕王。
- **场景**：永寿宫火场、验尸处、密令处、宫院门、偏院、石井、枯树、回廊、诏狱、暗渠、密室、严府夜宴厅、徐府书房、丹房、午门外，另有 4 张关键 CG。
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

- 这是 Demo 版本：关键角色 Spine/Live2D、正式美术、完整配音与所有节点 TTS 尚待后续打磨。
- 当前节点引擎按 `story/index.json` 加载五段章节；终章标为 `final: true`，由 `story-engine.js` 按 flag 判定主线结局。
- 配音使用 MiniMax TTS，没有复刻任何演员或影视作品原声。
- 画面为 AI 生成的 Demo 概念图；正式版建议由画师统一重绘或精修。
- 后端重新打包并重启后，原生端才能加载最新静态产物。
