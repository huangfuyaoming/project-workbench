# 项目工作台开发约定

这是 React + Vite 前端、Node SQLite 后端和 Electron Windows 桌面外壳。
入口与保存逻辑需兼容网页端和桌面端。相对路径以各模块位置为基准，不引用开发者电脑目录。

- 根目录安装依赖：`pnpm install --frozen-lockfile`；检查：`pnpm test`、`pnpm build`。
- 风格设计、配色模板或主题接入任务先读 [workbench-theme-designer](skills/workbench-theme-designer/SKILL.md)，再按相关模式读取引用。
- “只出设计稿”不授权修改应用或打包。创骑天才当前只有设计稿。
- 风格切换不改变业务数据、不重建编辑器、不清空表单。
- 不读取、打包或提交用户数据库、数据目录配置、浏览器配置和手动备份。
- 源码备份使用 `pnpm backup:source`。未获得明确请求不发布 GitHub、不改许可证、不重打安装包。
