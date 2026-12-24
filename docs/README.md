# 文档索引

- [项目介绍与三种风格实景对照](项目介绍.md)
- [下载离线交互介绍页](https://github.com/huangfuyaoming/project-workbench/raw/refs/heads/main/docs/project-overview.html)
- [用户手册：功能与实际界面截图](用户手册.md)
- [前后端设计：模块、API 与数据模型](前后端设计.md)
- [数据保存与迁移](数据保存与迁移.md)
- [开发与运行](开发与运行.md)
- [桌面构建](../desktop/README.md)
- [发布验证记录](发布验证记录.md)
- [GitHub 发布说明](GitHub发布说明.md)

原有[使用说明](使用说明.md)、[PRD](项目工作台_PRD_V2.0.md)、[设计演进](设计演进.md)保留作沿革；功能以当前手册和源码为准。

[主题扩展](风格切换与新增模板说明.md) · [P5 规范](P5界面设计规范.md) · [战锤风格](战锤40K风格设计说明.md) · [创骑天才草案](创骑天才渐变风格草案.md) · [技能流程](Skill工作流程与文件关联.md) · [技能读取顺序](Skill逐文件读取与执行顺序.md)

`screenshots/` 存放实际运行截图；`界面参考/` 的 PNG 是原有概念图。创骑天才仅设计稿，尚未接入。

维护介绍页时，编辑 `docs/showcase.html`，然后在项目根目录运行 `node scripts/build-showcase.mjs`，生成图片内嵌的 `docs/project-overview.html`。使用 `--check` 可以在安装好 Playwright Chromium 后检查桌面与手机宽度的离线预览。
