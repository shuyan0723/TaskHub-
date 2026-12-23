# BookHub 多 AI 协作规则

本仓库可能有多个 AI 同时开发不同页面。开始任何代码修改前，必须加载并遵守 `bookhub-multi-ai-git` skill。

必须遵守：

1. 不在 `main` 上编辑、提交或推送。
2. 每个 AI 使用独立的 worktree 和任务分支，从 `origin/main` 切出：`feature/<page>-<task>` 或 `fix/<page>-<task>`。
3. 只修改自己页面/模块的文件；共享文件（公共组件、`package.json`、`README`、`SecurityConfig`、迁移脚本等）交给整合 AI 单独处理；九宫格入口由 profile 页面 AI 或整合 AI 修改。
4. 不覆盖、reset、stash、clean 其他 AI 的改动；不 force push。
5. 完成后执行类型检查和测试，提交并推送分支，再按 skill 的 fast-forward 流程合并到 `main`。
6. 合并冲突涉及共享文件或归属不明时，停止并报告，不要自行解决。

详细步骤见 [.dsh/skills/bookhub-multi-ai-git/SKILL.md](.dsh/skills/bookhub-multi-ai-git/SKILL.md)。
