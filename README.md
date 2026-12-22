# 基于 Spring Boot + Spring Security + JWT + PostgreSQL + React Native + TypeScript 的智能阅读推荐平台设计与实现

**BookHub** — AI 阅读 App

> English title: Design and Implementation of an Intelligent Reading and Recommendation Platform Based on Spring Boot, Spring Security/JWT, PostgreSQL, React Native, and TypeScript

[![CI](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml/badge.svg)](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml)

一个 **Java Spring Boot + React Native (Expo)** 的阅读应用，目标功能：

- 1000+ 本公版书
- 首页 / AI 助手 / 赚钱 / 书架 / 我的 五个底部 Tab
- 首页双列不等高瀑布流推荐
- 阅读进度自动保存，重新打开书直接回到上次位置
- 根据读过的书做个性化推荐
- AI 剧情分析（RAG、防剧透、章节引用）
- AI 根据剧情或原文片段推断书名
- 用户头像上传、个人资料
- 内容安全审核和“去 AI 腔”回答风格控制

> **当前状态**：阶段 0–2 已完成，阶段 3 已接入书架、阅读器、章节级进度、阅读奖励和我的统计。旧 TaskHub 任务、管理员相关后端与手机端代码已删除；新建了 `bookhub` 数据库；已导入 1440 本公版书（1000 英文 + 440 中文）；手机端首页双列瀑布流（分类筛选、搜索、真实封面）、AI 助手（书架上下文对话 + 3 个推荐提问）、赚钱 Tab（阅读任务/签到）、赚钱中心（签到日历与多种赚钱方式）、书架（含基于书架相似度的为你推荐）、书籍详情、阅读器、章节级进度恢复、我的/头像/统计已接入；字号与精确滚动位置恢复待补，下一步继续 AI 剧情分析、防剧透、章节引用与推荐。
>
> 详细的逐步开发方案（每一步改什么功能、哪些文件、怎么测试）见 [docs/BOOKHUB_DEVELOPMENT_PLAN.md](docs/BOOKHUB_DEVELOPMENT_PLAN.md)。

---

## 技术栈

| 层 | 选型 |
|---|---|
| 后端 | Java 17、Spring Boot 3.5.16、Spring Security、JWT、Spring Data JPA |
| 数据库 | PostgreSQL 16、Flyway |
| 全文检索 | Apache Lucene（BM25 / MoreLikeThis） |
| 缓存 | Redis（可选，后续用于推荐/热点） |
| AI | 公司大模型网关，OpenAI 兼容接口，模型 `deepseek-flash` |
| 手机端 | React Native + Expo + TypeScript + Expo Router |
| UI | React Native Paper、FlashList 双列瀑布流 |
| 本地存储 | Expo SecureStore（token）、AsyncStorage（阅读进度缓存） |
| 测试 | JUnit 5、Mockito、MockMvc、H2；前端 TypeScript 类型检查 |
| CI | GitHub Actions |

---

## 五个底部 Tab

1. **首页**：继续阅读、推荐书籍、双列瀑布流
2. **发现**：搜索、分类/榜单、AI 根据内容找书
3. **AI 助手**：当前支持阅读助手对话、书架上下文和推荐提问；剧情分析、防剧透、章节引用待补
4. **书架**：想读 / 在读 / 已读、阅读进度
5. **我的**：头像、昵称、偏好设置、退出登录

---

## 核心功能设计

### 阅读进度

不保存屏幕像素位置，保存逻辑位置：

```text
book_id + chapter_id + chapter_index + block_index + char_offset + percent
```

- 字体大小、屏幕尺寸变化后仍能回到同一段内容
- 本地缓存 + 服务端同步
- 多设备登录可恢复
- 阅读时节流上报，退出时强制上报
- 冲突按更新时间/版本处理

### 推荐系统

当前 AI 网关不提供 embedding / rerank，因此推荐先用 Java + 标签 + Lucene：

**召回通道**

- 内容相似（Lucene MoreLikeThis / BM25）
- 标签、分类、作者偏好
- 同作者/同系列
- Item-CF（书-书共现）
- User-CF（用户阅读集合相似）
- 热门/高口碑
- 探索召回

**排序**

