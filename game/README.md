# BookHub 剧情游戏「书页奇旅」

当前实现是一份**零依赖的静态 H5 剧情游戏**（原生 HTML / CSS / JS），由 Expo 页面 `/game` 通过 iframe（Web）或 WebView（Android / iOS）加载，不需要安装 Cocos Creator，也没有额外的构建步骤。后续如果确实需要 Cocos 的动画/物理能力，再替换 `static/game/` 下的产物即可，宿主页面不用改。

## 目录结构

```text
backend/
├─ game/
│  └─ README.md                              # 本说明
├─ frontend/src/app/(app)/game.tsx           # 宿主页面：检查 index.html 是否存在，再 iframe / WebView 加载
└─ src/main/resources/static/game/
   ├─ index.html                             # 游戏入口
   ├─ src/main.js                            # 剧情引擎（对话、选项、打字机、存档、结局）
   └─ assets/
      ├─ style.css                           # 视觉样式（纸张质感、竖屏适配、减少动效）
      └─ story/chapter1.json                 # 剧情数据：台本、选项、结局都在这里
```

## 当前玩法

- 主题：书页奇旅——主角跌进一本残缺的书，需要选择修复故事的方式。
- 结构：第一章 3 个开场对话 + 2 个选择点 + 2 个结局（约 3 分钟读完）。
- 交互：打字机文本、轻触继续、选项、自动播放、本地存档续读、结局收集。
- 适配：竖屏优先，安全区适配，`prefers-reduced-motion` 下取消动画；桌面端居中显示为书页卡片。

操作方式：

- 轻触对话框或按 `空格` / `回车`：补全当前文字，或进入下一句；
- 点击选项或按数字键 `1` / `2`：做出选择；
- 右上角「自动」：文字读完后自动进入下一句（遇到选项会停下）；
- 重新打开页面时，若存在未完成的存档，扉页会出现「继续阅读」。

## 修改剧情

只改 `assets/story/chapter1.json`，不需要动引擎：

```json
{
  "id": "book-of-wonder",
  "title": "书页奇旅",
  "subtitle": "一本残缺的书，等一个愿意读下去的人。",
  "version": 1,
  "start": "scene_01",
  "nodes": {
    "scene_01": {
      "type": "dialogue",
      "act": 1,
      "mood": "night",
      "speaker": "旁白",
      "text": "……",
      "next": "scene_02"
    },
    "choice_01": {
      "type": "choice",
      "act": 1,
      "mood": "wind",
      "speaker": "你的选择",
      "text": "你要先做什么？",
      "options": [
        { "text": "……", "next": "scene_04a", "setFlag": "followed" }
      ]
    },
    "ending_01": {
      "type": "ending",
      "act": 3,
      "mood": "dawn",
      "endingId": "ending_01",
      "title": "结局 · 未完的书",
      "text": "……"
    }
  }
}
```

字段约定：

| 字段 | 说明 |
|---|---|
| `type` | `dialogue`（对话）、`choice`（选择）、`ending`（结局） |
| `act` | 幕数，用于「第一幕 / 第二幕 / 终幕」和进度条；最大值即总幕数 |
| `mood` | 氛围：`night` / `wind` / `chase` / `still` / `dawn`，影响主题色 |
| `speaker` | 对话角色名；`旁白` 会使用旁白样式 |
| `text` | 台本，支持 `\n` 换行 |
| `next` | 下一个节点 id（`dialogue` 必填，`choice` 的每个选项必填） |
| `options[].setFlag` | 选择后写入存档标记，供后续扩展分支/奖励使用 |
| `endingId` | 结局唯一标识，用于结局收集 |

引擎在读取剧情时会做一次校验：起始节点、`next` 指向、选项和结局的必填字段有误会直接显示错误页并指出节点，避免线上白屏。新增章节时可以复制 `chapter1.json`，或把引擎的 `STORY_URL` 改成章节索引，再按需扩展。

## 已有能力

- 本地存档：`localStorage` 键 `bookhub.game.save.v1`，记录当前节点和选择标记；
- 结局收集：`localStorage` 键 `bookhub.game.endings.v1`，扉页显示「已解锁 x / 2」；
- 宿主事件（见下节）；
- 兼容性：只用基础 DOM API 和 `fetch`，不依赖框架与外部字体/图片，主流现代 WebView 可直接运行。

## 与 BookHub 联动

游戏不直接持有用户 Token。需要发金币、记录结局或同步存档时，推荐在宿主页面监听事件：

1. 游戏通过 `window.parent.postMessage`（Web）或 `window.ReactNativeWebView.postMessage`（原生）上报；
2. Expo 页面收到事件后，用当前登录 Token 调用 BookHub 后端接口；
3. 后端校验用户身份后发放奖励或保存进度。

事件格式（Web 用 `event.data`，原生用 `JSON.parse(event.nativeEvent.data)`）：

| 时机 | 事件 |
|---|---|
| 剧情加载完成、回到扉页 | `{ source: "bookhub-game", type: "ready", storyId, title, endings }` |
| 进入节点 | `{ source: "bookhub-game", type: "node", nodeId, nodeType, act }` |
| 做出选择 | `{ source: "bookhub-game", type: "choice", nodeId, optionIndex, option }` |
| 到达结局 | `{ source: "bookhub-game", type: "ending", endingId, title, flags }` |

宿主也可以给游戏发指令（Web 用 `iframe.contentWindow.postMessage`，原生用 `injectJavaScript`）：

```js
{ source: "bookhub-host", type: "restart" } // 从头开始
```

## 本地预览

不需要启动后端，直接用任意静态服务器打开 `static/game` 目录即可，例如：

```powershell
cd src/main/resources/static/game
npx serve -l 5173 .
# 浏览器打开 http://localhost:5173/
```

完整链路则照常启动后端（默认 `8082`）和前端，进入 App 的「游戏」页面。`fetch` 读取的是相对路径，部署到 `/game/` 下即可工作。

## 重新打包后端

```powershell
mvn -DskipTests package
```

## iframe 与安全响应头

Web 端是跨源 iframe，Spring Security 默认会下发 `X-Frame-Options: DENY`。`SecurityConfig` 已改为用 `Content-Security-Policy: frame-ancestors ...`，允许 `${app.cors.allowed-origin-patterns}`（即 CORS 允许的前端来源）嵌入。部署到新域名时，记得同步设置 `CORS_ALLOWED_ORIGINS`。

## 后续如果改用 Cocos

1. 在 `game/story-game/` 下用 Cocos Creator 3.8 新建 Empty 2D 工程，设计分辨率 750 × 1334、Fit Width；
2. 用 Web Mobile 构建，把产物（包含 `index.html`）覆盖到 `src/main/resources/static/game/`；
3. 保持同样的 `postMessage` 事件约定（`ready` / `node` / `choice` / `ending`），宿主页面无需修改；
4. 记得把本文件的结构说明同步更新。
