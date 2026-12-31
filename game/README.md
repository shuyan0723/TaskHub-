# 夜话书场 · BookHub 游戏中心

游戏中心现在是多游戏大厅「夜话书场」：从卡片选择《烬夜西苑》《临安夜审》《长夜客栈》三卷完整版。原《烬夜西苑》的剧情、存档与流程保持不变。

## 游戏大厅

- 入口页是 `frontend/src/app/(app)/game.tsx`：先显示原生游戏大厅；选择游戏后才加载 Web iframe / 原生 WebView。
- 大厅标题为「游戏中心」，页内品牌为「夜话书场」；桌案、书卷背景使用 `assets/art/study.jpg`。
- 当前卡片：

| 卷 | 游戏 | 状态 | 入口 |
|---|---|---|---|
| 卷一 | 《烬夜西苑》 | 完整版 · 4 结局 | `/game/index.html` |
| 卷二 | 《临安夜审》 | 完整版 · 5 章 · 4 结局 | `/game/demos/linan/index.html` |
| 卷三 | 《长夜客栈》 | 完整版 · 5 章 · 4 结局 | `/game/demos/changye/index.html` |

- 进入游戏后，顶部原生标题变成游戏名，左侧出现「书场」返回按钮；Android 返回键也会先回大厅。
- 新游戏只需要在大厅目录中补一张卡片、入口和封面；卷二、卷三的 HTML/JSON 放在 `static/game/demos/`，原生端和 Web 端共用同一份静态资源。
- 大厅卡片依次使用 `assets/art/cg-dawn.jpg`、`assets/games/linan-cover.jpg`、`assets/games/changye-cover.jpg`。

## 《烬夜西苑》流程

1. 标题页：永寿宫大火背景，可「点击入卷」，也可在有存档时「继续上次」。进入时只优先加载标题/开场首图，整个「正在展开卷宗」首屏最多约 2 秒；其余背景在后台继续加载，并在需要时按需补齐。
2. 开场动画（约 40 秒，可跳过）：夜火、焦尸、沈砚身份、吕芳密令、任务卡。
3. 节点剧情（共 5 段 27 个节点，每个节点固定 3 个选项）：
   - 序章《焦土》5 个节点；
   - 第一幕《暗流》5 个节点；
   - 第二幕《地火》5 个节点；
   - 第三幕《见龙》8 个节点：新增「雨巷」「裕王的赌注」「丹房之外」三段铺垫，分别接住严府夜宴、徐阶的价码与丹房传召；
   - 终幕《午时》4 个节点。
   - 场景画面先出现；旁白独立显示在选项区上方，打字机速度按当前语音时长自动匹配（约比语音快 5%）；等语音播放完并稍停后，三个选择才在下方内容区居中亮出。
   - 人物场景会先出现人物大像；点击人物后，对方开口说话（MiniMax 配音 + 打字机对白），对白同样按语音节奏显示，语音结束后稍停再亮出三个选择。
4. 死亡节点 D1–D8 共 8 个：选错进入「死局」页，死亡内容同样以打字机 + 配音呈现，读完后再显示重试按钮；可回到上一个选择，也可从头再来。
5. 每进入一个节点自动存档，标题页可「继续上次」。
6. 终幕最后一节点后进入主线结局：真结局《烬夜天明》、存活结局《锦衣夜行》、投靠结局《新刀》、失败结局《烬余》。
7. 结局收集记录在本地：主结局 X/4、死亡结局 Y/8（与单局存档分开，不会因重开丢失）。
8. 「点击入卷」使用独立的入卷音效；剧情选项、「轻按屏幕继续」以及其他按钮点击都不再播放点击音效；场景切换保留过渡音效。
9. 选中选项后旧的旁白和选项立即消失，画面不再闪屏；结果文本以打字机 + 配音呈现，读完后下方才出现缓慢闪烁的「轻按屏幕继续」，轻按屏幕任意处进入下一节点。

## 主线结局判定

终幕第 27 节点（`finale_04`）：

