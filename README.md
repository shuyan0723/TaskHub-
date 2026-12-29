# 基于 Spring Boot + Spring Security + JWT + PostgreSQL + React Native + TypeScript 的智能阅读推荐平台设计与实现

**BookHub** — AI 阅读 App

> English title: Design and Implementation of an Intelligent Reading and Recommendation Platform Based on Spring Boot, Spring Security/JWT, PostgreSQL, React Native, and TypeScript

[![CI](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml/badge.svg)](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml)

代码仓库：`https://github.com/shuyan0723/TaskHub-.git`（分支 `main`）

项目访问地址：`https://synfjdbdh.top`（已部署上线，HTTPS）

BookHub 是一个面向公版书阅读的移动端应用，包含书籍浏览、搜索、书架、阅读器、阅读金币、AI 阅读助手、相似书推荐和个人资料管理。

## 最重要的前提：书籍数据不在 Git 仓库里

Git 仓库只包含代码、数据库迁移脚本、测试和数据下载/导入脚本。

以下内容被 `.gitignore` 忽略，**不会随着 `git clone` 下载**：

```text
.local/import/          书籍目录 catalog.json、原始文本
.local/storage/books/   解析后的章节正文
.local/storage/covers/  书籍封面
.local/pgdata/          当前开发机的便携版 PostgreSQL 数据
```

数据库 `bookhub` 中的书籍记录、用户账号、书架、阅读进度、金币和 AI 对话也都不在 Git 仓库里。

因此：

- 如果只拉代码，不准备书籍数据，项目可以启动，但首页基本没有书可看。
- 别人要获得和当前电脑一样的书籍库，必须使用下面两种方式之一：
  1. **项目负责人把 `.local` 书籍数据包发给对方（推荐，数据一致）**
  2. **对方执行 `scripts\prepare-books.ps1` 从 Project Gutenberg 重新下载**

只发送 `README.md` 和 Git 仓库地址，不发送书籍数据包时，对方的 AI 可以按本文档运行 `scripts\prepare-books.ps1` 下载数据，但下载结果可能因为 Gutenberg 目录更新而与当前 1440 本略有差异。要完全一致，请使用数据包。

## 给 AI 助手的部署执行清单

如果这份文档是交给 AI 助手用于在新电脑上部署项目，请按以下顺序执行，不要跳过“书籍数据”步骤：

1. 检查环境：Git、JDK 17、Maven 3.9+、Node.js 22+、pnpm 10+、PostgreSQL 16、Python 3.10+。
2. 克隆仓库并进入项目根目录。
3. 启动 PostgreSQL，创建用户 `taskhub` 和数据库 `bookhub`。
4. 检查项目根目录是否存在 `.local/import/catalog.json`。
   - 如果负责人给了书籍数据包：解压到项目根目录，确认存在 `.local/import/catalog.json`、`.local/import/texts/`、`.local/storage/covers/`。
   - 如果不存在，执行 `scripts\prepare-books.ps1` 下载数据；如果网络不可用，向项目负责人索取数据包。
5. 在**同一个 PowerShell 窗口**设置数据库环境变量，然后打包并导入书籍。
6. 设置 AI Key（没有 Key 也可以启动，只是 AI 会使用本地建议），启动后端。
7. 安装前端依赖，设置 `frontend/.env` 的 `EXPO_PUBLIC_API_BASE_URL`，启动 Expo。
8. 验证 `/api/ping`、书籍数量、注册登录、首页、阅读器和 AI 助手。
9. 不要把 `.local`、`.env`、AI Key、数据库密码提交到 Git。

最小命令顺序（Windows PowerShell，数据库创建部分需根据本机 PostgreSQL 调整）：

