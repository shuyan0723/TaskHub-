---
name: bookhub-game
description: Use when working on the BookHub game center "夜话书场", its three full games ("烬夜西苑", "临安夜审", "长夜客栈"), or the shared story JSON, narration/choice UI, MiniMax TTS, endings, audio, or layout. Captures the owner's required story completeness, typewriter/voice behavior, silence rules, BGM volume control, game hall structure, canon, and regression checks.
---

# BookHub 游戏《夜话书场》与《烬夜西苑》开发规范

## 使用时机

在修改 BookHub 的游戏大厅、游戏页面、`src/main/resources/static/game/`、`frontend/public/game/`、剧情 JSON、卷二/卷三完整卷、旁白/选项引擎、TTS 配音、结局页或音频控制前读取本 skill。先看：

- `game/README.md`
- `game/TESTING.md`
- `game/STORY_SCRIPT.md`（完整可读剧本，以 `story/*.json` 为源）
- `src/main/resources/static/game/demos/shared/demo.js`（卷二、卷三的共用卷宗引擎）
- `src/main/resources/static/game/src/story-engine.js`
- `src/main/resources/static/game/src/main.js`

游戏文件可以按页面归属修改，但仍使用自己的 worktree/分支；改动后先 `node scripts/sync-game.mjs` 同步 `frontend/public/game`，再跑校验和实机检查。

## 多游戏大厅与完整卷（2026-12-26 更新）

- 游戏中心入口 `frontend/src/app/(app)/game.tsx` 现在是**原生游戏大厅**，不再一进页面就加载《烬夜西苑》。`GAME_CATALOG` 当前三张卷宗：
  - 卷一《烬夜西苑》（完整版）：`/game/index.html`
- 卷二《临安夜审》（完整版）：`/game/demos/linan/index.html`
- 卷三《长夜客栈》（完整版）：`/game/demos/changye/index.html`
- 大厅品牌叫「夜话书场」；标题栏仍是「游戏中心」，进入游戏后标题变为游戏名，左侧出现「书场」按钮，Android 返回键先回大厅。大厅背景是 `assets/art/study.jpg`，三张封面依次为 `assets/art/cg-dawn.jpg`、`assets/games/linan-cover.jpg`、`assets/games/changye-cover.jpg`。
- 选游戏后才加载 Web iframe / 原生 WebView。不要为了“修复大厅”把 `GAME_CATALOG` 变回单个 URL，也不要在 `game.tsx` 里删掉 iframe/WebView 分支。
- 卷二、卷三共用 `demos/shared/demo.js` 与 `demo.css`，每个卷只维护 `story.json`、`index.html`、封面/场景图与 `audio/`。卷宗数据支持 `chapters` 章节、`requiresAll`、`requiresAny`、`fallback` 三个结局条件字段；线索卡和证物卡都从 `story.clues` 渲染。
- 两卷当前都是完整版：临安夜审 5 章/15 节点/45 选择/8 张证物卡/4 结局；长夜客栈 5 章/15 节点/45 选择/8 张线索卡/4 结局。两卷的节点旁白和 45 个选择结果都有 MiniMax 配音；结局是纯文本多段卡。大厅两卷 badge 为「完整版」，kicker 为「卷二/卷三 · 已启封」，大厅新卷区标题为「新卷 · 已启封 / 两卷 · 完整版」。
- 引擎支持 localStorage 自动存档/继续阅读、章节进度显示、入卷/从头开始/再走一遍；标题入卷有合成提示音，普通按钮仍静音，BGM 音量面板共用 `jinye.bgmVolume`。入口路径仍保留 `/game/demos/linan/`、`/game/demos/changye/`。
- 新增游戏时：在 `GAME_CATALOG` 加卡片和封面，把入口放进 `static/game/demos/<id>/`（或独立目录），并更新 `scripts/sync-game.mjs` 的同步结果、`game/tools/test-demos.mjs` 和 README。
- 新素材生成：封面/场景图用 MiniMax `image_generation`（本机 `MINIMAX_AVATAR_API_KEY` 可用），新 TTS 用 `MINIMAX_MEDIA_API_KEY` + `speech-02-turbo`（临安 `audiobook_male_1`，长夜 `audiobook_male_2`）；TTS 注意 RPM 限流，按 1 并发慢慢跑。密钥只从 `C:\Users\User\Desktop\backend\.env.local` 读取，绝不打印或提交，也不要提交 `.local/`。
- 已知开发注意：在 Web 地址栏直接打开 `/game` 会被 `frontend/public/game` 静态目录抢先命中《烬夜西苑》；验证大厅要走 App 内「游戏中心」入口（例如从「我的」页点击）。不要因此误删静态目录。

