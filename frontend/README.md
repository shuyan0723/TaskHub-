# TaskHub 移动端（React Native + Expo）

Android / iOS 通用的任务管理客户端，对接本仓库的 Spring Boot 后端。

## 技术栈

- Expo + React Native + TypeScript
- Expo Router（文件路由）
- React Native Paper（UI 组件）
- axios（统一请求与响应处理）
- expo-secure-store（token 安全存储）
- @react-native-community/datetimepicker + react-native-modal-datetime-picker（日期选择）
- dayjs（日期格式化）

## 已实现功能

- 注册、登录、退出登录
- token 存到 expo-secure-store，axios 自动带 `Authorization: Bearer <token>`
- 未登录访问任务页自动跳转登录页；token 失效（401）自动回登录页
- 任务列表：分页加载（下拉刷新、滚动到底自动加载更多）、关键词搜索、状态/优先级筛选、排序
- 任务新建 / 编辑 / 删除；编辑只提交改动过的字段
- 加载中、空列表、请求失败、表单校验提示
- 管理员功能：管理员登录后从任务页进入「管理后台」，可查看/搜索用户、修改用户角色、查看所有人的任务并删除

## 运行前准备

1. 启动后端（在仓库根目录）：
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\db-start.ps1
   mvn spring-boot:run
   ```
   后端默认运行在 `8082`。

2. 配置 API 地址。`frontend/.env` 里的 `EXPO_PUBLIC_API_BASE_URL` 要填**电脑的局域网 IP**：
   ```powershell
   ipconfig
   ```
   找到当前联网网卡的 IPv4 地址，例如 `10.1.6.16`，然后：
   ```env
   EXPO_PUBLIC_API_BASE_URL=http://10.1.6.16:8082
   ```
   `.env.example` 是示例，`.env` 不会被提交到 Git。

3. 手机和电脑连接同一个 Wi-Fi / 局域网。
4. 手机安装 **Expo Go**（Android 可通过 Google Play 或 Expo 官网 APK）。
5. 确认手机浏览器可以访问 `http://<电脑IP>:8082/api/ping`；如果打不开，检查 Windows 防火墙是否放行了 `node.exe` 和 8082 端口。

## 启动

```powershell
cd frontend
pnpm install
pnpm start
```

`pnpm start` 实际执行 `expo start --port 8088`（8081 已被其他 Expo 项目占用）。

手机打开 Expo Go，扫描终端里的二维码即可。

如果手机无法访问 Metro（二维码地址打不开），可以尝试：

```powershell
pnpm exec expo start --port 8088 --tunnel
```

（tunnel 需要额外安装 ngrok，速度可能较慢；API 仍然需要手机能访问后端地址。）

### 浏览器预览（可选）

启动后按终端里的 `w`，或直接访问 `http://localhost:8088/`，可以在浏览器里快速看界面。

- 浏览器预览受 CORS 限制，后端已默认放行 `http://localhost:*`、`http://127.0.0.1:*`、`http://10.1.6.16:*`；
  如果通过别的地址访问，需要在后端用环境变量 `CORS_ALLOWED_ORIGINS` 增加对应来源。
- Web 端没有 SecureStore，token 会退化为存 `localStorage`（仅本地调试用）。
- Web 端的确认框使用浏览器 `confirm/alert`，截止日期用 `YYYY-MM-DD` 文本框；Android/iOS 用系统安全存储、原生 Alert 和日期选择器。
- 浏览器预览只是方便看界面，最终以 Android/iOS 真机为准。

## 测试流程

1. 用已有账号登录，例如 `alice / password123`，或先注册一个新账号。
2. 任务列表：创建几条任务，测试下拉刷新、滚动加载更多。
3. 搜索框输入关键词，测试标题/描述搜索。
4. 点「筛选/排序」，测试状态、优先级、排序字段、排序方向。
5. 点「新建任务」，测试必填校验、状态/优先级选择、截止日期选择。
6. 点任务卡片的编辑按钮，修改后返回列表，列表应自动刷新。
7. 点删除按钮，确认后任务消失。
8. 退出登录，应该回到登录页。
9. 管理员测试：用 `admin / admin123` 登录
   - 任务页右上角会出现管理后台图标，点进去
   - 「用户管理」：搜索用户、翻页、把普通用户设为管理员或反向操作
   - 「任务管理」：查看所有用户的任务，按用户 ID / 状态 / 优先级 / 关键词筛选，删除任意任务
   - 普通用户登录后看不到管理入口，直接访问管理接口会返回 403

## 目录结构

```text
frontend/
├── src/
│   ├── app/                     Expo Router 路由
│   │   ├── _layout.tsx          Root：SafeArea + Paper + AuthProvider + Stack
│   │   ├── index.tsx            根据登录态跳转
│   │   ├── (auth)/
│   │   │   ├── _layout.tsx
│   │   │   ├── login.tsx
│   │   │   └── register.tsx
│   │   └── (app)/
│   │       ├── _layout.tsx      登录守卫
│   │       ├── admin/
│   │       │   └── index.tsx    管理后台（用户管理 / 任务管理）
│   │       └── tasks/
│   │           ├── index.tsx    任务列表
│   │           ├── new.tsx      新建任务
│   │           └── [id].tsx     编辑任务
│   ├── api/                     http.ts / auth.ts / tasks.ts / admin.ts
│   ├── auth/                    AuthContext.tsx / tokenStore.ts
│   ├── components/              TaskCard / FilterSheet / TaskForm / AuthScreen / admin/*
│   ├── hooks/                   useTasks.ts / useAdminUsers.ts / useAdminTasks.ts
│   ├── types/                   api.ts / task.ts / user.ts
│   ├── utils/                   date.ts / error.ts / taskMeta.ts
│   └── theme.ts
├── app.json
├── package.json
└── .env.example
```

## 后端接口对应关系

| 功能 | 接口 |
|---|---|
| 注册 | `POST /api/auth/register` |
| 登录 | `POST /api/auth/login` |
| 当前用户 | `GET /api/users/me` |
| 任务列表 | `GET /api/tasks`（page/size/status/priority/keyword/sortBy/sortDir） |
| 任务详情 | `GET /api/tasks/{id}` |
| 创建任务 | `POST /api/tasks` |
| 更新任务 | `PATCH /api/tasks/{id}` |
| 删除任务 | `DELETE /api/tasks/{id}` |
| 管理员用户列表 | `GET /api/admin/users`（page/size/keyword） |
| 修改用户角色 | `PATCH /api/admin/users/{id}/role` |
| 管理员任务列表 | `GET /api/admin/tasks`（page/size/userId/status/priority/keyword/sortBy/sortDir） |
| 管理员删除任务 | `DELETE /api/admin/tasks/{id}` |

## 常用脚本

```powershell
pnpm start       # 启动 Expo（8088 端口）
pnpm typecheck   # TypeScript 类型检查
pnpm run android # 尝试在 Android 设备/模拟器上打开（需要 adb）
pnpm run ios     # 需要 macOS
```

## 说明

- 当前在 Windows 上开发，iOS 代码按跨平台方式编写，但还没有 iPhone 真机验证。
- Android 目前通过 Expo Go 真机调试；本机未安装 Android Studio / adb。
- `application.yml` 中后端默认监听所有网卡；如果手机还是连不上，优先检查防火墙和电脑 IP 是否选对。
