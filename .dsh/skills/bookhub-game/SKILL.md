---
name: bookhub-game
description: Use when working on the BookHub game center "夜话书场", its games (including "烬夜西苑" and the "临安夜审"/"长夜客栈" demos), or the shared story JSON, narration/choice UI, MiniMax TTS, endings, audio, or layout. Captures the owner's required story completeness, typewriter/voice behavior, silence rules, BGM volume control, game hall structure, canon, and regression checks.
---

# BookHub 游戏《夜话书场》与《烬夜西苑》开发规范

## 使用时机

在修改 BookHub 的游戏大厅、游戏页面、`src/main/resources/static/game/`、`frontend/public/game/`、剧情 JSON、试玩卷、旁白/选项引擎、TTS 配音、结局页或音频控制前读取本 skill。先看：

- `game/README.md`
- `game/TESTING.md`
- `game/STORY_SCRIPT.md`（完整可读剧本，以 `story/*.json` 为源）
- `src/main/resources/static/game/demos/shared/demo.js`（两款试玩卷的共用引擎）
- `src/main/resources/static/game/src/story-engine.js`
- `src/main/resources/static/game/src/main.js`

游戏文件可以按页面归属修改，但仍使用自己的 worktree/分支；改动后先 `node scripts/sync-game.mjs` 同步 `frontend/public/game`，再跑校验和实机检查。

## 多游戏大厅与试玩卷（2026-12-25 新增）

- 游戏中心入口 `frontend/src/app/(app)/game.tsx` 现在是**原生游戏大厅**，不再一进页面就加载《烬夜西苑》。`GAME_CATALOG` 当前三张卷宗：
  - 卷一《烬夜西苑》（完整版）：`/game/index.html`
  - 卷二《临安夜审》（试玩）：`/game/demos/linan/index.html`
  - 卷三《长夜客栈》（试玩）：`/game/demos/changye/index.html`
- 大厅品牌叫「夜话书场」；标题栏仍是「游戏中心」，进入游戏后标题变为游戏名，左侧出现「书场」按钮，Android 返回键先回大厅。大厅背景是 `assets/art/study.jpg`，三张封面依次为 `assets/art/cg-dawn.jpg`、`assets/games/linan-cover.jpg`、`assets/games/changye-cover.jpg`。
- 选游戏后才加载 Web iframe / 原生 WebView。不要为了“修复大厅”把 `GAME_CATALOG` 变回单个 URL，也不要在 `game.tsx` 里删掉 iframe/WebView 分支。
- 两款试玩卷共用 `demos/shared/demo.js` 与 `demo.css`，每个卷只维护 `story.json`、`index.html`、封面/场景图与 `audio/`。试玩数据支持 `requiresAll`、`requiresAny`、`fallback` 三个结局条件字段；线索卡和证物卡都从 `story.clues` 渲染。
- 试玩卷当前数据：临安夜审 3 节点/9 选择/4 结局/5 张证物卡；长夜客栈 3 节点/9 选择/4 结局/6 张线索卡。两卷的节点旁白和选择结果有 MiniMax 配音；结局是纯文本多段卡。试玩标题入卷有合成提示音，普通按钮仍静音，BGM 音量面板共用 `jinye.bgmVolume`。
- 新增游戏时：在 `GAME_CATALOG` 加卡片和封面，把入口放进 `static/game/demos/<id>/`（或独立目录），并更新 `scripts/sync-game.mjs` 的同步结果、`game/tools/test-demos.mjs` 和 README。
- 新素材生成：试玩封面/场景图用 MiniMax `image_generation`（本机 `MINIMAX_AVATAR_API_KEY` 可用），新 TTS 用 `MINIMAX_MEDIA_API_KEY` + `speech-02-turbo`（临安 `audiobook_male_1`，长夜 `audiobook_male_2`）。密钥只从 `C:\Users\User\Desktop\backend\.env.local` 读取，绝不打印或提交，也不要提交 `.local/`。
- 已知开发注意：在 Web 地址栏直接打开 `/game` 会被 `frontend/public/game` 静态目录抢先命中《烬夜西苑》；验证大厅要走 App 内「游戏中心」入口（例如从「我的」页点击）。不要因此误删静态目录。

## 用户的硬性要求

