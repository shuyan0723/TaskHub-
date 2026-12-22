# 基于 Spring Boot + Spring Security + JWT + PostgreSQL + React Native + TypeScript 的智能阅读推荐平台设计与实现

**BookHub** — AI 阅读 App

> English title: Design and Implementation of an Intelligent Reading and Recommendation Platform Based on Spring Boot, Spring Security/JWT, PostgreSQL, React Native, and TypeScript

[![CI](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml/badge.svg)](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml)

代码仓库：`https://github.com/shuyan0723/TaskHub-.git`（分支 `main`）

BookHub 是一个面向公版书阅读的移动端应用，包含书籍浏览、搜索、书架、阅读器、阅读金币、AI 阅读助手、相似书推荐和个人资料管理。

## 当前状态

- 书籍：1440 本（英文 1000 本，中文 440 本），58,468 个章节
- 封面：1425 本有本地封面，15 本无封面
- 中文内容：标题、简介、作者、正文已统一为简体中文
- 书架、阅读器、章节与页码级阅读进度、阅读奖励、个人资料已接入
- AI 助手已接入 OpenAI 兼容大模型，支持 SSE 流式输出和历史对话
- AI 服务不可用或 Key 失效时，自动给出正常的本地建议，不向用户展示故障文案
- 后端自动化测试：51 个通过

## 页面功能

| 页面 | 路由 | 功能 |
|---|---|---|
| 登录 | `/login` | 账号、密码登录，JWT 登录状态持久化 |
| 注册 | `/register` | 填写用户名、账号、密码；用户名支持文字和数字，账号可自行设置；注册后自动登录 |
| 首页 | `/` | 问候语；书名/作者搜索；13 个分类筛选；双列瀑布流；分页加载；下拉刷新；真实封面 |
| 书籍详情 | `/book/[id]` | 展示封面、作者、字数、章节数、中文标签、简介；设置想读/在读/已读；移出书架；开始或继续阅读 |
| 阅读器 | `/reader/[id]` | 章节正文自动分页；左右滑动翻页；上一页/下一页（章节边界自动切换章节）；恢复上次章节和页码；自动保存进度；自动加入书架；阅读时长累计金币 |
| AI 助手 | `/ai` | 3 个推荐提问；SSE 流式对话；结合书架和书库候选回答；左侧滑出最近对话；新对话；AI 异常时给出正常本地建议 |
| 赚钱 | `/rewards` | 金币余额、今日阅读进度、签到、阅读任务、金币规则、金币明细；蓝色余额卡片可进入赚钱中心 |
| 赚钱中心 | `/earn` | 最近 7 天签到日历、立即签到、阅读任务领取、赚钱方式和金币规则 |
| 书架 | `/bookshelf` | 全部/在读/想读/已读筛选；阅读进度；继续阅读；移出；底部双列瀑布流相似书推荐和「换一批」 |
| 我的 | `/profile` | 头像、昵称、邮箱/账号、简介；今日阅读/书架数/金币统计；3×3 常用功能九宫格；退出登录 |
| 帮助中心 | `/help` | 常用功能使用说明和常见问题 |
| 关于 BookHub | `/about` | 应用介绍、书籍数据和技术栈 |
| 编辑资料 | `/profile-edit` | 上传头像（相册选取、1:1 裁剪）；修改昵称和简介；邮箱只读并显示绑定状态；保存后返回 |

底部 Tab 顺序：**首页 / AI 助手 / 赚钱 / 书架 / 我的**。

## 技术栈

| 层 | 选型 |
|---|---|
| 后端 | Java 17、Spring Boot 3.5.16、Spring Security、JWT、Spring Data JPA |
| 数据库 | PostgreSQL 16、Flyway |
| AI | OpenAI 兼容接口，默认模型 `deepseek-flash`；支持普通回答、SSE 流式回答和本地兜底 |
| 手机端 | React Native、Expo、TypeScript、Expo Router |
| UI / 文件 | React Native Paper、expo-image、expo-image-picker、expo-secure-store |
| 测试 | JUnit 5、Mockito、MockMvc、H2；前端 TypeScript 类型检查 |

## 快速启动

以下命令在项目根目录执行。

> 新电脑从零部署的完整步骤见 [BookHub-项目说明.txt](BookHub-项目说明.txt)。

### 1. 环境要求

- JDK 17
- Maven 3.9+
- Node.js 22+
- pnpm 10+
- PostgreSQL 16
- Python 3.10+（仅下载书籍数据时需要）
- Expo Go（Android 真机调试）
- AI Key：`DEEPSEEKFLASH_API_KEY`

