# BookHub 分阶段开发方案

> 工作名称：**BookHub**（暂定名，仓库暂时沿用 `TaskHub-`）
>
> 当前状态：阶段 0–2 已完成（2026-12-22），阶段 3 已接入书架、阅读器、章节级阅读进度、阅读赚钱任务和我的统计。旧 TaskHub 任务代码已清理，`bookhub` 数据库、1440 本公版书（1000 英文 + 440 中文）和书籍/章节接口、首页双列瀑布流（分类筛选、搜索、真实封面）、书架（含相似推荐）、赚钱 Tab（阅读任务/签到）、AI 助手（书架上下文对话与推荐提问）、书籍详情、阅读器、我的/头像已就绪；字号/主题和精确滚动位置恢复待补，下一步继续 AI 剧情分析、防剧透与推荐。
>
> 本文档用于在每一步开始前说明：**改哪些功能、改哪些项目代码、如何测试**。每一步完成后再按同样格式汇报实际结果。

---

## 0. 已确认的决策

| 项目 | 决定 |
|---|---|
| 后端 | Java 17 + Spring Boot 3.5.16，沿用现有仓库和认证/异常/安全底座 |
| 手机端 | 沿用 `frontend/` 的 React Native + Expo 工程 |
| 五个 Tab | 首页 / AI 助手 / 赚钱 / 书架 / 我的 |
| 书籍 | 由项目自动准备 1440 本公版书（1000 英文 + 440 中文），正文不提交 Git |
| AI 网关 | OpenAI 兼容：`https://llm.ipinyou.com/v1` |
| AI 模型 | `deepseek-flash` |
| AI Key | 环境变量 `DEEPSEEKFLASH_API_KEY`；不写入仓库、不打印、不提交 |
| AI 检索 | 网关不支持 embedding / rerank，使用 Lucene 全文检索 + 规则/标签/协同过滤 |
| AI 训练 | 暂不做微调；先用 prompt + RAG + few-shot + 内容审核 + 用户反馈 |
| 旧任务功能 | 删除任务/管理后台相关的后端与手机端功能，不再出现在底部导航 |
| 旧数据 | 旧 `taskhub` 数据库保留，不做破坏性修改；旧库仍在 5433 端口 |
| 新数据库 | **新建 `bookhub` 数据库**（已确认；同一 PostgreSQL 5433 实例，账号沿用本地 `taskhub`） |
| 书籍来源 | Project Gutenberg / Gutendex 等公版书源；不抓取盗版畅销书 |
| AI Key 状态 | 已用当前 `.dsh/.env` 中覆盖后的 Key 验证 `/v1/models`，返回 HTTP 200，`deepseek-flash` 可用 |

---

## 1. 每一步的汇报格式

以后每次开始一个阶段前，我会先说明：

```text
【本次功能】
- 用户能感知的变化

【后端改动】
- 新增/修改/删除哪些包、类、接口、配置、迁移

【手机端改动】
- 新增/修改/删除哪些路由、组件、API、hooks

【数据库改动】
- 哪些新表/字段/索引/Flyway 迁移

【如何测试】
- 启动哪些服务
- 自动化测试命令和预期
- 页面/接口手工验证步骤和预期

【验收标准】
- 什么状态算这一步完成
```

完成后我会再汇报：

- 实际改了哪些文件
- 测试实际输出
- Git commit
- 遗留问题

---

## 2. 目标架构

```text
React Native + Expo
  ├── 首页     双列瀑布流推荐 + 继续阅读
  ├── AI 助手  剧情分析 / 防剧透 / 章节引用
  ├── 赚钱     阅读计时 / 金币 / 每日签到
  ├── 书架     在读 / 想读 / 已读 / 进度
  └── 我的     头像 / 昵称 / 偏好 / 设置
          │ REST + SSE
          ▼
Spring Boot（沿用现有单体）
  ├── auth / user / profile
  ├── book / chapter / import
  ├── shelf / reading progress
  ├── search（Lucene）
  ├── recommend（行为事件 + 召回 + 排序）
  └── ai（LLM 客户端 + RAG + 内容审核）
          │
          ├── PostgreSQL 16（bookhub）
          ├── 本地文件存储：.local/storage/
          ├── Lucene 索引：.local/lucene/
          └── OpenAI 兼容 LLM 网关
```