先使用可解释的启发式打分：

```text
score =
  0.35 * 内容相似度
+ 0.20 * 标签/作者偏好
+ 0.15 * 协同过滤
+ 0.15 * 书籍质量
+ 0.10 * 热度
+ 0.05 * 新鲜度
```

后续积累足够的阅读/点击数据后，再考虑学习排序模型。

**重排**

- 同作者、同分类限流
- MMR 多样性
- 探索位
- 生成推荐理由
- 排除已读和“不感兴趣”的书

### AI 剧情分析

```text
用户问题
 → 读取当前阅读进度
 → 默认只检索已读章节的切块（Lucene）
 → 拼接书籍元数据 + 相关片段
 → deepseek-flash
 → 回答 + 章节引用
```

- 默认防剧透，用户明确开启“允许剧透”后才放开未读章节
- 回答尽量具体到情节、人物、章节
- 不编造原文引用、不输出大段正文
- 不把整本书直接塞进 prompt

### AI 找书

```text
剧情描述 / 原文片段
 → 关键词提取
 → Lucene 召回候选
 → LLM 对候选排序
 → Top 3~5 候选书名 + 置信度 + 理由
```

- 低置信度时明确提示“不确定”
- 不编造不存在的书名
- 粘贴原文时优先精确匹配

### AI 内容安全与回答风格

- 输入审核 + 输出审核
- Prompt 注入防护
- 限流、额度控制、日志脱敏
- 回答风格：普通读书人语气，先结论后解释，避免“首先/其次/总之”等套话
- 先不做模型微调；通过 prompt + few-shot + RAG + 用户反馈迭代
- 后续如果数据量足够，再考虑 LoRA/SFT/DPO 或安全分类器

> 公司网关目前**不支持 embedding / rerank / 图片输入**；AI 功能按纯文本设计。

---

## 系统架构

```text
React Native + Expo
  │ REST + SSE
  ▼
Spring Boot（单体）
  ├── auth / user / profile / avatar
  ├── book / chapter / import
  ├── bookshelf / reading progress
  ├── search（Lucene）
  ├── recommend（事件采集 + 多路召回 + 排序）
  └── ai（LLM 客户端 + RAG + 内容审核）
  │
  ├── PostgreSQL 16（database: bookhub）
  ├── .local/storage/（书籍正文、封面、头像）
  ├── .local/lucene/（全文索引）
  └── OpenAI 兼容 LLM 网关
```

---

## 本地环境

### 已安装环境

- Java 17
- Maven 3.9+
- Node.js 22+
- pnpm 10+
- PostgreSQL 16（本地便携版，`127.0.0.1:5433`）
- Expo Go（Android 真机）

### 数据库

本项目使用本机 PostgreSQL 16：

```text
Host:      127.0.0.1
Port:      5433
Database:  bookhub
User:      taskhub
Password:  taskhub
```

> `bookhub` 数据库已创建，旧 TaskHub 的 `taskhub` 数据库保持不变。

启动数据库：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\db-start.ps1
powershell -ExecutionPolicy Bypass -File scripts\db-create-bookhub.ps1
```

### 导入公版书

书籍原始数据放在 `.local/import/`（`catalog.json` + `texts/`，不提交 Git）。先打包，再执行：

```powershell
mvn -DskipTests package
powershell -ExecutionPolicy Bypass -File scripts\import-books.ps1
```

导入器会把章节正文写到 `.local/storage/books/`，把书籍元数据写入 `bookhub`；重复执行会跳过已导入的书。

数据库查看器：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\db-ui.ps1
# http://127.0.0.1:8084/
```

### 环境变量

本地敏感配置不要提交到 Git。

| 环境变量 | 默认值/说明 |
|---|---|
| `DB_URL` | `jdbc:postgresql://127.0.0.1:5433/bookhub` |
| `DB_USERNAME` | `taskhub` |
| `DB_PASSWORD` | `taskhub` |
| `SERVER_PORT` | `8082` |
| `JWT_SECRET` | 本地默认值；生产必须替换 |
| `JWT_EXPIRATION_MINUTES` | `120` |
| `CORS_ALLOWED_ORIGINS` | 本地/局域网来源，逗号分隔 |
| `DEEPSEEKFLASH_API_KEY` | 公司网关 Key，必填，仅本地环境提供 |
| `BOOKHUB_AI_BASE_URL` | `https://llm.ipinyou.com/v1` |
| `BOOKHUB_AI_MODEL` | `deepseek-flash` |
| `BOOKHUB_AI_PROXY` | 可选；本机访问网关需要代理时填 `http://127.0.0.1:7897` |