### 2. 启动数据库

默认开发数据库：

```text
Host:      127.0.0.1
Port:      5433
Database:  bookhub
User:      taskhub
Password:  taskhub
```

使用项目脚本启动：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\db-start.ps1
powershell -ExecutionPolicy Bypass -File scripts\db-create-bookhub.ps1
```

可选启动数据库查看器：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\db-ui.ps1
# http://127.0.0.1:8084/
```

> 脚本默认使用本机便携版 PostgreSQL；如果你的 PostgreSQL 路径不同，设置 `PG_BIN` 指向其 `bin` 目录。新克隆仓库没有 `.local/pgdata`，新机器建议自行安装 PostgreSQL 16，并按 [BookHub-项目说明.txt](BookHub-项目说明.txt) 创建用户和数据库；后端通过 `DB_URL`、`DB_USERNAME`、`DB_PASSWORD` 覆盖默认连接。
>
> 当前机器已导入书籍数据；新环境只有在数据库为空时才需要下面的书籍导入步骤。

### 3. 准备并导入公版书（新环境可选）

`.local/` 不提交 Git，书籍正文、封面和导入原始数据都在本地。只有数据库为空或换新机器时才需要。新环境可以直接运行数据准备脚本（需要 Python 3.10+、curl 和网络，约下载 1GB）：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\prepare-books.ps1
```

也可以从项目负责人处获取 `.local` 数据包，放到项目根目录后跳过下载。然后打包并导入：

```powershell
mvn -DskipTests package
powershell -ExecutionPolicy Bypass -File scripts\import-books.ps1
```

导入前需准备 `.local/import/catalog.json` 和 `.local/import/texts/`。导入后书籍元数据进入 `bookhub`，章节正文写入 `.local/storage/books/`。

### 4. 启动后端

```powershell
mvn -DskipTests package

$env:DEEPSEEKFLASH_API_KEY = "你的 AI Key"

# 可选：本机访问 AI 网关需要代理时设置
$env:BOOKHUB_AI_PROXY = "http://127.0.0.1:7897"

java -jar target\backend-0.0.1-SNAPSHOT.jar
```

也可以使用 `mvn spring-boot:run` 启动。

说明：

- 未设置 Key 或 Key 失效时，除 AI 外的页面仍可正常使用；AI 对话会自动返回正常的本地建议。
- Key 只能放在环境变量或本机配置中，不要写进代码、README 或提交到 Git。
- 后端测试不依赖本机 PostgreSQL，也不调用真实 AI 网关。

### 5. 启动手机端

```powershell
cd frontend
pnpm install
```

编辑 `frontend/.env`：

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.100:8082
```

真机调试时把 `192.168.1.100` 改成当前电脑的局域网 IP；手机和电脑需要连接同一网络。

启动 Expo：

```powershell
pnpm start
```

### 6. 访问地址

| 服务 | 地址 |
|---|---|
| Expo Web | `http://localhost:8088/` |
| Expo Go（局域网示例） | `exp://192.168.1.100:8088` |
| 后端 API | `http://127.0.0.1:8082` |
| Swagger | `http://127.0.0.1:8082/swagger-ui.html` |
| pgweb | `http://127.0.0.1:8084/` |
| PostgreSQL | `127.0.0.1:5433` |

## AI 配置

当前 AI 客户端兼容 OpenAI 格式，请求地址为：

```text
POST {BOOKHUB_AI_BASE_URL}/chat/completions
Authorization: Bearer {DEEPSEEKFLASH_API_KEY}
```

相关环境变量：

| 变量 | 默认值/说明 |
|---|---|
| `DEEPSEEKFLASH_API_KEY` | AI Key；变量名是历史命名，也可以填写其他兼容厂商的 Key |
| `BOOKHUB_AI_BASE_URL` | 默认 `https://llm.ipinyou.com/v1` |
| `BOOKHUB_AI_MODEL` | 默认 `deepseek-flash` |
| `BOOKHUB_AI_PROXY` | 可选，例如 `http://127.0.0.1:7897` |
| `BOOKHUB_AI_TIMEOUT_SECONDS` | 默认 `60` |

### 换成自己的 DeepSeek Key

```powershell
$env:DEEPSEEKFLASH_API_KEY = "你的 DeepSeek Key"
$env:BOOKHUB_AI_BASE_URL = "https://api.deepseek.com"
$env:BOOKHUB_AI_MODEL = "deepseek-flash"
Remove-Item Env:BOOKHUB_AI_PROXY -ErrorAction SilentlyContinue
```