- 选「沉默换命，退隐」→ **锦衣夜行**（存活结局）
- 选「献出证据，投效新君」→ **新刀**（投靠结局）
- 选「公开证据，逼嘉靖认罪」→ 满足下列条件进入 **烬夜天明**（真结局），否则 **烬余**（失败结局）：
  - 持有半封密诏或其副本（第二幕节点 15 的 A/B）
  - 保全证人（第二幕节点 12 选 A）
  - 提前布置保命符/丹房暗门（第三幕《丹房传召》选 B）
  - 未曾把密诏交给徐阶或以密诏换手谕（第三幕《徐阶的价码》不选 C、《君臣一局》不选 B）
  - 圣眷 ≥ 2 且杀机 ≤ 4

> 真结局不能只靠最后一选，需要前面节点积累的证据与选择。

## 完整真相与尾声

终幕最终节点会揭开整场局的真相：

- 纵火主使是嘉靖本人；吕芳替他找来替身、换上龙袍并点火，陈洪封住院门。
- 替身是浣衣局病死的小太监**小满**；井底那半截内侍旧衣是他换下来的。
- 严世蕃想借火谋利，徐阶闭眼等风向，裕王攥着证据等时机；那张三更密令，从头到尾都是嘉靖在挑一把替他翻案的刀。
- 四个主线结局都做了分段尾声：真结局《烬夜天明》、存活结局《锦衣夜行》、投靠结局《新刀》各 6 页，失败结局《烬余》5 页。每页有场景标签和说话人，读完后点「继续」翻页；嘉靖、裕王、严世蕃、陈洪、徐阶、吕芳和沈砚的去向都有交代，最后显示「全书终」。
- 第三幕的三段铺垫把「严世蕃 → 徐阶 → 裕王 → 吕芳 → 嘉靖」的转场补齐：徐府老仆在雨巷截人，裕王在徐府后门交出铜牌，吕芳在丹房外说明这是嘉靖摆下的局。

完整可读剧本见 [`STORY_SCRIPT.md`](STORY_SCRIPT.md)。

## 完整卷：临安夜审 / 长夜客栈

两卷共用 `demos/shared/demo.js` 与 `demo.css` 的轻量卷宗引擎，每个游戏只维护自己的 `story.json`、封面/场景图和配音：

- **临安夜审**：5 章、15 个节点、45 个选择、8 张证物卡、4 个结局。真结局需要同时取得「毒」的线索和盐引/暗账之一；也有证据不足、妥协与隐忍结局。
- **长夜客栈**：5 章、15 个节点、45 个选择、8 张线索卡、4 个结局。真结局需要同时拿到「血迹」和「湿靴」；也有错认、错杀与放走所有人的结局。
- 节点旁白与选择结果都有 MiniMax 配音；结局是与完整卷相同的多段文本。顶部有「线索/证物」卡包与背景音乐音量面板；配乐复用现有的两首授权 BGM。
- 两卷支持自动存档、标题页「继续阅读」、章节进度显示和「从头开始」；没有普通按钮点击音，只有标题入卷的合成提示音；旁白和结果继续使用打字机，文本区域预留完整高度，选择结果不闪屏。
- 入口分别是 `src/main/resources/static/game/demos/linan/index.html` 与 `src/main/resources/static/game/demos/changye/index.html`；两套资源通过 `scripts/sync-game.mjs` 同步到 Web 端。

卷宗数据校验：