## 第三幕铺垫与分段结局（2026-12-25 扩充）

- 第三幕《见龙》现在 8 个节点，顺序是：`act3_01` 严府夜宴 → `act3_01b` 雨巷 → `act3_02` 徐阶的价码 → `act3_02b` 裕王的赌注 → `act3_03` 丹房传召 → `act3_03b` 丹房之外 → `act3_04` 龙袍之下 → `act3_05` 君臣一局。三张桥段卡分别接住严世蕃→徐阶、徐阶→嘉靖、丹房传召→嘉靖的转场；不要删掉它们把第三幕压回 5 节。
- 新桥段卡：`act3_01b` 旁白/雨巷，`act3_02b` 裕王/马车，`act3_03b` 吕芳/丹房外。新背景 `princeCarriage`、`danCorridor`；新线索 `danfang_lamp`、`prince_token`；新节点配音 `story-act3_01b/02b/03b.mp3`，新结果配音 9 段。
- 当前数据规模：27 个节点、81 个选择、73 段结果配音、27 张线索卡、29 张图片、117 个配音文件（另 2 首 BGM）。`test-game-assets.mjs` 的 EXPECTED 必须一起更新。
- 四个主线结局不再是单页长文：`endings.json` 的每个主线结局有 `pages` 数组（真/存活/投靠各 6 页，失败 5 页，共 23 页），每页含 `label`、`speaker`、`text`。`ending.text` 保留为所有页的扁平回退文本，必须与 pages 同步。
- `story-engine.js` 的 `endingPager`、`showEndingPage()` 负责分段：页面显示 `story-end-page` / `story-end-speaker`，按钮为「继续」，最后一页变为「再走一遍」并在 `end-note` 中标记「全书终」；`finishChapter()` 的章节收束卡必须清掉 pager 和这两个新标签。
- 四个主线结局仍然是**纯文本分段**，没有 ending MP3 / 打字机；不要擅自给它们加配音或等待。第三幕新节点和结果配音仍走原来的 nodes/result-voices 映射。

## 用户的硬性要求

1. **故事必须完整讲完。**
   - 不能再用一两句话草率收尾；不得改回“西苑的灰被更大的风暴吹散”这种悬空收束。
   - 终幕要明确揭开真相，四个主线结局都必须有完整尾声，人物去向要交代。
   - 当前终幕最终节点为 6 段真相揭示；四个主线结局为 6/6/6/5 页的分段尾声，每页有场景标签和说话人，点击继续翻页。
2. **文字不能上移或回落。**
   - 打字机过程中，旧内容位置固定；内容全部显示完后，整体也不能下沉。
   - 根因之一是打字光标 `▌` 单独占一行；`reserveParagraphHeight()` 必须把 `is-typing` 光标行一起算进预留高度。
   - 角色旁白和普通旁白都要测；396×840 与 375×667 都不能出现位移。
3. **普通按钮点击音效全部移除。**
   - 包括：进入西苑、人物像/陈洪/吕芳点击、下一幕、回到扉页、从头再来、选项、轻按屏幕继续、弹窗按钮等。
   - 仅保留：标题「点击入卷」的专属入卷音效、死亡结局进入音效、场景切换过渡音。
   - 不要重新调用 `AudioFX.click()`；旧方法若还在代码里也保持不调用。
4. **点击选项不闪屏。**
   - 不要调用 `flashScreen()`；`screen-flash` / `screen-flash.is-flashing` 只是残留样式，不要恢复触发。
