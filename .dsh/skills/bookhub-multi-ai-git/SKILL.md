---
name: bookhub-multi-ai-git
description: Use at the start of every BookHub coding task when multiple AI agents may be working at the same time. Enforce a page-scoped branch and dedicated worktree from origin/main, protect shared files, validate changes, push the branch, and merge to main with a conflict-safe fast-forward protocol.
---

# BookHub 多 AI Git 协作规范

本仓库可能同时有多个 AI 开发不同页面。以下规则是强制流程，不是建议。

## 核心原则

1. **main 只接收合并结果，不接受日常编辑。**
2. **一个 AI 会话 = 一个独立 worktree + 一个任务分支。** 绝不和其他 AI 共用同一个工作目录。
3. **只改自己页面/模块的文件。** 跨页面共享文件由整合 AI 单独处理。
4. **分支必须从 `origin/main` 创建，完成后推送分支，再按本规范合并到 main。**
5. **禁止 force push main，禁止 reset/clean/stash 其他 AI 的改动。** 也不要用 `git stash` 在 worktree 之间搬运改动：stash 是全仓库共享的，多个 AI 会互相串扰。
6. 出现共享文件冲突、无法确认归属的改动，或无法确认自己 worktree 时，**停下来报告，不要自行解决。**

> 如果两个 AI 同时修改同一个文件，Git 无法保证零冲突。本规范通过工作区隔离、文件所有权和串行合并把冲突限制在合并阶段，并禁止静默覆盖。

## 开工前检查

编辑任何文件之前，先执行：

```powershell
git worktree list
git status --short --branch
git fetch origin
git log --oneline origin/main..HEAD
```

确认：

- 当前目录是不是自己的 worktree
- 当前分支不是 `main`
- 工作区没有不属于自己的未提交改动
- 自己分支的基线是不是最新的 `origin/main`

如果当前目录在 `main` 上，或该 worktree 正被另一个 AI 使用，**不要直接编辑，先创建自己的 worktree**。

## 1. 创建自己的工作区和分支

分支命名：

```text
feature/<page>-<task>     # 新功能，例如 feature/rewards-mall
fix/<page>-<task>         # 修 bug，例如 fix/ai-format
chore/<task>              # 仓库/文档/工具类改动
```

推荐的 `<page>`：

```text
home, rewards, ai, game, shelf, profile, reader, auth, book, mall, infra
```

在仓库外创建独立 worktree，例如：

```powershell
git fetch origin
git worktree add "C:\Users\User\Desktop\bookhub-worktrees\rewards-mall" `
  --no-track -b "feature/rewards-mall" origin/main