```powershell
git clone https://github.com/shuyan0723/TaskHub-.git
cd TaskHub-

# 如果 PostgreSQL 不在默认 5433 端口，设置 DB_URL；以下以 5432 为例
$env:DB_URL = "jdbc:postgresql://127.0.0.1:5432/bookhub"
$env:DB_USERNAME = "taskhub"
$env:DB_PASSWORD = "taskhub"

# 数据准备二选一：
# 1. 解压负责人给的数据包到项目根目录；或
# 2. 联网下载：
powershell -ExecutionPolicy Bypass -File scripts\prepare-books.ps1

mvn -DskipTests package
powershell -ExecutionPolicy Bypass -File scripts\import-books.ps1

# AI Key 可选；没有 Key 时跳过这一行
$env:DEEPSEEKFLASH_API_KEY = "你的 AI Key"

java -jar target\backend-0.0.1-SNAPSHOT.jar
```

后端启动后，另开一个终端：

```powershell
cd frontend
pnpm install
```

编辑 `frontend/.env`：

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.100:8082
```

把 IP 换成当前电脑的局域网 IP，然后运行：

```powershell
pnpm start
```

## 当前状态

- 书籍：1440 本（英文 1000 本，中文 440 本），58,468 个章节
- 封面：1425 本有本地封面，15 本无封面
- 封面视觉：按知识、科幻、悬疑、诗歌、历史等分类生成主题艺术封面，真实封面作为模糊底图
- 中文书内容：标题、简介、作者、正文已统一为简体中文
- 书籍简介：1440 本书的简介均为中文；英文书保留英文原书名和作者名
- 书架、阅读器、章节与页码级阅读进度、阅读奖励、个人资料已接入
- 支持日间/夜间模式，我的页面右上角可一键切换，偏好保存在本地
- 福利商城：使用金币抵扣部分金额，支持模拟下单和兑换订单记录
- AI 助手已接入 OpenAI 兼容大模型，支持 SSE 流式输出和历史对话
- AI 服务不可用或 Key 失效时，自动给出正常的本地建议，不向用户展示故障文案
- 后端自动化测试：55 个通过

## 页面功能

| 页面 | 路由 | 功能 |
|---|---|---|
| 登录 | `/login` | 账号、密码登录，JWT 登录状态持久化 |
| 注册 | `/register` | 填写用户名、账号、密码；用户名支持文字和数字，账号可自行设置；注册后自动登录 |
| 首页 | `/` | 问候语；书名/作者搜索；13 个分类筛选；双列瀑布流；分页加载；下拉刷新；分类主题艺术封面 |
| 书籍详情 | `/book/[id]` | 展示封面、作者、字数、章节数、中文标签、简介；设置想读/在读/已读；移出书架；开始或继续阅读 |
| 阅读器 | `/reader/[id]` | 章节正文自动分页；左右滑动或点击两侧翻页（每次最多一页，章节边界自动切换章节）；底部上一页/下一页按钮；点击中间打开阅读菜单（夜间模式、自动播放下一页、当前章节、章节目录）；恢复上次章节和页码；自动保存进度；自动加入书架；阅读时长累计金币 |
| AI 助手 | `/ai` | 3 个推荐提问；SSE 流式对话；结合书架和书库候选回答；识别出的书目展示可点击卡片，点击直达阅读器；编号列表和加粗正常渲染；左侧滑出最近对话；历史抽屉支持点击遮罩或向左滑动关闭；新对话；思考中仍可打开历史、新建对话、输入/发送问题或停止回答；AI 异常时给出正常本地建议；桌面端使用侧边导航和限宽聊天区 |
| 赚钱 | `/rewards` | 福利中心 / 福利商城 / 我的订单 三个 Tab；福利中心保留金币余额、阅读进度、签到、任务、规则和明细；福利商城支持金币抵扣购买；我的订单查看兑换记录 |
| 赚钱中心 | `/earn` | 最近 7 天签到日历、立即签到、阅读任务领取、赚钱方式和金币规则 |
| 书架 | `/bookshelf` | 全部/在读/想读/已读筛选；阅读进度；继续阅读；移出；底部双列瀑布流相似书推荐和「换一批」 |
| 我的 | `/profile` | 头像、昵称、账号、简介；今日阅读/书架数/金币统计；3×3 常用功能九宫格；右上角日间/夜间模式切换；右下角发帖小图标 |
| 游戏中心 | `/game` | 暗黑写实国风互动剧情 Demo「烬夜西苑」；PixiJS 2.5D 开场动画与人物配音；Web 端 iframe、Android/iOS 端 WebView 加载；静态产物在 `src/main/resources/static/game/`，Web 副本由 `scripts/sync-game.mjs` 同步到 `frontend/public/game/` |
| 切换账号 | `/account` | 我的帖子、修改密码、退出登录 |
| 修改密码 | `/change-password` | 校验当前密码，设置 8-72 位新密码 |
| 发帖子 | `/post-create` | 输入标题和长文，发布后保存到后端 |
| 我的帖子 | `/my-posts` | 查看自己发布的帖子 |
| 历史记录 | `/history` | 最近阅读的书；显示章节、页码和最后阅读时间；点击继续阅读 |
| 帮助中心 | `/help` | 常用功能使用说明和常见问题 |
| 关于 BookHub | `/about` | 应用介绍、书籍数据和技术栈 |
| 编辑资料 | `/profile-edit` | 上传头像（相册选取、1:1 裁剪）；修改昵称和简介；底部「切换账号」入口；保存后返回 |

底部 Tab 顺序：**首页 / AI 助手 / 赚钱 / 书架 / 我的**。

## 技术栈

| 层 | 选型 |
|---|---|
| 后端 | Java 17、Spring Boot 3.5.16、Spring Security、JWT、Spring Data JPA |
| 数据库 | PostgreSQL 16、Flyway |
| AI | OpenAI 兼容接口，默认模型 `deepseek-flash`；支持普通回答、SSE 流式回答和本地兜底 |
| 手机端 | React Native、Expo、TypeScript、Expo Router |
| UI / 文件 | React Native Paper、expo-image、expo-image-picker、expo-secure-store、expo-linear-gradient |
| 测试 | JUnit 5、Mockito、MockMvc、H2；前端 TypeScript 类型检查 |

## 运行环境

以下以 Windows 10/11 + PowerShell 为例，其他系统按相同工具版本准备。

建议安装：

1. Git：`https://git-scm.com/`
2. JDK 17：`https://adoptium.net/`
3. Maven 3.9+：`https://maven.apache.org/download.cgi`
4. Node.js 22+：`https://nodejs.org/`
5. pnpm 10+：`corepack enable` 或 `npm install -g pnpm@10`
6. PostgreSQL 16：`https://www.postgresql.org/download/windows/`
7. Python 3.10+（仅下载书籍数据时需要，使用标准库，不需要额外 pip 包）
8. curl（Windows 10/11 自带；仅下载书籍数据时需要）
9. Expo Go（Android 真机调试时需要；也可以只用浏览器）
10. AI Key（不配置也能运行，但 AI 只会返回本地建议）