5. **右上角改为音乐图标与背景音乐音量面板。**
   - 图标是音符 SVG，不是「声 / 静」文字；当前没有全局静音按钮。
   - 点击图标打开「背景音乐」弹窗；0–100% 滑杆，默认 30%，实时生效，存入 `localStorage` 的 `jinye.bgmVolume`。
   - 只调节 BGM，不影响旁白与提示音；音乐图标在进入游戏后可用，继续存档时也要刷新显示。
6. **结果内容已经确认可用，不要擅自改。**
   - 点选项后的结果：闪屏已去除，保留打字机 + 配音，读完后才出现「轻按屏幕继续」。
   - 选项和「轻按屏幕继续」都静音。
   - 不要为了“优化”而恢复闪屏、短促点击音或提前显示提示。
7. **首屏「正在展开卷宗」能短则短。**
   - 标题界面就绪就立即 `showTitle()` + `hideLoader()`；不要等 1000ms、2 秒计时器，也不要等任何图片或语音。
   - 其余背景与语音在标题出现后后台加载；`ensureBackground()` 对缺失背景按需补齐。不要恢复成等待全部 29 张图片。
   - 标题背景 `fire` 可能晚于标题补上，这是有意的取舍；不要为了等背景或开场图把加载页重新拖长。
   - `window.JinYe.assetsReady` 只表示全部素材后台加载完成，不阻塞入卷；测试 `GAME_TEST_FILTER=LOADER` 必须保留。

## 当前定稿真相（继续创作时不得矛盾）

- **纵火主使是嘉靖**，不是严世蕃。他要借自己的“死”让百官和各路人马露出尾巴。
- **执行者是吕芳**：他找来替身、换上龙袍、安排炭道和火，并安排出城路线。
- **替身是浣衣局病死的小太监小满**；井底半截内侍旧衣是他换下来的。陈洪封院门、遮住外人。
- **陈洪**负责封场；**严世蕃**不是纵火者，只想借火谋利；**徐阶**闭目等风向；**裕王**攥着证据等时机。
- 三更送到沈砚手里的密令，从头到尾都是嘉靖在挑一把“新刀”。
- **真结局《烬夜天明》条件**：公开证据，且持有密诏或副本、保全证人、提前布置丹房暗门、未把密诏交徐阶/换手谕、圣眷 ≥ 2、杀机 ≤ 4。
- 四个主线结局的定稿去向：
  - **烬夜天明**：嘉靖当众承认放火后被迫退位为太上皇，裕王即位；严世蕃、陈洪伏法，徐阶保住新朝位置，吕芳赐酒，沈砚辞官，小满名字入卷。
  - **锦衣夜行**：沈砚沉默离开；裕王登基，嘉靖活在丹房阴影中，陈洪/吕芳仍替他办事，严世蕃半年后被灭口，徐阶仍在朝，沈砚带着证据远去。
  - **新刀**：沈砚跪献证据；嘉靖重新出面，严世蕃被擒，裕王被送回府，徐阶称病；沈砚成为北镇抚司新刀，知情者死在他的卷宗里。
  - **烬余**：沈砚午门举证失败；案子被写成“天火”，严世蕃、徐阶、陈洪照旧，知情者失踪；裕王后来登基但不翻案，嘉靖活在西苑灯影下，沈砚被贬出京。

## 版式与排版

- 旁白在选项区上方，选项组在下方内容区居中；当前 `.story-panel` 为基础 `min-height: 38vh`、`margin-bottom: 6vh`，小屏另有 `max-height` 调整。
- 旁白块不能随文字增长而移动；每个节点开始打字前用完整正文测量高度，并加上打字光标行。
- 主结局正文不再一次铺一张长图：`finishStory()` 创建 `endingPager`，用 `showEndingPage()` 逐页显示 `ending.pages`；每页显示场景标签、说话人和正文，未到最后一页按钮为「继续」，最后一页显示「全书终」并恢复「再走一遍」。`screen-story-end` 仍需可纵向滚动。
- 死亡结局正文仍是单段自动配音打字；结果页多段/单段文字不能位移。

## 音频与配音约定

