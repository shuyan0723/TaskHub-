# BookHub Desktop（Electron）

这是 BookHub 的 Windows 桌面壳。前端静态产物会打包进应用，运行 `BookHub.exe` 即可，不需要启动 Expo/8088。

## 运行前提

- BookHub 后端在 `http://127.0.0.1:8082` 运行。
- PostgreSQL 5433 数据库和书籍数据在运行。
- 如果后端没有启动：

```powershell
cd C:\Users\User\Desktop\backend
java -jar target\backend-0.0.1-SNAPSHOT.jar
```

桌面壳本身不包含 PostgreSQL、书籍数据和后端 jar；这些仍然使用本机后端。

## 本地开发和打包

```powershell
cd C:\Users\User\Desktop\backend\desktop
pnpm install
pnpm start
pnpm run pack
```

`pnpm run pack` 会生成 `release\win-unpacked\BookHub.exe`（便携目录）。
如需 NSIS 安装包，可运行 `pnpm run pack:installer`；它需要 electron-builder 的 Windows 构建工具网络。

前端静态资源需要重新导出时，在 `frontend` 目录执行：

```powershell
$env:EXPO_PUBLIC_API_BASE_URL = 'http://127.0.0.1:8082'
pnpm exec expo export --platform web --output-dir dist-electron
```

然后把 `frontend/dist-electron` 复制进桌面包的 `resources/web`（electron-builder 已配置 `extraResources`）。