版本检查：

```powershell
git --version
java -version
mvn -version
node -v
pnpm -v
psql --version
python --version
```

JDK 17 需要设置 `JAVA_HOME`：

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.x"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

如果电脑上没有 `python` 命令，准备数据前设置：

```powershell
$env:PYTHON = "C:\Python311\python.exe"
```

如果电脑上没有 `curl.exe`，安装 Git for Windows 或更新 Windows 10/11。

## 首次从仓库跑起来

### 第 1 步：克隆代码

```powershell
git clone https://github.com/shuyan0723/TaskHub-.git
cd TaskHub-
```

如果已有仓库：

```powershell
git pull origin main
```

当前开发电脑项目路径可能是：

```text
C:\Users\User\Desktop\backend
```

请以实际目录为准，下面命令都在项目根目录执行。

### 第 2 步：准备 PostgreSQL 数据库

安装 PostgreSQL 16 后，确认服务已启动。标准 PostgreSQL 默认端口是 5432；项目里的 `scripts\db-start.ps1`、`scripts\db-create-bookhub.ps1` 面向当前开发机的便携版 PostgreSQL 和 5433 端口。**新电脑更推荐自己安装 PostgreSQL 16 后按下面 SQL 建库。**

以默认端口 5432 为例：

```powershell
psql -U postgres -h 127.0.0.1 -p 5432 -c "CREATE USER taskhub WITH PASSWORD 'taskhub';"
psql -U postgres -h 127.0.0.1 -p 5432 -c "CREATE DATABASE bookhub OWNER taskhub;"
```

