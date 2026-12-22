# BookHub 移动端（React Native + Expo）

AI 阅读 App 的 Android / iOS 客户端，对接本仓库的 Spring Boot 后端。

> 当前状态：阶段 0–2 已完成，阶段 3 已接入书架（含基于书架相似度的为你推荐）、赚钱 Tab（阅读任务/签到）、赚钱中心（签到日历与赚钱方式）、书籍详情、阅读器（章节级进度与阅读计时）、我的统计/头像；首页双列瀑布流（中文书优先、分类筛选、搜索、真实封面）已接入；AI 助手已接入阅读对话、3 个推荐提问、SSE 流式输出和本地兜底；后端已有 1440 本书（1000 英文 + 440 中文）。下一步继续 AI 剧情分析、防剧透、章节引用与推荐。
>
> 项目整体介绍、架构、接口与详细开发阶段见根目录 [README.md](../README.md) 和 [开发方案](../docs/BOOKHUB_DEVELOPMENT_PLAN.md)。

## 技术栈

- Expo + React Native + TypeScript + Expo Router
- React Native Paper
- axios（统一请求、JWT 注入、401 处理）
- expo-secure-store（token 安全存储）
- expo-image-picker（头像选择）
- expo-image（图片加载和缓存）
- FlashList / Masonry 双列瀑布流
- AsyncStorage 或 SQLite（阅读进度本地缓存）

## 五个 Tab

| Tab | 内容 |
|---|---|
| 首页 | 继续阅读、推荐书单、双列不等高瀑布流 |
| 发现 | 搜索、分类/榜单、AI 根据内容找书 |
| AI 助手 | 剧情分析、人物分析、防剧透对话 |
| 书架 | 想读 / 在读 / 已读、阅读进度 |
| 我的 | 头像、昵称、阅读统计、设置、退出登录 |

## 运行

```powershell
cd frontend
pnpm install
pnpm start
```

`pnpm start` 实际执行 `expo start --port 8088`（8081 被其他项目占用）。

- 浏览器预览：`http://localhost:8088/`
- Android 真机：Expo Go 扫描二维码，或输入 `exp://10.1.6.16:8088`

### API 地址

在 `frontend/.env` 中配置电脑的局域网 IP：

```env
EXPO_PUBLIC_API_BASE_URL=http://10.1.6.16:8082
```

`.env`、`.env.local` 都在 `.gitignore` 里，不要提交；`.env.example` 只放示例。

## 测试

```powershell
pnpm typecheck
pnpm exec expo export --platform android --output-dir dist
```

手工测试重点：

- 登录/注册
- 首页双列瀑布流、下拉刷新、加载更多
- 书籍详情、加入书架
- 阅读器打开、切换章节、调整字号
- 退出阅读后重新打开，回到上次位置
- 发现页搜索与 AI 找书
- AI 助手防剧透开关、章节引用待补；流式回答与本地兜底已接入
- 我的页面头像上传、退出登录

## 目录规划

```text
src/
├── app/
│   ├── _layout.tsx
│   ├── (auth)/                 登录、注册
│   └── (app)/
│       ├── _layout.tsx         登录守卫
│       ├── (tabs)/             5 个底部 Tab
│       │   ├── _layout.tsx
│       │   ├── index.tsx
│       │   ├── discover.tsx
│       │   ├── ai.tsx
│       │   ├── bookshelf.tsx
│       │   └── profile.tsx
│       ├── book/[id].tsx       书籍详情
│       └── reader/[id].tsx     阅读器
├── api/                        auth / books / reading / search / recommend / ai
├── auth/                       AuthContext / tokenStore
├── components/                 BookCard / BookCover / ...
├── hooks/
├── types/
└── utils/
```

## 说明

- 旧 TaskHub 的任务列表、任务表单、管理员页面已在阶段 0 删除。
- 书籍正文、Lucene 索引、AI 数据放在后端的 `.local/` 目录，不提交 Git。
- AI 网关目前不支持 embedding / rerank / 图片输入；AI 功能按纯文本设计。
- 当前在 Windows 上开发，iOS 代码按跨平台方式编写，待后续 iPhone 真机验证。
