# 烬夜西苑 · 剧情游戏 Demo

当前版本是「游戏中心」里的可玩序章 Demo：暗黑、血红风格，Web 端通过 iframe、Android/iOS 端通过 WebView 加载同一份静态页面。

## 目录

```text
game/README.md                                  # 本说明
frontend/src/app/(app)/game.tsx                 # 宿主页面（状态检查 + iframe / WebView）
src/main/resources/static/game/
├─ index.html                                   # 标题、巷子、院子、结束页
├─ assets/style.css                             # 暗黑血红视觉
└─ src/main.js                                  # 交互、卷宗、程序化音效与粒子
```

## 当前 Demo 内容

1. 标题页：点击「点击入卷」进入（同时解锁浏览器音频）。
2. 序章 · 巷风：风、纸灰、左侧朱门；三个选项：
   - 推门进去
   - 贴墙听一听（获得「门后的半句话」）
   - 退到巷口
3. 永寿宫 · 偏院：左右拖动画面查看院子，点击红点检查：
   - 水井 → 「井沿的火油」
   - 窗纸 → 「窗后的人影」
   - 枯树 → 「枯树上的白绫」
   - 正房的门 → 线索满 2 条后可推门，进入 Demo 结束页
4. 卷宗：记录已发现的线索；右上角「声 / 静」可开关音效。

## 声音

当前 Demo 的风声、低频持续音、心跳、门轴声与结局低频提示音都由 Web Audio API 在浏览器里程序化生成，不依赖外部音频文件。人物配音（MiniMax TTS）将在后续正式章节接入。

## 在 App 里查看

- 先重新打包并重启后端：`mvn -DskipTests package`，再启动 `target/backend-0.0.1-SNAPSHOT.jar`；
- 前端刷新后进入「我的」→「游戏中心」；
- 也可以直接打开 `http://127.0.0.1:8082/game/index.html` 预览。

Web 端 iframe 依赖 `SecurityConfig` 中的 `frame-ancestors` 配置；换部署域名时同步调整 `CORS_ALLOWED_ORIGINS`。