如果用户或数据库已经存在，跳过或忽略 already exists 提示。执行 `psql` 时可能需要输入 `postgres` 用户的密码。

新建环境建议直接设置数据库环境变量。**导入脚本、后端启动必须在同一个 PowerShell 窗口里执行**：

```powershell
$env:DB_URL = "jdbc:postgresql://127.0.0.1:5432/bookhub"
$env:DB_USERNAME = "taskhub"
$env:DB_PASSWORD = "taskhub"
```

如果数据库密码不是 `taskhub`，请同步修改 `DB_PASSWORD`。

如果使用 5433 端口，项目默认连接正好是：

```text
jdbc:postgresql://127.0.0.1:5433/bookhub
```

但为了明确，仍建议显示设置 `DB_URL`，避免导入和后端连到不同数据库。

项目默认值：

```text
Host:      127.0.0.1
Port:      5433
Database:  bookhub
User:      taskhub
Password:  taskhub
```

### 第 3 步：准备书籍数据（非常重要）

有两种方式。

#### 方式 A：向项目负责人获取 `.local` 数据包（推荐，数据一致）

当前开发电脑可以生成一个供其他电脑使用的数据包：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\export-data.ps1
```

脚本会在下面生成压缩包：

```text
.local/export/BookHub-data-年月日-时间.zip
```

数据包包含：

```text
.local/import/catalog.json
.local/import/texts/
.local/storage/covers/
```

不包含：

```text
.local/storage/books/   （新电脑执行导入时会重新生成）
bookhub 数据库和用户数据
```

对方把压缩包解压到项目根目录后，应确认以下路径存在：

```text
.local/import/catalog.json
.local/import/texts/
.local/storage/covers/
```

然后跳过下载，直接进入第 4 步导入。

说明：

- 数据包只包含书籍数据，不包含数据库。对方仍需要创建 `bookhub` 数据库并执行导入。
- 数据包不包含账号、书架、阅读进度、金币和 AI 对话。
- 如果要连同账号和阅读数据一起迁移，需要另外用 `pg_dump` 备份 PostgreSQL 数据库。
- 当前数据包压缩后约 290MB；解压后的原始数据约 700MB；导入后 `.local/storage/books/` 还会额外生成约 560MB 的章节正文，请预留 2GB 以上磁盘空间。

如果项目负责人没有提供数据包，而对方想自行恢复完全相同的书籍数量，可以让负责人运行上面的 `export-data.ps1`。

#### 方式 B：从 Project Gutenberg 下载

需要 Python 3.10+、`curl.exe` 和网络。执行：

```powershell
powershell -ExecutionPolicy Bypass -File scripts\prepare-books.ps1
```

脚本会下载：

- Gutenberg 目录 `pg_catalog.csv`
- 1000 本英文书
- 中文书
- 封面
- 清理损坏重复书 54567
- 把中文作者名映射为简体中文
- 把中文简介映射写入目录，保证导入后的书籍简介为中文

数据量约 1GB 以上，下载可能需要较长时间。下载完成后，`.local/import/catalog.json` 应有 1440 本左右的书籍；因为 Gutenberg 目录会更新，下载数量可能与当前电脑略有差异。

#### 导入脚本会做什么

先确认第 2 步的数据库环境变量仍在当前 PowerShell 窗口里，然后执行：

```powershell
mvn -DskipTests package
powershell -ExecutionPolicy Bypass -File scripts\import-books.ps1
```

导入脚本会：

- 读取 `.local/import/catalog.json` 和 `.local/import/texts/`
- 把书籍、作者、标签、章节记录写入 PostgreSQL 的 `bookhub` 数据库
- 把章节正文写入 `.local/storage/books/`
- 如果 `.local/storage/covers/` 有对应封面文件，会把封面地址写入数据库

导入成功后，数据库应约有：

```text
1440 本书
440 本中文书
58,000+ 个章节
```

如果首页没有书，优先检查：

- 是否执行过 `scripts\import-books.ps1`
- `.local/import/catalog.json` 是否存在
- `DB_URL`、`DB_USERNAME`、`DB_PASSWORD` 是否正确
- PostgreSQL 是否启动
- `scripts\import-books.ps1` 是否报错

### 第 4 步：启动后端

确认数据库环境变量和本步骤在同一个 PowerShell 窗口：

```powershell
mvn -DskipTests package