1. **故事必须完整讲完。**
   - 不能再用一两句话草率收尾；不得改回“西苑的灰被更大的风暴吹散”这种悬空收束。
   - 终幕要明确揭开真相，四个主线结局都必须有完整尾声，人物去向要交代。
   - 当前终幕最终节点为 6 段真相揭示；四个主线结局各为 5 段尾声。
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
- 主结局正文是多段数组，结尾页 `screen-story-end` 需要可纵向滚动；`finishStory()` 负责把 `ending.text` 数组传给 `setParagraphs()`，并显示「全书终」。
- 死亡结局正文仍是单段自动配音打字；结果页多段/单段文字不能位移。

## 音频与配音约定

- 旁白（含终幕真相节点）、64 段选择结果、8 段死亡结局使用 MiniMax TTS，当前叙事声线为 `audiobook_male_1`，语速约 0.84、音高约 -2（死亡为更慢更低）。
- 四个主线结局尾声目前是纯文本多段展示（没有单独的 ending MP3 / 打字机）；没有明确要求前不要擅自改成配音或加长等待。
- 嘉靖声线要求：**声音大、有帝王压迫感、不要粗哑**。当前使用 `Chinese (Mandarin)_Male_Announcer`，speed 0.78、pitch -1、vol 2.0（此前音量 1.0 的版本被认为不够大）。
- 新增或改文本时，必须重新生成对应 MP3 并替换两份静态文件；节点配音在 `voices.json`，选择结果在 `result-voices.json`，死亡结局在 `death-voices.json`。
- 不要预加载全部 64 段结果音频；初始只预加载节点 + 死亡配音，当前节点的三条结果音频在 `buildChoices()` 中按需预加载。
- 环境密钥只从 `C:\Users\User\Desktop\backend\.env.local` 读取，绝不打印或提交，也不要提交 `.local/`。

## 音频/交互实现踩点

- `main.js` 的全局 click 监听只负责 `AudioFX.start()` 和标题入卷音效，不应调用普通点击音。
- `updateSoundBtn()` 不得再用 `textContent` 覆盖音乐图标；它只更新显示、音量和 aria-label。继续旧存档时要调用 `window.JinYe.refreshSoundBtn()`。
- 删掉闪屏的调用不等于删掉相关 CSS/函数；确认没有调用即可，不要误触 `screen-flash`。
- `finishStory()` 可能收到数组或字符串形式的 `ending.text`；保留两种都兼容。
- 修改旁白文本后：更新 `story/finale.json` 等数据 → 生成对应 MP3 → 更新 `game/STORY_SCRIPT.md` 或重新汇总 → sync → validate → route test → 实机检查。

## 实机验收清单

- 选择选项：无 `screen-flash.is-flashing`；结果文本按语音逐字显示，提示在语音与打字完成后出现。
- 普通按钮点击计数为 0：进入西苑、人物点击、下一幕、回到扉页、从头再来、选项、继续、弹窗按钮。
- 旁白/角色旁白：打字前中后 `story-text` 与 `story-narration` 顶部坐标一致；内容完成不掉落。
- 背景音乐：点音乐图标开弹窗；滑到例如 65% 后当前 BGM 的 `audio.volume` 真的变化；刷新后仍保持；输入为 0 时图标可呈静音态。
- 四结局：在 375×667 与 396×840 下都能看到完整多段尾声；`screen-story-end` 可滚动；结尾文案和末尾「全书终」能出现。
- 收尾命令：`node game/tools/validate-story.mjs`、`node game/tools/test-routes.mjs`、`node game/tools/test-game-assets.mjs`、`node game/tools/test-game-e2e.mjs`、`node game/tools/test-demos.mjs`、`pnpm typecheck`、`node scripts/sync-game.mjs`。
- 发布环境：用户可能把主工作树切到旧分支 `fix/game-audio-noise`，那会让 8088 显示最早 demo；发现后切回 `main` 并重新加载。不要因此误改页面代码。

## 当前可读剧本

- `game/STORY_SCRIPT.md`：完整五章、72 个选择的结果、8 个死亡结局、4 个主线结局尾声及「全书终」。
- 剧情数据唯一来源仍是 `src/main/resources/static/game/story/*.json`；改数据后应同步更新 `STORY_SCRIPT.md`。
- 两款试玩卷的剧情数据在 `src/main/resources/static/game/demos/linan/story.json` 与 `.../changye/story.json`。