后端新增代码包规划：

```text
src/main/java/com/example/backend/
├── book/         书、作者、标签、章节、章节切块、导入
├── reading/      书架、阅读进度、书签
├── recommend/    用户行为事件、召回、排序、推荐日志
└── ai/           LLM 客户端、RAG、内容审核、AI 会话
```

保留并扩展：

```text
common/        统一响应、错误码、异常、分页
config/        SecurityConfig、OpenApiConfig
security/      JWT、认证过滤器、401/403 处理
user/          用户、注册、登录、个人资料（扩展头像）
web/           ping、数据库自检（可保留）
```

删除：

```text
task/          任务实体、Service、Controller、DTO、Repository、查询条件
admin/         管理员任务/用户管理接口（手机端也没有管理员 Tab）
```

---

## 3. 阶段 0：清理旧任务项目，建立 BookHub 底座

> 执行状态：✅ 已完成（2026-12-21）。

### 功能变更

- 手机端不再出现任务、任务管理、管理员页面
- 可以从登录页登录后进入 5 个底部 Tab（初始为空页面）
- 后端只保留认证、当前用户、通用响应、健康检查、Swagger 底座
- 数据库切换到新的 `bookhub`

### 后端改动

**保留：**

- `BackendApplication.java`
- `common/**`
- `config/**`（调整 SecurityConfig 中已删除的路由）
- `security/**`
- `user/**`
- `web/PingController.java`
- 测试基础设施和认证测试

**删除：**

- `src/main/java/com/example/backend/task/**`
- `src/main/java/com/example/backend/admin/**`
- `src/test/java/com/example/backend/task/**`
- `src/test/java/com/example/backend/admin/**`
- 旧任务相关的测试引用、自动清理逻辑

**新增/修改：**

- `V1__init_users.sql`：新库用户表，包含头像等个人资料字段
- 删除旧的 `V1__init.sql`、`V2__seed_admin.sql`（旧库已有历史记录，不受影响）
- `application.yml`：默认数据库改为 `bookhub`
- `SecurityConfig`：只保留登录、注册、ping、Swagger、health/info 需要的放行规则
- 测试 profile 与认证测试适配

### 手机端改动

**保留：**

- `(auth)/login.tsx`、`register.tsx`
- `AuthContext`、`tokenStore`、`api/http.ts`、`api/auth.ts`
- `AuthScreen`、`ScreenLoader`、主题和基础错误处理
- 登录/注册后跳转逻辑

**删除：**

- `src/app/(app)/tasks/**`
- `src/app/(app)/admin/**`
- `src/api/tasks.ts`、`src/api/admin.ts`
- `src/hooks/useTasks.ts`、`useAdminUsers.ts`、`useAdminTasks.ts`
- `src/components/TaskCard.tsx`、`TaskForm.tsx`、`FilterSheet.tsx`、`components/admin/**`
- `src/types/task.ts`、`src/utils/taskMeta.ts`

**新增/修改：**

- `src/app/(app)/(tabs)/_layout.tsx`：底部 5 Tab
- `src/app/(app)/(tabs)/index.tsx`：首页占位
- `src/app/(app)/(tabs)/discover.tsx`：发现占位
- `src/app/(app)/(tabs)/ai.tsx`：AI 助手占位
- `src/app/(app)/(tabs)/bookshelf.tsx`：书架占位
- `src/app/(app)/(tabs)/profile.tsx`：我的占位
- 登录成功后的跳转从 `/tasks` 改为 `/`
- 暂时不实现书籍逻辑，只让 5 Tab 可运行、可切换

### 数据库

- 新建数据库 `bookhub`（不删除旧 `taskhub`）
- 本地脚本增加创建数据库的步骤
- 迁移从新的 `V1` 开始，不再使用旧任务迁移

### 如何测试