$env:DEEPSEEKFLASH_API_KEY = "你的 AI Key"

# 可选：本机访问 AI 网关需要代理时设置
$env:BOOKHUB_AI_PROXY = "http://127.0.0.1:7897"

java -jar target\backend-0.0.1-SNAPSHOT.jar
```

也可以使用：

```powershell
mvn spring-boot:run
```

后端默认监听 8082。第一次启动时 Flyway 会自动创建/更新数据库表。未配置 AI Key 时，AI 会返回正常的本地建议，其他功能不受影响。

判断后端是否启动成功：

```powershell
Invoke-WebRequest http://127.0.0.1:8082/api/ping
```

或浏览器打开：

```text
http://127.0.0.1:8082/api/ping
```

Swagger 文档：

```text
http://127.0.0.1:8082/swagger-ui.html
```

### 第 5 步：启动手机端

新开一个 PowerShell 窗口：

```powershell
cd frontend
pnpm install
```

编辑 `frontend/.env`：

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.1.100:8082
```

把 `192.168.1.100` 换成当前电脑的局域网 IP；手机和电脑需要连接同一个网络。当前开发机曾使用过 `10.1.6.16`，请以实际 `ipconfig` 结果为准。

如果只在浏览器访问，也可以使用：

```env
EXPO_PUBLIC_API_BASE_URL=http://localhost:8082
```

启动 Expo：

```powershell
pnpm start
```

真机调试：

- 手机安装 Expo Go
- 手机和电脑连接同一个 Wi-Fi
- 扫描终端二维码，或输入 `exp://电脑局域网IP:8088`

Web 调试：

- 浏览器访问 `http://localhost:8088/`
- 如果没有自动打开 Web，在 Expo 终端按 `w`

如果 Expo Web 是通过局域网 IP 访问，并且页面请求后端时遇到浏览器 CORS 问题，可以在启动后端的 PowerShell 窗口设置：

```powershell
$env:CORS_ALLOWED_ORIGINS = "http://localhost:*,http://127.0.0.1:*,http://192.168.1.100:*"
```

把 IP 换成本机局域网 IP，然后重启后端。原生 App 不受 CORS 限制。

### 第 6 步：验证功能

1. 打开首页，应能看到书籍列表（数据正确时约 1440 本）
2. 注册一个新账号并登录
3. 搜索、分类筛选、打开书籍详情
4. 加入书架、开始阅读、切换章节、左右滑动翻页
5. 翻到某页后退出，再重新进入，应能恢复上次章节和页码
6. 进入赚钱页，签到，查看签到日历
7. 进入 AI 助手，点击推荐提问
8. 点击左上角机器人图标，查看最近对话
9. 进入我的，编辑头像、昵称和简介

## 访问地址

