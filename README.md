# TaskHub — 任务/待办管理系统后端

![CI](https://github.com/shuyan0723/TaskHub-/actions/workflows/ci.yml/badge.svg)

Spring Boot 3.5 + Java 17 + PostgreSQL 16 + Spring Data JPA + Flyway。

> 说明：原本计划用 MySQL，但当前网络无法从 MySQL 官网下载安装包，暂时复用本机已有的 PostgreSQL 16（独立数据目录、独立端口 5433、独立数据库 `taskhub`）。JPA/Flyway 代码基本一致，后续要切 MySQL 只需换驱动、URL 和迁移脚本方言。

## 当前进度

- [x] 阶段 0：数据库连接 + Flyway 建表 + JPA 实体/Repository + 数据库自检接口
- [x] 阶段 1：统一响应格式 + 全局异常处理
- [x] 阶段 2：用户注册 / 登录 + BCrypt + JWT + Spring Security
- [x] 阶段 3：任务 CRUD + 归属校验
- [x] 阶段 4：分页、筛选、搜索、排序
- [x] 阶段 5：管理员与角色权限
- [x] 阶段 6：自动化测试 + GitHub Actions CI
- [x] 阶段 7：Swagger + Actuator
- [x] 阶段 8：Dockerfile + docker-compose（文件已完成；本机未安装 Docker，尚未实跑验证）
- [x] 移动端前端（React Native + Expo）：注册/登录、任务列表分页筛选搜索排序、任务 CRUD、管理员页面

## 本地启动

```powershell
# 1. 启动数据库（PostgreSQL 16，127.0.0.1:5433）
powershell -ExecutionPolicy Bypass -File scripts\db-start.ps1

# 2. 启动应用（默认端口 8082，可在 application.yml 或命令行覆盖）
mvn spring-boot:run

# 或打包后运行
mvn -DskipTests package
java -jar target\backend-0.0.1-SNAPSHOT.jar
```

验证：

```powershell
curl.exe http://127.0.0.1:8082/api/ping
curl.exe http://127.0.0.1:8082/api/system/db
```

统一响应格式（`code = 0` 表示成功）：

```json
{
  "code": 0,
  "message": "success",
  "data": { "status": "ok", "app": "backend" },
  "timestamp": "2026-12-21T02:00:12Z"
}
```

停止：

```powershell
# 应用：在运行它的终端按 Ctrl + C
powershell -ExecutionPolicy Bypass -File scripts\db-stop.ps1
```

## Docker 启动（需 Docker Desktop）

前提：电脑已安装并启动 **Docker Desktop**（Windows 还需要 WSL2）。本机当前未安装 Docker，所以下面的命令还没有实际运行验证。

```powershell
# 先停掉本机占用 8082 的后端，避免端口冲突
docker compose up --build -d

# 查看状态 / 日志
docker compose ps
docker compose logs -f app

# 停止
docker compose down

# 停止并清空数据库数据卷（数据会丢失，谨慎）
docker compose down -v
```

- 应用：<http://127.0.0.1:8082>
- Swagger UI：<http://127.0.0.1:8082/swagger-ui.html>
- 健康检查：<http://127.0.0.1:8082/actuator/health>
- 数据库容器使用 PostgreSQL 16，映射到主机 **5434**（本机开发库用 5433，互不冲突），库名/用户名/密码都是 `taskhub`
- 数据库数据保存在 `taskhub-db-data` 数据卷里；首次启动会执行 Flyway V1/V2，并创建默认管理员 `admin / admin123`
- 如果本机 8082 被占用，可以改主机端口：

  ```powershell
  $env:APP_PORT = "8083"
  docker compose up --build -d
  ```

- 生产环境部署前请替换 `JWT_SECRET`、数据库密码，并收紧 `CORS_ALLOWED_ORIGINS`

## 自动化测试

后端测试不依赖本机 PostgreSQL：`test` profile 使用 H2 内存数据库并关闭 Flyway，所以**不用启动数据库和后端也能跑测试**。

```powershell
mvn test
```

测试覆盖：

- 单元测试（JUnit 5 + Mockito）：注册/登录逻辑、密码加密、重复注册、任务 CRUD/部分更新、分页参数校验、JWT 签发与解析
- API 集成测试（Spring Boot Test + MockMvc + H2）：注册/登录、参数校验、401/409、任务归属隔离、分页/筛选/搜索/排序
- 管理员接口测试：401/403 鉴权、用户分页搜索、所有任务查询与按用户筛选、删除任意任务、修改角色与防止自降级
- 文档与健康检查测试：`/v3/api-docs`、Swagger UI、`/actuator/health`、`/actuator/info`

GitHub Actions 会在每次 push / PR 时自动执行：

- 后端 `mvn test`
- 前端 `pnpm install --frozen-lockfile` + `pnpm typecheck`

工作流文件：`.github/workflows/ci.yml`

## 配置

`src/main/resources/application.yml` 中的数据库连接默认值：

| 配置项 | 默认值 | 可用环境变量覆盖 |
|---|---|---|
| JDBC URL | `jdbc:postgresql://127.0.0.1:5433/taskhub` | `DB_URL` |
| 用户名 | `taskhub` | `DB_USERNAME` |
| 密码 | `taskhub` | `DB_PASSWORD` |
| 服务端口 | `8082` | `SERVER_PORT` |
| JWT 密钥 | `application.yml` 默认值（生产环境务必覆盖） | `JWT_SECRET` |
| JWT 有效期（分钟） | `120` | `JWT_EXPIRATION_MINUTES` |
| CORS 允许来源（逗号分隔） | 本地 localhost / 127.0.0.1 / 10.1.6.16 任意端口 | `CORS_ALLOWED_ORIGINS` |

## 认证接口

除 `/api/ping`、`/api/auth/**`、`/swagger-ui/**`、`/v3/api-docs/**`、`/actuator/health`、`/actuator/info` 外，其它接口都需要在请求头带 `Authorization: Bearer <token>`。其中 `/api/admin/**` 还要求当前用户角色为 `ADMIN`，普通用户会收到 403。

```powershell
# 注册（默认角色 USER）
$register = @{ username = "alice"; email = "alice@example.com"; password = "password123"; nickname = "Alice" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8082/api/auth/register -ContentType "application/json" -Body $register

# 登录，拿到 token
$login = @{ username = "alice"; password = "password123" } | ConvertTo-Json
$resp = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8082/api/auth/login -ContentType "application/json" -Body $login
$token = $resp.data.token

# 获取当前用户
Invoke-RestMethod -Uri http://127.0.0.1:8082/api/users/me -Headers @{ Authorization = "Bearer $token" }

# 数据库自检（同样需要登录）
Invoke-RestMethod -Uri http://127.0.0.1:8082/api/system/db -Headers @{ Authorization = "Bearer $token" }
```

密码使用 BCrypt 存储；JWT 签名算法为 HS256；未登录或 token 无效返回 401 统一 JSON。

## 任务接口

全部需要登录；用户只能看到和操作自己的任务，访问别人的任务统一返回 404（不泄露是否存在）。

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/tasks` | 创建任务 |
| GET | `/api/tasks` | 我的任务列表（分页 / 筛选 / 搜索 / 排序） |
| GET | `/api/tasks/{id}` | 任务详情 |
| PATCH | `/api/tasks/{id}` | 修改任务（只改传入字段） |
| DELETE | `/api/tasks/{id}` | 删除任务 |

```powershell
# 创建任务
$taskBody = @{ title = "写周报"; description = "本周进度"; priority = "HIGH"; dueDate = "2026-12-31T10:00:00Z" } | ConvertTo-Json
$taskResp = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8082/api/tasks -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body $taskBody
$taskId = $taskResp.data.id

# 我的任务列表
Invoke-RestMethod -Uri http://127.0.0.1:8082/api/tasks -Headers @{ Authorization = "Bearer $token" }

# 修改状态（只传需要改的字段）
$patchBody = @{ status = "DONE" } | ConvertTo-Json
Invoke-RestMethod -Method Patch -Uri "http://127.0.0.1:8082/api/tasks/$taskId" -Headers @{ Authorization = "Bearer $token" } -ContentType "application/json" -Body $patchBody

# 删除任务
Invoke-RestMethod -Method Delete -Uri "http://127.0.0.1:8082/api/tasks/$taskId" -Headers @{ Authorization = "Bearer $token" }
```

取值范围：`status` = `TODO` / `IN_PROGRESS` / `DONE`，`priority` = `LOW` / `MEDIUM` / `HIGH`；不传时默认 `TODO` / `MEDIUM`。

### 任务列表查询参数

| 参数 | 默认值 | 说明 |
|---|---|---|
| `page` | `0` | 页码，从 0 开始 |
| `size` | `10` | 每页条数，1-100 |
| `status` | 不筛选 | `TODO` / `IN_PROGRESS` / `DONE` |
| `priority` | 不筛选 | `LOW` / `MEDIUM` / `HIGH` |
| `keyword` | 不筛选 | 在标题、描述里模糊搜索，不区分大小写 |
| `sortBy` | `createdAt` | `createdAt` / `updatedAt` / `dueDate` / `title` / `priority` |
| `sortDir` | `desc` | `asc` / `desc`；`priority` 按 HIGH > MEDIUM > LOW 排序 |

返回统一分页结构：

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "content": [ ... ],
    "page": 0,
    "size": 10,
    "totalElements": 5,
    "totalPages": 1
  },
  "timestamp": "..."
}
```

示例：

```powershell
Invoke-RestMethod -Uri "http://127.0.0.1:8082/api/tasks?page=0&size=2" -Headers @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://127.0.0.1:8082/api/tasks?status=TODO&priority=HIGH" -Headers @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://127.0.0.1:8082/api/tasks?keyword=周报" -Headers @{ Authorization = "Bearer $token" }
Invoke-RestMethod -Uri "http://127.0.0.1:8082/api/tasks?sortBy=dueDate&sortDir=asc" -Headers @{ Authorization = "Bearer $token" }
```

## 管理员接口

管理员接口都在 `/api/admin/**` 下，要求登录且角色是 `ADMIN`：

- 未登录 → 401
- 已登录普通用户 → 403
- 管理员 → 200

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/users` | 分页查询用户（page / size / keyword） |
| PATCH | `/api/admin/users/{id}/role` | 修改用户角色（USER / ADMIN） |
| GET | `/api/admin/tasks` | 分页查询所有任务（page / size / userId / status / priority / keyword / sortBy / sortDir） |
| DELETE | `/api/admin/tasks/{id}` | 删除任意任务 |

管理员不能把自己降级为 `USER`（返回 400），避免误操作后没有人能管理后台。

本地开发环境由 Flyway 的 `V2__seed_admin.sql` 创建默认管理员：

```text
用户名：admin
密码：admin123
```

> 这个默认账号只用于本地开发/学习，上线前务必修改密码或不要执行该种子脚本。

```powershell
# 管理员登录
$adminLogin = @{ username = "admin"; password = "admin123" } | ConvertTo-Json
$adminResp = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8082/api/auth/login -ContentType "application/json" -Body $adminLogin
$adminToken = $adminResp.data.token

# 查询所有用户
Invoke-RestMethod -Uri http://127.0.0.1:8082/api/admin/users -Headers @{ Authorization = "Bearer $adminToken" }
```

## 移动端前端（frontend/）

React Native + Expo + TypeScript + Expo Router + React Native Paper。

- 已实现：注册/登录/退出、JWT 存 SecureStore、任务列表（分页、下拉刷新、筛选、搜索、排序）、任务新建/编辑/删除、管理员用户/任务管理页面
- 先支持 Android 真机（Expo Go）；iOS 代码按跨平台方式编写，待后续用 iPhone 验证
- 启动和手机测试步骤见 [frontend/README.md](frontend/README.md)

## API 文档与健康检查

- Swagger UI：<http://127.0.0.1:8082/swagger-ui.html>
- OpenAPI JSON：<http://127.0.0.1:8082/v3/api-docs>
- 健康检查：<http://127.0.0.1:8082/actuator/health>
- 应用信息：<http://127.0.0.1:8082/actuator/info>

Swagger 使用方式：

1. 先调用 `/api/auth/login` 拿到 token（也可以在 Swagger 里先注册、登录）
2. 打开 Swagger UI，点右上角 **Authorize**
3. 只填 token（不用手动加 `Bearer ` 前缀，Swagger 会自动加）
4. 再调用需要登录的任务接口

Actuator 只暴露 `health` 和 `info` 两个端点，其它端点不对外暴露；`health` 不展示数据库等内部细节。

## 数据库查看器（pgweb）

```powershell
powershell -ExecutionPolicy Bypass -File scripts\db-ui.ps1
```

然后浏览器打开 <http://127.0.0.1:8084/>。

- 连接信息：Host `127.0.0.1`，Port `5433`，Database `taskhub`，User `taskhub`，Password `taskhub`。
- 注意：`http://127.0.0.1:8081/` 是 ManjuForge 自带的 pgweb，查看的是另一个库（`5432/manjuforge`，只读），不是本项目的 `taskhub`。
- 本项目查看器是本机开发用、可写；不要拿来做生产环境入口。

## 目录结构

```text
src/main/java/com/example/backend/
├── BackendApplication.java
├── common/
│   ├── ApiResponse.java            统一响应结构
│   ├── ErrorCode.java              业务错误码
│   ├── BusinessException.java      业务异常
│   ├── GlobalExceptionHandler.java 全局异常处理
│   └── PageResponse.java           分页响应结构
├── web/
│   ├── PingController.java        GET /api/ping
│   └── SystemController.java      GET /api/system/db（数据库自检）
├── user/                          用户实体、角色、Repository
│   ├── dto/                       注册/登录/用户响应 DTO
│   ├── AuthService.java           注册、登录
│   ├── AuthController.java        POST /api/auth/register、/api/auth/login
│   ├── UserService.java
│   └── UserController.java        GET /api/users/me
├── security/
│   ├── JwtService.java            签发 / 解析 JWT
│   ├── JwtAuthenticationFilter.java
│   ├── LoginUser.java
│   ├── UserDetailsServiceImpl.java
│   ├── RestAuthenticationEntryPoint.java  401 JSON
│   └── RestAccessDeniedHandler.java       403 JSON
├── config/
│   └── SecurityConfig.java        过滤器链、PasswordEncoder、AuthenticationManager
└── task/
    ├── dto/                       TaskCreateRequest / TaskUpdateRequest / TaskResponse
    ├── TaskService.java           任务业务逻辑 + 归属校验
    ├── TaskController.java        /api/tasks CRUD
    ├── TaskSpecifications.java    动态查询条件与排序
    ├── Task.java / TaskStatus.java / TaskPriority.java
    └── TaskRepository.java

src/main/resources/
├── application.yml
└── db/migration/V1__init.sql      Flyway 建表脚本

scripts/
├── db-start.ps1                   启动本地 PostgreSQL
├── db-stop.ps1                    停止本地 PostgreSQL
└── db-ui.ps1                      启动 taskhub 的 pgweb 查看器（8084）
```