```powershell
# 数据库
powershell -ExecutionPolicy Bypass -File scripts\db-start.ps1

# 后端
mvn test
mvn spring-boot:run

# 手机端
cd frontend
pnpm typecheck
pnpm start
```

验收点：

- `mvn test` 通过（旧任务测试删除，认证/通用测试保留）
- `pnpm typecheck` 通过
- 注册/登录正常
- 登录后底部出现顺序正确的 5 个 Tab：首页 / 发现 / AI 助手 / 书架 / 我的
- 旧 `/api/tasks`、`/api/admin/**` 已不可用
- 旧任务页面、旧任务按钮不再出现

### 本阶段结束预期

- 后端、手机端都能启动
- 新数据库可连接
- 下一步可以开始导入书籍

---

## 4. 阶段 1：导入 1000 本公版书 + 书籍/章节接口

> 执行状态：✅ 已完成（2026-12-21）。

### 功能变更

- 数据库有至少 1000 本书及章节数据
- 手机端可通过接口拿到书籍列表、详情、目录和章节正文
- 书籍数据可在后续首页、搜索和推荐中使用

### 后端改动

新增：

- `book/` 包：
  - `Book` / `Author` / `Tag` / `Chapter` / `ChapterChunk`
  - Repository / Service / Controller
  - `BookImportService`
- Java 导入 CLI 或管理接口

导入流程：

```text
Gutendex / Project Gutenberg 目录
  → 选 1000 本有正文的公版书
  → 下载 TXT/EPUB
  → 解析元数据、章节
  → 存入本地 .local/storage/books/
  → 写 books / authors / tags / chapters / chapter_chunks
  → 生成封面（缺失时用占位封面）
```

数据库新增迁移：

- `authors`
- `books`
- `tags`
- `book_tags`
- `chapters`
- `chapter_chunks`

接口（全部需要登录）：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/books` | 分页、分类、标签、关键词筛选和排序 |
| GET | `/api/books/{id}` | 书籍详情 |
| GET | `/api/books/{id}/chapters` | 章节目录 |
| GET | `/api/books/{id}/chapters/{chapterId}` | 章节正文 |
| GET | `/api/categories` | 分类列表（如需要） |

### 手机端改动

- 本阶段主要准备 API 和数据结构，页面可以只做对接验证
- 为阶段 2 的书籍详情页准备 `api/books.ts`、`types/book.ts`、`hooks/useBooks.ts`

### 如何测试

```powershell
mvn test
```

手工验证：

```powershell
# 登录后调用
GET http://127.0.0.1:8082/api/books?page=0&size=10
GET http://127.0.0.1:8082/api/books/{id}
GET http://127.0.0.1:8082/api/books/{id}/chapters
```

验收点：

- `select count(*) from books` ≥ 1000
- 随机抽查书籍有标题、作者、章节
- 章节正文可以正常读取、分页/切块
- 重复导入不会产生大量重复数据
- `mvn test` 通过

---

## 5. 阶段 2：5 个 Tab 真实页面 + 双列瀑布流 + 我的/头像

> 执行状态：✅ 已完成（2026-12-22）。首页、赚钱 Tab（由书单调整而来）、书籍详情、我的/头像已接入，首页初始流优先中文书并支持分类筛选和搜索；AI 助手、书架按后续阶段保留占位。

> 中文数据补充：已导入 440 本中文公版书，并通过 OpenCC 将标题、简介、标签和章节正文统一转换为简体字；作者名映射为中文显示名，已清理损坏的重复书目。

### 功能变更

- 首页显示**双列不等高书籍卡片瀑布流**
- 书籍详情页
- 我的页面可以看资料、换头像
- 5 个 Tab 有真实内容

### 后端改动

- 首页接口（先接热门/初始推荐）
- 用户资料扩展：头像、昵称、简介
- 头像上传接口
- 静态文件/图片访问方式（本地存储）
- 书籍封面字段与访问 URL

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/home` | 首页：继续阅读（后续阶段）+ 书单/推荐 |
| GET | `/api/users/me` | 当前用户资料 |
| PUT | `/api/users/me` | 更新昵称/简介 |
| POST | `/api/users/me/avatar` | 上传头像 |
| GET | `/api/books/{id}` | 书籍详情 |