模型名以 DeepSeek 控制台当前提供的为准。

### 换成自己的豆包 / 火山方舟 Key

```powershell
$env:DEEPSEEKFLASH_API_KEY = "你的火山方舟 Key"
$env:BOOKHUB_AI_BASE_URL = "https://ark.cn-beijing.volces.com/api/v3"
$env:BOOKHUB_AI_MODEL = "你的模型名或接入点 ID"
Remove-Item Env:BOOKHUB_AI_PROXY -ErrorAction SilentlyContinue
```

豆包的模型名或接入点 ID 以火山方舟控制台为准。以上属于配置切换，不需要改业务代码；配置后重启后端即可生效。

AI 接口：

- `POST /api/ai/chat`：普通 JSON 对话
- `POST /api/ai/chat/stream`：SSE 流式对话，事件为 `delta` / `done`
- `GET /api/ai/suggestions`：返回 3 个推荐提问
- `GET /api/ai/conversations`：最近对话列表
- `GET /api/ai/conversations/{id}`：某个对话的完整消息

## 主要接口

| 模块 | 接口 |
|---|---|
| 认证 | `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/users/me` |
| 个人资料 | `PUT /api/users/me`、`POST /api/users/me/avatar` |
| 文件 | `GET /api/files/avatars/{filename}`、`GET /api/files/covers/{filename}` |
| 首页/书籍 | `GET /api/home`、`GET /api/books`、`GET /api/books/{id}`、`GET /api/books/{id}/chapters`、`GET /api/books/{id}/chapters/{chapterId}` |
| 书架/进度 | `GET /api/shelf`、`GET /api/shelf/{bookId}`、`PUT /api/shelf/{bookId}`、`DELETE /api/shelf/{bookId}`、`GET/PUT /api/books/{bookId}/progress` |
| 阅读奖励 | `GET /api/rewards/summary`、`POST /api/rewards/reading`、`POST /api/rewards/checkin`、`POST /api/rewards/tasks/{code}/claim` |
| 重点推荐 | `GET /api/recommendations/books`，基于书架标签/作者/语言推荐相似书 |
| AI 助手 | `POST /api/ai/chat`、`POST /api/ai/chat/stream`、`GET /api/ai/suggestions`、`GET /api/ai/conversations`、`GET /api/ai/conversations/{id}` |
| 运维 | `GET /api/ping`、`GET /api/system/db`、`/actuator/health`、`/actuator/info`、`/swagger-ui.html` |

除认证、ping、健康检查和文档外，接口默认需要登录。

## 目录结构

```text
backend/
├── src/main/java/com/example/backend/
│   ├── ai/             AI 客户端、SSE 流式对话、上下文和兜底
│   ├── book/           书籍、章节、导入和中文处理
│   ├── recommendation/ 书架相似推荐
│   ├── reward/         金币、签到和阅读任务
│   ├── shelf/          书架和阅读进度
│   ├── security/       JWT 与鉴权
│   ├── user/           用户、头像和个人资料
│   └── ...             配置、通用响应、异常处理
├── src/main/resources/db/migration/  Flyway 数据库迁移
├── src/test/java/                    后端测试
├── frontend/src/app/                 页面路由
├── frontend/src/components/          公共组件
├── frontend/src/api/                 接口请求
├── frontend/src/hooks/               状态逻辑
├── scripts/                          数据库、导入等脚本
├── docs/                             开发过程文档
└── .local/                           书籍、封面等本地数据（不提交 Git）
```

## 测试

```powershell
# 后端测试
mvn test

# 前端类型检查
cd frontend
pnpm typecheck
```

当前后端 51 个自动化测试通过。测试使用 H2，不依赖本机 PostgreSQL，AI 调用使用 mock 客户端。

## 已知限制与后续方向

- AI 对话尚未做反馈、内容审核和限流。
- AI 当前使用书架和书库候选作为上下文，尚未接入正式的章节级 RAG、防剧透和章节引用。
- 全文检索目前使用数据库查询，Lucene/BM25 尚未接入。
- Redis 尚未接入。
- 阅读进度保存到章节和页码；不同屏幕尺寸下分页数量可能变化，恢复时会按新分页尽量定位到保存页码。
- 金币和签到是演示积分系统，没有真实支付或提现接口。
- 详细开发过程见 [docs/BOOKHUB_DEVELOPMENT_PLAN.md](docs/BOOKHUB_DEVELOPMENT_PLAN.md)。