| 服务 | 地址 |
|---|---|
| 线上访问（HTTPS） | `https://synfjdbdh.top` |
| 线上 API | `https://synfjdbdh.top/api` |
| Expo Web | `http://localhost:8088/` |
| Expo Go（局域网示例） | `exp://192.168.1.100:8088` |
| 后端 API | `http://127.0.0.1:8082` |
| Swagger | `http://127.0.0.1:8082/swagger-ui.html` |
| pgweb | `http://127.0.0.1:8084/` |
| PostgreSQL | `127.0.0.1:5433`（或自行安装的 5432） |

## Windows 桌面安装包

BookHub 已提供 Electron 桌面版和 NSIS 安装包，安装包由 `desktop/` 工程构建：

```text
desktop/release/BookHub-1.0.0-x64.exe
```

当前构建产物另存了一份到桌面：`C:\Users\User\Desktop\BookHub-1.0.0-win-x64-setup.exe`（152.7 MB）。`desktop/release/` 和 `frontend/dist-electron/` 都在 `.gitignore` 里，不随 Git 仓库分发。

安装包使用说明：

1. 双击 `BookHub-1.0.0-win-x64-setup.exe`，可自选安装目录并创建桌面快捷方式。
2. 当前安装包**未做代码签名**。Windows SmartScreen 仍可能提示“未知发布者”，需要点击“更多信息 → 仍要运行”才能安装；要消除提示需要购买并配置 Authenticode（OV/EV）代码签名证书。
3. 安装包只包含 Electron 前端，**不包含后端和 PostgreSQL**，仍依赖本机 `127.0.0.1:8082` 服务。

如果通过飞书发送，单个文件上限小于 100MB，当前 152.7MB 的安装包会拆成 7 个分卷：`BookHub-setup.part1` 到 `BookHub-setup.part7`。下载到同一目录后合并：

```bat
copy /b BookHub-setup.part1 + BookHub-setup.part2 + BookHub-setup.part3 + BookHub-setup.part4 + BookHub-setup.part5 + BookHub-setup.part6 + BookHub-setup.part7 BookHub-setup.exe
```

合并后安装包的 SHA256：

```text
533F1AECE2D70D4CF479190C97949042B09766516C06EABF94CF969FE663312D
```

重新构建可查看 [`desktop/README.md`](desktop/README.md)。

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

豆包的模型名或接入点 ID 以火山方舟控制台为准。以上属于配置切换，不需要改业务代码；配置后重启后端即可生效。Key 不要写进代码、README，也不要提交到 Git。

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
| 个人资料 | `PUT /api/users/me`、`POST /api/users/me/avatar`、`PUT /api/users/me/password` |
| 文件 | `GET /api/files/avatars/{filename}`、`GET /api/files/covers/{filename}` |
| 首页/书籍 | `GET /api/home`、`GET /api/books`、`GET /api/books/{id}`、`GET /api/books/{id}/chapters`、`GET /api/books/{id}/chapters/{chapterId}` |
| 书架/进度 | `GET /api/shelf`、`GET /api/shelf/{bookId}`、`PUT /api/shelf/{bookId}`、`DELETE /api/shelf/{bookId}`、`GET/PUT /api/books/{bookId}/progress`、`GET /api/reading-history` |
| 阅读奖励 | `GET /api/rewards/summary`、`POST /api/rewards/reading`、`POST /api/rewards/checkin`、`POST /api/rewards/tasks/{code}/claim` |
| 福利商城 | `GET /api/mall/products`、`GET /api/mall/orders`、`POST /api/mall/orders` |
| 发帖 | `POST /api/posts`、`GET /api/posts/my` |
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
├── scripts/                          数据库、导入、数据下载、数据打包脚本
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

当前后端 55 个自动化测试通过。测试使用 H2，不依赖本机 PostgreSQL，AI 调用使用 mock 客户端。

## 注意事项和常见问题