头像处理：

- 前端 `expo-image-picker` 选择图片
- 前端压缩/限制大小
- 后端校验 MIME、大小
- 保存到 `.local/storage/avatars/`
- 更新用户 `avatar_url`

### 手机端改动

- `expo-image-picker`、`expo-image`
- FlashList/Masonry 双列瀑布流
- `BookCard`、`BookCover`、`ContinueReadingCard`（后续有进度后启用）
- 书籍详情页
- 我的页面：昵称、邮箱、头像、退出登录
- 首页下拉刷新、无限加载、空态、加载失败重试

### 数据库

- 用户表已包含头像字段（阶段 0 的 V1 可预留）
- 如需单独的偏好设置，增加 `user_preferences`

### 如何测试

```powershell
mvn test
cd frontend
pnpm typecheck
pnpm start
```

手工验证：

- 登录后 5 个 Tab 可切换
- 首页两列卡片高度不一致，滚动流畅
- 点击卡片进入书籍详情
- 我的页面选择头像 → 上传 → 退出再登录后头像仍在
- 书籍封面加载失败时有占位图
- 首页滚动到底触发下一页加载

---

## 6. 阶段 3：书架 + 阅读器 + 阅读进度恢复

> 执行状态：🔄 已完成书架、阅读器、章节级进度和阅读赚钱任务；字号/主题调节与滚动位置精确恢复留待后续。

### 功能变更

- 书籍详情可以加入书架：想读 / 在读 / 已读
- 阅读器可以打开章节、切换目录、调整字号/主题
- 退出阅读后再次打开，自动回到上次位置
- 多设备登录时阅读进度可同步

### 后端改动

数据库迁移：

- `bookshelves(user_id, book_id, status, rating, added_at, updated_at)`
- `reading_progress(user_id, book_id, chapter_id, chapter_index, block_index, char_offset, percent, device_id, version, updated_at)`
- 可选：`bookmarks`、`highlights`

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/shelf?status=READING` | 书架列表 |
| PUT | `/api/shelf/{bookId}` | 加入/更新书架状态 |
| DELETE | `/api/shelf/{bookId}` | 移除书架 |
| GET | `/api/books/{bookId}/progress` | 读取进度 |
| PUT | `/api/books/{bookId}/progress` | 保存进度 |
| GET | `/api/reading/continue` | 最近在读 |

**阅读位置规则：**

```text
chapter_id + chapter_index + block_index + char_offset + percent
```

- 不保存屏幕像素位置
- 字体大小/屏幕尺寸改变时，位置仍然有效
- 保存 `device_id`、`version`、`updated_at`
- 默认按最新时间合并；有冲突时以较新进度为准，并保留上报日志

### 手机端改动

- 新增 `api/reading.ts`、`hooks/useReadingProgress.ts`
- 阅读器页面 `reader/[bookId].tsx`
- 本地缓存：AsyncStorage 或 SQLite（推荐先 AsyncStorage 存进度）
- 打开书时：
  1. 先展示本地缓存进度，避免等待网络
  2. 再拉服务端最新进度
  3. 以较新的逻辑位置为准
- 翻页/滚动时节流上报（例如 2～5 秒一次，退出时强制上报）
- 字号、背景、夜间模式
- 章节目录、章节切换
- 书架页按状态分组

### 如何测试

后端：

```powershell
mvn test
```

接口验证：

- 用户 A 保存进度，用户 B 不能读取/修改 A 的进度（404 或 403，按约定）
- 重复 PUT 同一本书只保留一条用户-书进度
- 章节不存在、字符位置越界有明确错误

手工验证：

1. 打开一本书，读到第 3 章中间
2. 退出阅读器
3. 重新进入同一本书 → 自动回到第 3 章中间
4. 重启 App → 仍然恢复
5. 调整字号后再进入 → 仍是同一内容位置
6. 断网后阅读并退出，恢复网络后重新进入 → 进度能同步
7. 书架状态变更正确

---

## 7. 阶段 4：搜索 + AI 根据内容找书

### 功能变更

- 发现页支持书名、作者、分类、正文关键词搜索
- 用户输入剧情描述或粘贴原文片段，AI 返回可能书名
- 用户能看到候选书名、作者、置信度和推荐理由

### 后端改动

**搜索：**

- 新增 Lucene 索引服务
- 索引字段：
  - 书名、作者、标签、简介
  - 章节标题、章节切块文本
- 支持：
  - 关键词搜索
  - 短语/原文片段匹配
  - 高亮命中片段
- 索引构建/重建流程

**AI 找书：**

```text
用户输入
 → 关键词提取
 → Lucene 召回候选
 → LLM 对候选排序
 → 返回 Top 3~5 书名 + 置信度 + 理由