- 旁白（含终幕真相节点）、73 段选择结果、8 段死亡结局使用 MiniMax TTS，当前叙事声线为 `audiobook_male_1`，语速约 0.84、音高约 -2（死亡为更慢更低）。
- 四个主线结局尾声是纯文本分段展示（`ending.pages`，没有单独的 ending MP3 / 打字机）；没有明确要求前不要擅自改成配音或加长等待。
- 嘉靖声线要求：**声音大、有帝王压迫感、不要粗哑**。当前使用 `Chinese (Mandarin)_Male_Announcer`，speed 0.78、pitch -1、vol 2.0（此前音量 1.0 的版本被认为不够大）。
- 新增或改文本时，必须重新生成对应 MP3 并替换两份静态文件；节点配音在 `voices.json`，选择结果在 `result-voices.json`，死亡结局在 `death-voices.json`。
- 不要预加载全部 73 段结果音频；初始只预加载节点 + 死亡配音，当前节点的三条结果音频在 `buildChoices()` 中按需预加载。
- 环境密钥只从 `C:\Users\User\Desktop\backend\.env.local` 读取，绝不打印或提交，也不要提交 `.local/`。

## 音频/交互实现踩点

- `main.js` 的全局 click 监听只负责 `AudioFX.start()` 和标题入卷音效，不应调用普通点击音。
- `updateSoundBtn()` 不得再用 `textContent` 覆盖音乐图标；它只更新显示、音量和 aria-label。继续旧存档时要调用 `window.JinYe.refreshSoundBtn()`。
- 删掉闪屏的调用不等于删掉相关 CSS/函数；确认没有调用即可，不要误触 `screen-flash`。
- `finishStory()` 现在优先使用 `ending.pages`；没有 pages 时才回退到 `ending.text` 的数组/字符串兼容路径。分页按钮沿用的还是 `#story-restart-btn`，不要另起一个会破坏章节收束卡行为的按钮。
- 修改旁白文本后：更新 `story/finale.json` 等数据 → 生成对应 MP3 → 更新 `game/STORY_SCRIPT.md` 或重新汇总 → sync → validate → route test → 实机检查。

## 实机验收清单

- 加载页：用 `GAME_TEST_FILTER=LOADER`（图片延迟 5 秒）或 DevTools Fast 4G 慢图检查，标题一就绪立即出现，加载页不再等全部图片；标题/入卷按钮可见。
- 选择选项：无 `screen-flash.is-flashing`；结果文本按语音逐字显示，提示在语音与打字完成后出现。
- 普通按钮点击计数为 0：进入西苑、人物点击、下一幕、回到扉页、从头再来、选项、继续、弹窗按钮。
- 旁白/角色旁白：打字前中后 `story-text` 与 `story-narration` 顶部坐标一致；内容完成不掉落。
- 背景音乐：点音乐图标开弹窗；滑到例如 65% 后当前 BGM 的 `audio.volume` 真的变化；刷新后仍保持；输入为 0 时图标可呈静音态。
- 四结局：在 375×667 与 396×840 下逐页点「继续」走完（真/存活/投靠 6 页，失败 5 页）；每页的场景标签、说话人、正文要对得上 `ending.pages`，最后一页出现「全书终」和「再走一遍」。
- 收尾命令：`node game/tools/validate-story.mjs`、`node game/tools/test-routes.mjs`、`node game/tools/test-game-assets.mjs`、`node game/tools/test-game-e2e.mjs`、`node game/tools/test-demos.mjs`、`pnpm typecheck`、`node scripts/sync-game.mjs`。
- 发布环境：用户可能把主工作树切到旧分支 `fix/game-audio-noise`，那会让 8088 显示最早 demo；发现后切回 `main` 并重新加载。不要因此误改页面代码。

## 当前可读剧本

- `game/STORY_SCRIPT.md`：完整五章、27 个节点、81 个选择的结果、8 个死亡结局、4 个主线结局的 23 个分段尾声页及「全书终」。
- 剧情数据唯一来源仍是 `src/main/resources/static/game/story/*.json`；改数据后应同步更新 `STORY_SCRIPT.md`。
- 卷二、卷三的剧情数据在 `src/main/resources/static/game/demos/linan/story.json` 与 `.../changye/story.json`。