AI Key 获取方式：

- 可以在 `.env.local` 中配置（已在 `.gitignore` 中）
- 本地也可以使用 `C:\Users\User\.dsh\.env` 里的 `DEEPSEEKFLASH_API_KEY`
- 不要把 Key 写进 `application.yml`、README、代码或日志

`.env.example` 只放占位符。

### 启动后端

```powershell
# 启动前从本地环境文件注入 Key，不把 Key 写进代码或提交到 Git
$env:DEEPSEEKFLASH_API_KEY = "..."
# 本机访问 AI 网关需要代理时再设置，可选
$env:BOOKHUB_AI_PROXY = "http://127.0.0.1:7897"
mvn spring-boot:run
```

或打包运行：

```powershell
mvn -DskipTests package
java -jar target\backend-0.0.1-SNAPSHOT.jar
```

### 启动手机端

```powershell
cd frontend
pnpm install
pnpm start
```

默认地址：

- 本机 Web：`http://localhost:8088/`
- 手机 Expo Go：`exp://10.1.6.16:8088`

`frontend/.env` 里的 API 地址：

```env
EXPO_PUBLIC_API_BASE_URL=http://10.1.6.16:8082
```

`.env` 不提交到 Git；`.env.example` 已提交。

---

## 书籍数据

- 已导入 **1440 本 Project Gutenberg 公版书**：1000 本英文 + 440 本中文（中文书优先在首页展示）
- 中文书作者名已映射为中文显示名，例如李宝嘉、吴趼人、郁永河
- 中文书在导入时通过 OpenCC 统一转换为简体字，标题、简介、标签和章节正文都使用简体
- 中文主标题后的英文副标题（如 `沪语开路 = Conversational Exercises...`）展示时只保留中文主标题
- 书籍元数据在 `bookhub`：`books`、`authors`、`tags`、`chapters` 等表
- 章节正文在 `.local/storage/books/`；原始下载数据在 `.local/import/`，都不提交 Git
- 导入流程可重复执行、自动去重；`scripts\import-books.ps1` 用于本地导入
- 完整正文不放在数据库大字段里，数据库存元数据、章节结构和文件路径
- `chapter_chunks` 表已建好，搜索/AI 阶段再填充章节切块
- 已下载 1425 本书的真实封面到 `.local/storage/covers/`，15 本缺失使用占位封面

验证：

```sql
select count(*) from books;
```

预期 >= 1000。

---

## 主要接口（规划）

| 模块 | 接口 |
|---|---|
| 认证 | `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/users/me` |
| 个人资料 | `PUT /api/users/me`、`POST /api/users/me/avatar` |
| 头像/封面文件 | `GET /api/files/avatars/{filename}`、`GET /api/files/covers/{filename}`（公开读取） |
| 首页 | `GET /api/home`（可选 `tag`、`language`、`keyword`） |
| 阅读赚钱 | `GET /api/rewards/summary`、`POST /api/rewards/reading`、`POST /api/rewards/checkin`、`POST /api/rewards/tasks/{code}/claim` |
| 书籍 | `GET /api/books`、`GET /api/books/{id}`、`GET /api/books/{id}/chapters`、`GET /api/books/{id}/chapters/{chapterId}` |
| 书架 | `GET /api/shelf`、`GET /api/shelf/{bookId}`、`PUT /api/shelf/{bookId}`、`DELETE /api/shelf/{bookId}` |
| 阅读进度 | `GET /api/books/{bookId}/progress`、`PUT /api/books/{bookId}/progress`、`GET /api/reading/continue` |
| 搜索 | `GET /api/search/books`、`POST /api/search/by-content` |
| 推荐 | `GET /api/recommendations`、`POST /api/events`、`POST /api/recommendations/feedback` |
| 书架推荐 | `GET /api/recommendations/books`（按书架标签/作者/语言推荐相似书） |
| AI | `POST /api/ai/chat`、`GET /api/ai/suggestions`（会话持久化、反馈、剧情分析待补） |
| 运维 | `GET /api/ping`、`GET /api/system/db`、`/actuator/health`、`/actuator/info`、`/swagger-ui.html` |