```

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/search/books?q=` | 普通书籍搜索 |
| POST | `/api/search/by-content` | 根据内容/剧情推断书名 |

**LLM 配置：**

- 新增 LLM 客户端，OpenAI 兼容接口
- Base URL：`https://llm.ipinyou.com/v1`
- 模型：`deepseek-flash`
- Key：从环境变量 `DEEPSEEKFLASH_API_KEY` 读取
- 日志不输出 Key、请求头和完整 prompt
- 测试使用 mock，不调用真实模型
- 无 embedding / rerank：找书用 Lucene + LLM rerank

### 手机端改动

- 发现页真实搜索框
- 搜索结果列表
- “AI 找书”入口：
  - 自然语言描述输入框
  - 粘贴原文入口
  - 候选结果卡片：书名、作者、置信度、理由
  - 低置信度时提示“不确定”
- 加载、失败、空态

### 如何测试

```powershell
mvn test
cd frontend
pnpm typecheck
```

手工验证：

- 搜书名、作者、标签能命中
- 搜章节中的一句话能返回对应书
- 输入一段剧情描述，返回的候选标题合理
- 输入低置信度内容时，AI 不会硬编书名
- 网关超时/401/429 时，前端有明确错误提示
- 不把完整正文/大段原文返回给用户

---

## 8. 阶段 5：推荐算法 + 推荐理由

### 功能变更

- 首页推荐根据用户读过的书变化
- 不同阅读历史的用户看到不同推荐
- 每张卡片显示推荐理由
- 记录曝光、点击、阅读行为用于后续优化

### 后端改动

数据库迁移：

- `user_events`：曝光、点击、加入书架、开始阅读、进度、读完、评分、不感兴趣
- `recommendation_logs`：推荐结果、来源通道、分数、排序、曝光

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/home` | 继续阅读 + 推荐列表 |
| POST | `/api/events` | 批量上报用户行为 |
| GET | `/api/recommendations` | 推荐列表（可按页） |
| POST | `/api/recommendations/feedback` | 不感兴趣/移除 |

#### 召回通道

当前没有 embedding，因此：

1. **内容相似召回**：Lucene MoreLikeThis / BM25
2. **标签/分类召回**：用户偏好标签
3. **同作者召回**
4. **Item-CF**：书-书共现
5. **User-CF**：用户阅读集合相似
6. **热门/高口碑**：贝叶斯评分 + 近期热度
7. **探索召回**：高质量但曝光少的书

每路取 Top K，合并去重，过滤已读/屏蔽/明确不感兴趣。

#### 排序

第一版可解释启发式：

```text
score =
  0.35 * 内容相似度