```

之后所有文件读写、命令执行和测试都在这个 worktree 中进行。不要 `cd` 回 `backend` 主目录编辑，不要在别人的 worktree 里切换分支。

建分支时加 `--no-track`，避免功能分支默认跟踪 `origin/main`；否则误执行无参数的 `git push` 可能更新 `main`。若发现自己的分支跟踪了 `origin/main`，先执行 `git branch --unset-upstream`。

如果分支已经存在并且是分配给你的：

```powershell
git worktree add "C:\Users\User\Desktop\bookhub-worktrees\<name>" <existing-branch>
```

如果分支已被其他 worktree 占用，停止并询问，不要强制 checkout。

## 2. 文件所有权

### 页面专属文件

以下目录和文件由对应页面 AI 负责，其他 AI 不要修改：

| 页面 | 主要文件 |
|---|---|
| `home` | `frontend/src/app/(app)/(tabs)/index.tsx`、首页专用组件 |
| `rewards` | `rewards.tsx`、`earn.tsx`、`RewardMall.tsx`、`RewardOrders.tsx`、`api/rewards.ts`、`api/mall.ts`、后端 `reward/`、`mall/` |
| `ai` | `(tabs)/ai.tsx`、`Ai*.tsx`、`api/ai.ts`、后端 `ai/` |
| `game` | `game.tsx`、`game/`、`src/main/resources/static/game/` |
| `shelf` | `(tabs)/bookshelf.tsx`、`api/shelf.ts`、`api/recommendations.ts`、后端 `shelf/`、`recommendation/` |
| `profile` | `(tabs)/profile.tsx`、`profile-edit.tsx`、`account.tsx`、`change-password.tsx`、`my-posts.tsx`、`post-create.tsx`（九宫格入口只能由 profile 页面 AI 或整合 AI 修改） |
| `reader` | `reader/[id].tsx` 及相关阅读器组件 |
| `auth` | 登录注册页、`auth/`、`api/auth.ts` |
| `book` | `book/[id].tsx` 及书籍详情专用组件 |

拿不准某个文件是否属于自己时，按“共享文件”处理，先不要改。

### 共享文件

以下文件或跨页面复用的组件属于共享文件，**页面 AI 不直接修改**：

- `frontend/src/app/(app)/_layout.tsx`、`frontend/src/app/(app)/(tabs)/_layout.tsx`
- `frontend/src/components/BookCard.tsx`、`BookCover.tsx`、`BookMasonry.tsx`
- 跨页面复用的 `theme*`、`themedStyles`、`api/http.ts`、`auth/*`、`utils/*`
- `frontend/package.json`、`frontend/pnpm-lock.yaml`
- `README.md`、`BookHub-项目说明.txt`
- `src/main/java/com/example/backend/config/**`、`security/**`、`common/**`
- `src/main/resources/application*.yml`
- `src/main/resources/db/migration/**`
- `scripts/**`、`.dsh/**`、`AGENTS.md`
- 其他被两个以上页面使用的文件

`frontend/src/app/(app)/(tabs)/profile.tsx` 是 profile 页面 AI 的专属文件；其他页面 AI 需要新增九宫格入口时，只能提出需求，由 profile 页面 AI 或整合 AI 在最新 main 上处理。

如果页面功能必须改共享文件：

1. 不要在页面分支里顺手改；
2. 在交付说明里写清楚需要的共享文件改动；
3. 由整合 AI 在最新 `origin/main` 上建立单独的 `integration/<task>` 分支处理，再按同一合并流程进入 main。

## 3. 修改和提交前检查

- 只做与当前页面任务相关的最小改动；
- 不重排整个文件，不改无关格式，不把其他页面的重构成批带进来；
- 不提交 `.local/`、`target/`、`node_modules/`、日志、密钥、数据库文件；
- 只显式暂存自己确认过的文件，并核对暂存区：

```powershell
git add -- <本任务的完整文件路径...>
git diff --cached --name-only
```

  禁止 `git add -A`、`git add .`、`git commit -a` 和 IDE 的“全部暂存”；
- 前端改动必须执行：

```powershell
cd frontend
pnpm typecheck
```

- 修改后端代码必须执行：

```powershell
mvn -B test
```

- 修改 UI 时要用实际页面确认，不要只看类型检查；
- 检查：

```powershell
git status --short
git diff --check
```

提交信息带上页面范围：

```text
feat(rewards): add mall checkout
fix(ai): render numbered lists
```

不要使用 `--no-verify` 绕过钩子。

## 4. 推送自己的分支

```powershell
git push -u origin HEAD
```

不要推送 `main` 分支本身；不要 force push 任何共享分支。

只推送自己的功能分支，禁止裸执行 `git push`（上游若仍指向 `origin/main` 会误推 main）。若本机直连 GitHub 超时，可用临时 `git -c http.proxy=http://127.0.0.1:7897 ...`（端口以本机代理为准）；不要修改 remote，不要把代理地址或凭据提交进仓库。

## 5. 合并到 main

默认采用**fast-forward 合并**，这样不需要多个 AI 同时 checkout 本地 `main`：

```powershell
git fetch origin
git merge --no-edit origin/main
# 解决自己页面内的冲突后重新执行 typecheck / test
git push origin HEAD
git push origin HEAD:main
```

说明：

- `git push origin HEAD:main` 只有在 main 已包含在你当前分支中时才会成功；
- 如果 main 已经被其他 AI 更新，推送会被拒绝；此时重新 `fetch`、合并 `origin/main`、重新验证、重试；
- **永远不要用 `git push --force origin HEAD:main` 或 `--force-with-lease` 推 main；**
- 如果冲突涉及共享文件、其他页面的文件或无法判断归属的内容，执行 `git merge --abort` 并报告，不要擅自选择 ours/theirs。

如果仓库采用整合 AI / PR 模式：

- 页面 AI 只推送到自己的分支，交付时报告分支名、提交号、测试结果和需要的共享文件改动；
- 由整合 AI 在唯一的主工作区按顺序合并，再推送 main。

## 6. 合并后清理

确认远程 main 已包含自己的提交后：

```powershell
git push origin --delete <你的分支>
git worktree remove "C:\Users\User\Desktop\bookhub-worktrees\<name>"
```

只清理自己创建的分支和 worktree，不要删除其他 AI 的。

## 7. 运行时协调

- 多个 AI 共享同一个 PostgreSQL 和本地开发库；不要在未协调时执行破坏性迁移或清库；
- 新 Flyway 迁移默认由整合 AI 处理；页面 AI 必须新增时使用时间戳版本（如 `V20261223163000__...sql`），并确保不修改已有迁移；
- 不要随意 kill 其他 AI 启动的后端、Expo 或数据库进程；
- 需要同时运行时，为当前 worktree 分配独立端口，避免抢占 `8082`、`8088`、`5433`。

## 8. 交付时必须报告

```text
分支：
worktree 路径：
提交：
已执行的验证：
是否已推送并合并到 main：
需要整合 AI 处理的共享文件改动：
```