除认证、ping、健康检查和文档外，接口默认需要登录；用户只能访问自己的书架、进度和 AI 会话。

---

## 测试

### 后端

```powershell
mvn test
```

- 单元测试：JUnit 5 + Mockito
- 集成测试：Spring Boot Test + MockMvc + H2
- 测试不依赖本机 PostgreSQL，也不调用真实 LLM
- AI 调用在测试中使用 mock/fake 客户端

### 手机端

```powershell
cd frontend
pnpm typecheck
```

验证 Android bundle：

```powershell
pnpm exec expo export --platform android --output-dir dist
```

### 手工验收（每阶段完成后）

- 首页：两列瀑布流、滚动加载、推荐理由
- 书架：想读/在读/已读、阅读进度
- 阅读器：退出再进入能恢复位置；换字号位置仍正确
- 搜索：书名/作者/标签/剧情描述找书
- AI 助手：防剧透开关、章节引用、流式回答、违规拒绝
- 我的：头像上传后持久保存
- 真机：Android Expo Go 扫码测试；iOS 后续验证

---

## 目录结构（目标）

```text
backend/
├── src/main/java/com/example/backend/
│   ├── BackendApplication.java
│   ├── common/                 统一响应、错误码、异常、分页
│   ├── config/                 Security、OpenAPI
│   ├── security/               JWT、401/403
│   ├── user/                   用户/认证/个人资料
│   ├── web/                    ping、数据库自检
│   ├── book/                   书籍、作者、标签、章节、导入
│   ├── reading/                书架、阅读进度、书签
│   ├── recommend/              用户事件、召回、排序、推荐日志
│   └── ai/                     LLM 客户端、RAG、内容审核
├── src/main/resources/
│   ├── application.yml
│   └── db/migration/           Flyway 迁移
├── docs/
│   └── BOOKHUB_DEVELOPMENT_PLAN.md
├── frontend/                   React Native + Expo
│   └── src/
│       ├── app/
│       │   ├── (auth)/         登录、注册
│       │   └── (app)/
│       │       ├── (tabs)/     首页/发现/AI助手/书架/我的
│       │       ├── book/[id].tsx
│       │       └── reader/[id].tsx
│       ├── api/                auth、books、reading、search、recommend、ai
│       ├── hooks/
│       ├── components/
│       ├── types/
│       └── utils/
├── scripts/                    数据库启停、导入脚本
├── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## 开发阶段

| 阶段 | 内容 |
|---|---|
| 0 | ✅ 清理旧 TaskHub 任务功能，新建 `bookhub`，5 Tab 骨架 |
| 1 | ✅ 导入 1000 本公版书，书籍/章节接口 |
| 2 | ✅ 首页双列瀑布流、书籍详情、我的/头像、赚钱 Tab |
| 3 | 🔄 书架、阅读器、章节级阅读进度、阅读赚钱任务已接入；字号/主题和精确滚动位置恢复待补 |
| 4 | 搜索、AI 根据内容找书 |
| 5 | 🔄 已接入书架相似推荐（标签/作者/语言）；事件、排序与反馈待补 |
| 6 | AI 剧情分析、防剧透、内容审核 |
| 7 | 测试、CI、Docker、部署与收尾 |

每一步的功能、代码改动、测试方法见 [开发方案](docs/BOOKHUB_DEVELOPMENT_PLAN.md)。

---

## 说明

- 本项目已从 TaskHub 任务管理系统转型为阅读 App，旧任务功能已在阶段 0 删除。
- 开发过程中 AI Key 只从本地环境变量读取，禁止提交到仓库。
- 所有书籍数据使用公版书或合法授权来源；不抓取盗版内容。
- 当前网关不支持 embedding / rerank，因此搜索和推荐先用 Lucene 实现；后续有 embedding 服务时再增加向量召回。