1. **仓库不包含书籍正文和封面**
   `.local` 目录被 Git 忽略。新克隆后如果没有准备数据，首页会是空的。处理方式：
   - 向项目负责人要 `.local` 数据包；或
   - 运行 `scripts\prepare-books.ps1` 下载；或
   - 运行 `scripts\export-data.ps1` 生成数据包。

2. **数据库端口不一致**
   后端默认连接 5433 端口。如果 PostgreSQL 装在 5432 端口，必须设置：

   ```powershell
   $env:DB_URL = "jdbc:postgresql://127.0.0.1:5432/bookhub"
   ```

   并且导入脚本和后端必须使用同一个 `DB_URL`。环境变量只在当前 PowerShell 窗口有效，换窗口要重新设置。

3. **数据库账号或数据库不存在**
   需要先执行前面的 `CREATE USER` 和 `CREATE DATABASE` SQL。如果密码不同，修改 `DB_PASSWORD`。

4. **`scripts\db-start.ps1` 提示找不到数据目录**
   该脚本针对当前开发机便携版 PostgreSQL 的 `.local/pgdata`。新环境直接使用自己安装的 PostgreSQL 即可，不需要运行该脚本。如使用项目的便携版脚本，设置 `PG_BIN` 指向 PostgreSQL 的 `bin` 目录。

5. **首页没有书**
   检查 `.local/import/catalog.json` 是否存在、`import-books.ps1` 是否成功，以及数据库连接环境变量是否正确。导入完成后可以在 `bookhub` 数据库执行：

   ```sql
   SELECT count(*) FROM books;
   ```

6. **AI 没有真实回答**
   检查 `DEEPSEEKFLASH_API_KEY` 是否正确、是否设置了必要的 `BOOKHUB_AI_PROXY`、AI 网关是否可访问。如果没有 Key 或网关暂时不可用，AI 会返回正常的本地建议，不会影响其他功能。

7. **手机端请求失败**
   检查 `frontend/.env` 里的 `EXPO_PUBLIC_API_BASE_URL` 是否是电脑局域网 IP，而不是 `localhost`；手机和电脑必须连接同一个网络。修改 `.env` 后需要重启 Expo。

8. **端口占用**
   默认端口：

   ```text
   PostgreSQL：5433（或自行安装的 5432）
   后端：8082
   Expo：8088
   pgweb：8084
   ```

   如果端口冲突，可以修改 `SERVER_PORT` 或 Expo 启动端口。

9. **执行 PowerShell 脚本被拦截**

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\脚本名.ps1
   ```

10. **不要把以下内容提交 Git**
    - `.local` 目录
    - AI Key
    - 数据库密码
    - `.env`、`.env.local`

11. **如果还要保留账号、书架、金币和 AI 对话**
    这些数据存在 PostgreSQL 中，换电脑前备份：

    ```powershell
    pg_dump -h 127.0.0.1 -p 5432 -U taskhub -d bookhub -F c -f bookhub.dump
    ```

    到新电脑空数据库后恢复：

    ```powershell
    pg_restore -h 127.0.0.1 -p 5432 -U taskhub -d bookhub bookhub.dump
    ```

    如果只需要迁移书籍、不需要保留用户数据，重新导入书籍即可。

## 已知限制与后续方向

- AI 对话尚未做反馈、内容审核和限流。
- AI 当前使用书架和书库候选作为上下文，尚未接入正式的章节级 RAG、防剧透和章节引用。
- 全文检索目前使用数据库查询，Lucene/BM25 尚未接入。
- Redis 尚未接入。
- 阅读进度保存到章节和页码；不同屏幕尺寸下分页数量可能变化，恢复时会按新分页尽量定位到保存页码。
- 金币和签到是演示积分系统；福利商城下单为演示支付，不接真实支付或提现接口。
- 帖子目前支持发布、保存和查看“我的帖子”，尚未实现公开社区列表、点赞和评论。
- 详细开发过程见 [docs/BOOKHUB_DEVELOPMENT_PLAN.md](docs/BOOKHUB_DEVELOPMENT_PLAN.md)。