```powershell
node game/tools/test-demos.mjs
```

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
│  ├─ endings.json      # 4 个主线结局、8 个死亡结局、章节收束
│  ├─ voices.json       # 节点 ID → 预生成配音文件
│  ├─ result-voices.json # 节点.选项 → 选择结果配音
│  └─ death-voices.json # 死亡结局 ID → 死亡结局配音
├─ demos/
│  ├─ shared/           # 卷宗引擎、样式
│  ├─ linan/            # 临安夜审：story.json、index.html、audio/
│  └─ changye/          # 长夜客栈：story.json、index.html、audio/
├─ assets/games/        # 两卷完整版与大厅用封面/场景图
├─ src/
│  ├─ main.js           # 原开场、标题、Pixi 画面、音频与宿主接口
│  └─ story-engine.js   # 三选一节点引擎、flag、存档、死亡重试、结局判定
├─ assets/art/          # 场景、人物画像、CG
└─ assets/audio/        # BGM、TTS、短音效
```

仓库中的 `game/STORY_SCRIPT.md` 是整部剧情（含全部分支结果、死亡结局和四个主线结局尾声）的可读汇总；以 `story/*.json` 为唯一数据源。

- 主流程进入节点引擎后，不再走旧的巷子/院子演示流程（旧流程保留作素材加载失败时的回退）。
- 节点数据与完整回归测试：

```powershell
node game/tools/validate-story.mjs
node game/tools/test-routes.mjs
node game/tools/test-game-assets.mjs
node game/tools/test-game-e2e.mjs
node game/tools/test-demos.mjs
```

校验内容：每个节点正好 3 个选项、无断链、死亡结局/线索/章节收束引用有效、终章唯一、人物节点配音存在、所有选择结果和死亡结局配音存在；`test-routes.mjs` 会跑 12 条固定路线，确认 4 个主线结局、8 个死亡结局都能到达。

`test-game-assets.mjs` 检查全部图片、配音、BGM、线索卡、结局卡以及 `frontend/public/game` 镜像是否一致；`test-game-e2e.mjs` 用本地静态服务器逐个进入 27 个节点、81 个选项分支、8 个死亡结局、4 个主线结局（共 23 个分段结局页）、3 个章节收束卡、27 张线索卡，并复测标题/开场、BGM 音量与按钮静音规则。E2E 需要 `playwright-core` 和本机 Chrome；依赖查找、测试分组和最近一次全量结果见 [`TESTING.md`](TESTING.md)。

`test-demos.mjs` 检查卷二、卷三的 30 个节点、90 个选择、8 个结局、16 张线索/证物卡、114 段配音、10 张封面/场景图以及 Web 镜像是否一致，并核对大厅目录里的三条入口与封面。

## 画面与声音

- **画面**：PixiJS 7.4.3（MIT，`vendor/pixi.min.js`）负责场景渲染、推拉运镜和视差；场景与人物画像为 AI 生成的 Demo 概念图。
- **人物画像**：沈砚、吕芳、陈洪、小太监、严世蕃、徐阶、嘉靖、裕王。
- **人物交互**：有画像的节点会显示可点击的大像，点击后才有对白和选择；旁白节点自动显示字幕。
- **场景**：永寿宫火场、验尸处、密令处、宫院门、偏院、石井、枯树、回廊、诏狱、暗渠、密室、严府夜宴厅、徐府书房、雨巷、裕王马车、丹房、丹房长廊、午门外，另有 4 张关键 CG。
- **声音**：两首授权恐怖 BGM；27 个剧情节点旁白/人物对白、73 段选择结果和 8 段死亡结局为 MiniMax TTS 预生成 MP3；嘉靖采用音量和力度更强的播报男声，裕王与吕芳的新桥段也有各自声线；点击入卷、场景过渡、门轴声、死亡进入音效、结局低频提示音；旧的持续风声、空气噪声、低鸣、心跳已停用。
- 右上角音乐图标可打开背景音乐音量面板，音量会保存在本地；只影响背景音乐，不影响旁白与提示音。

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
game/TESTING.md
game/tools/validate-story.mjs
game/tools/test-routes.mjs
game/tools/test-game-assets.mjs
game/tools/test-game-e2e.mjs
game/tools/test-demos.mjs
frontend/src/app/(app)/game.tsx           # 宿主页面：Web iframe / 原生 WebView
frontend/public/game/                     # Web 端同源副本（由脚本同步）
scripts/sync-game.mjs                     # 同步脚本
src/main/resources/static/game/
├─ index.html
├─ assets/style.css
├─ assets/art/
├─ assets/games/                            # 卷二、卷三与大厅封面/场景
├─ assets/audio/bgm/
├─ assets/audio/voice/
├─ demos/                                   # 卷二、卷三 HTML、JSON、配音与共用引擎
├─ story/
├─ src/main.js
├─ src/story-engine.js
├─ CREDITS.md
└─ vendor/pixi.min.js
```

## 注意

- 这是 Demo 版本：关键角色 Spine/Live2D、正式美术尚待后续打磨；节点旁白与人物对白已有预生成配音，部分旁白节点中的群众引语由旁白朗读。
- 当前节点引擎按 `story/index.json` 加载五段章节；终章标为 `final: true`，由 `story-engine.js` 按 flag 判定主线结局。
- 配音使用 MiniMax TTS，没有复刻任何演员或影视作品原声。
- 画面为 AI 生成的 Demo 概念图；正式版建议由画师统一重绘或精修。
- 后端重新打包并重启后，原生端才能加载最新静态产物。