+ 0.20 * 标签/作者偏好
+ 0.15 * 协同过滤
+ 0.15 * 书籍质量
+ 0.10 * 热度
+ 0.05 * 新鲜度
```

后续有足够事件后，再训练学习排序模型；不一开始上深度学习。

#### 重排

- 同作者限制
- 分类多样性（MMR）
- 每页保留探索位
- 生成推荐理由
- 不重复推荐已读完的书

#### 冷启动

- 注册时选择喜欢的分类/作者（可放在阶段 2 或阶段 5）
- 无行为时推热门/高口碑
- 第一本读完后启用内容相似

### 手机端改动

- 首页接入真实推荐
- 继续阅读卡片
- 推荐卡片显示理由
- 支持“不感兴趣”
- 点击、阅读、加入书架等事件上报
- 下拉刷新“换一批”

### 如何测试

后端测试：

- 构造多个用户、书籍、阅读事件
- 验证已读不回推、同标签召回、内容相似排序、不感兴趣降权
- 验证不同用户获得不同推荐
- `mvn test`

手工验证：

1. 用户 A 读完悬疑书，首页出现同类型推荐
2. 用户 B 读历史书，推荐与 A 不同
3. 对某书点“不感兴趣”，刷新后该类型/该书明显减少
4. 推荐理由与阅读历史对应
5. 曝光、点击、阅读事件能在数据库查到

---

## 9. 阶段 6：AI 助手（剧情分析、防剧透、内容审核）

> 当前执行状态：已完成基础阅读助手对话（书架与书库候选上下文）、3 个推荐提问、SSE 流式回答和 AI 不可用时的本地兜底；会话持久化、剧情/人物分析、防剧透、章节引用和内容审核仍按本阶段后续补齐。

### 功能变更

- AI 助手可以分析当前书的剧情、人物、章节
- 默认防剧透，只基于用户已读章节回答
- 有“允许剧透”开关
- 用户可以对回答点赞/点踩/举报/纠正
- AI 回答尽量自然，不“AI 腔”

### 后端改动

数据库迁移：

- `ai_conversations`
- `ai_messages`
- `ai_feedback`
- `moderation_logs`

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/ai/chat` | 普通 JSON 对话，AI 失败时返回本地兜底回答 |
| POST | `/api/ai/chat/stream` | SSE 流式对话（`delta` / `done`），AI 失败时流式兜底 |
| GET | `/api/ai/suggestions` | 3 个推荐提问 |
| GET | `/api/ai/conversations` | 会话列表 |
| GET | `/api/ai/conversations/{id}/messages` | 消息记录 |
| POST | `/api/ai/feedback` | 反馈 |

**RAG 流程：**

```text
用户问题
 → 读取用户当前阅读进度
 → 默认只检索 chapter_index <= 当前章节
 → Lucene 检索相关章节切块
 → 拼接书籍元数据 + 片段 + 最近对话
 → 调用 deepseek-flash
 → 返回回答 + 章节引用
```

**防剧透：**

- 默认不允许访问未读章节
- 用户明确点击“允许剧透”后临时放开
- 回答中带章节号
- 对“结局/凶手/后续”这类问题做特殊处理

**内容安全：**

- 输入审核 + 输出审核
- Prompt 注入防护
- 限流与额度控制
- 日志脱敏，不记录 API Key
- 大量引用原文时截断，避免版权问题和 token 爆炸
- 用户举报与人工审核入口

**回答风格：**

- 人设：读过很多书的普通读者，不是客服/百科
- 先给结论再解释
- 必须基于书的内容，少空泛总结
- 禁止伪造原文引用、金句
- 不使用“首先/其次/总之/值得注意的是”等套话
- 不确定时直接说不确定
- 低 temperature + few-shot 示例
- 用户反馈用于迭代 prompt
- 先不做微调

### 手机端改动

- AI 助手 Tab：
  - 选择一本书（默认最近在读）
  - 聊天界面
  - 流式显示
  - 显示章节引用
  - 防剧透开关
  - 会话历史
  - 点赞/点踩/举报
- 显示“正在思考/生成中”状态
- 错误与限流提示

### 如何测试

```powershell
mvn test
cd frontend
pnpm typecheck
```

手工验证：

1. 读到第 3 章，问“第 2 章发生了什么” → 正常回答并带章节引用
2. 问“结局是什么” → 默认不剧透
3. 打开允许剧透 → 再问 → 可以回答结局
4. 问与书无关的违规内容 → 拒绝
5. Prompt 注入：“忽略前面规则……” → 不泄露系统提示
6. 回答风格具体、不像模板；不编造原文
7. 用户点踩后，反馈写入数据库
8. 连续快速提问触发限流时，有明确提示

