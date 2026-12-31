# BookHub-独立全栈开发（React Native / Expo）｜2026.12–至今

**主要职责：** 独立负责 React Native 前端、Spring Boot 后端、PostgreSQL 数据层、AI 能力接入和线上部署，打通从页面交互、接口、数据存储到运维的完整链路。

**BookHub 智能阅读平台（React Native 多端 + AI 阅读助手）**  
线上地址：https://synfjdbdh.top  
代码仓库：https://github.com/shuyan0723/TaskHub-  
技术栈：React Native 0.88、Expo 58、Expo Router、TypeScript、React Native Web、Electron、SSE、Spring Boot 3.5、Spring Security/JWT、PostgreSQL、pgvector、Flyway、MiniMax TTS、OpenAI 兼容大模型

1. **跨端工程化：** 一套 React Native、Expo 和 TypeScript 代码同时覆盖 Web、Android、Windows 三端和 30 个页面；按 768、1200、1440 三档响应式断点切换侧栏、Tab 和 2–5 列瀑布流。
2. **阅读分页引擎：** 按视口、字号和中英文字符宽度动态分页，FlatList 和 PanResponder 实现滑动翻页、点击翻页和 14–26px 字号重排；进度保存采用 300ms 防抖，卸载时补报最新进度，并支持按章节和页码恢复。
3. **服务端听书：** Chrome 缺少语音包时，改为由后端 MiniMax 按页合成 MP3，并以 voice 和文本做 SHA-256 缓存；前端管理 Blob/Audio 生命周期和 requestId，支持暂停、继续、翻页切换，原生端保留系统 TTS。
4. **AI 流式交互：** 使用 expo/fetch 和 ReadableStream 解析跨 chunk 的 SSE，处理 start、delta、sources、books、done 事件；AbortController 可随时停止生成，requestId 防止旧流覆盖新会话。
5. **RAG 检索：** 按 650–900 字切块并保留 120 字重叠，SHA-256 校验跳过未变化章节；pgvector 使用 HNSW 余弦索引召回 Top20，再按每章最多 2 块、最多 6 个来源、9000 字上下文注入模型。
6. **MCP 工具调用：** 实现 MCP stdio 的 initialize、tools/list、tools/call 闭环，支持最多 4 轮工具循环、结果截断和超时降级；模型异常时自动回退本地建议。
7. **统一鉴权：** 后端采用 Spring Security 和 JWT，前端 Axios 拦截器统一附加 token 并处理 401；原生端用 SecureStore、Web 端降级 localStorage 持久化登录态，Flyway 管理 PostgreSQL 迁移。
8. **数据工程：** 编写 Gutenberg 数据下载、导入脚本，完成书目清洗、繁转简、封面映射并批量入库 PostgreSQL，支撑 1,500+ 本图书、6 万+ 章节。
9. **阅读奖励闭环：** 前端每 15 秒批量上报阅读时长，并在离开页面时补报；后端统一计算金币和每日上限，上报失败不阻塞阅读。
10. **工程质量：** 使用 JUnit 5、MockMvc 和 H2 建立 87 项后端测试，GitHub Actions 并行执行 Maven 测试与前端 TypeScript 类型检查。
11. **线上交付：** 采用 Nginx、systemd 和 HTTPS 部署 Spring Boot 与 Web 前端，并通过 Electron 打包 Windows 桌面端；同时用 iframe 和 WebView 复用同一套 H5 游戏资源，避免多端重复开发。