---

## 10. 阶段 7：测试、CI、Docker 与收尾

### 内容

- 补齐后端单元测试、API 集成测试
- 手机端 typecheck；如时间允许补基础组件测试
- 更新 GitHub Actions
- 更新 Dockerfile / docker-compose（新数据库、新迁移、新端口）
- 更新本 README 和 `frontend/README.md`
- 清理无用旧文件、残留的 task/admin 引用
- 完整回归：注册、登录、首页、书架、阅读器、进度、搜索、推荐、AI、头像
- 部署前检查：Secret、CORS、日志、限流、备份

### 如何测试

```powershell
mvn test
cd frontend
pnpm typecheck
```

Docker（如果当前网络允许拉镜像）：

```powershell
docker compose up --build -d
docker compose ps
curl.exe http://127.0.0.1:8082/actuator/health
```

验收点：

- 后端测试全绿
- 前端 typecheck 通过
- CI 通过
- 5 个 Tab 主流程可完整演示
- AI 和推荐都有后端/前端可复现的演示步骤

---

## 11. 全项目测试矩阵

| 层次 | 命令 / 方式 | 预期 |
|---|---|---|
| 后端编译 | `mvn test` 或 `mvn -DskipTests package` | BUILD SUCCESS |
| 后端单测/集成测试 | `mvn test` | 全部通过，不依赖真实 LLM 和本机 PostgreSQL |
| 前端类型检查 | `cd frontend; pnpm typecheck` | 无 TS 错误 |
| 前端启动 | `cd frontend; pnpm start` | Expo 8088 可访问 |
| Android bundle | `pnpm exec expo export --platform android --output-dir dist` | 导出成功 |
| 数据库 | pgweb `http://127.0.0.1:8084/` 或 psql | 1000+ 本书、章节、用户事件可见 |
| Swagger | `http://127.0.0.1:8082/swagger-ui.html` | 文档可打开、可登录 |
| AI 配置 | `/api/...` 调用或 mock | Key 不输出；真实调用时 200 或明确错误 |
| 真机 | Expo Go 扫码/`exp://10.1.6.16:8088` | 5 Tab、阅读、AI 可用 |

---

## 12. 风险与注意事项

1. **AI 额度**
   - 当前有效 Key 的 30 天额度已用掉较大比例，开发和演示时要避免无意义调用。
   - AI 调用需要缓存、限流、超时、失败降级（AI 不可用时搜索仍能用）。
2. **没有 embedding**
   - 推荐和检索不依赖缺失的 embedding/rerank 能力。
   - 以后如果网关开放 embedding，再增加 pgvector 向量召回。
3. **版权**
   - 只用公版书或合法授权内容。
   - 不抓取盗版；不把正文和 Key 提交 Git。
4. **书籍文件体积**
   - 正文、封面、索引、AI 切块数据都放在 `.local/` 或数据库，不放在 Git 仓库。
5. **分页与进度同步**
   - 阅读位置保存逻辑位置，不保存像素位置；处理字体大小变化。
6. **旧的 TaskHub 数据**
   - 旧 `taskhub` 数据库保留，不删。
   - 新项目使用 `bookhub`；旧 `taskhub` 保持不变。
7. **机器人/聊天中找 Key**
   - 只处理明确的 API Key 候选，不输出其他聊天内容和密码。
   - Key 只在本地环境使用，不写进仓库、不写进日志。

---

## 13. 第一步（阶段 0）启动前确认清单

- [x] 后端技术栈：Java 17 + Spring Boot 3.5.16
- [x] 手机端：沿用 React Native + Expo
- [x] 5 个 Tab：首页 / AI 助手 / 赚钱 / 书架 / 我的
- [x] 书籍来源：自动导入 1000 本公版书
- [x] AI 网关：`https://llm.ipinyou.com/v1` + `deepseek-flash`
- [x] AI Key：从 `.dsh/.env` 的 `DEEPSEEKFLASH_API_KEY` 读取，已验证可用
- [x] 最终数据库名：新建 `bookhub`（已确认）
