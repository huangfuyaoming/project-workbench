# 项目工作台 · Project Workbench

个人本机项目管理工具：两级项目目录、排期任务、可拖动甘特图、富文本情况说明和多种界面风格。支持浏览器与 Windows 桌面使用，业务数据保存在自己的电脑上。

[图文用户手册](docs/用户手册.md) · [离线 HTML 手册](docs/user-manual.html) · [前后端设计](docs/前后端设计.md) · [数据保存与迁移](docs/数据保存与迁移.md) · [开发与运行](docs/开发与运行.md) · [全部文档](docs/README.md)

## 界面风格预览

点击下方截图可查看大图。在工作台右上角选择「界面风格」即可切换，下次打开时会沿用你的选择。

| 原版清爽 | P5 红黑 | 战锤 40K |
| :---: | :---: | :---: |
| [![原版清爽的浅色排期任务表](docs/screenshots/10-classic.png)](docs/screenshots/10-classic.png) | [![P5 红黑的排期任务表](docs/screenshots/02-tasks.png)](docs/screenshots/02-tasks.png) | [![战锤 40K 的铜框米白纸面与情况说明](docs/screenshots/11-warhammer.png)](docs/screenshots/11-warhammer.png) |

## 功能

| 功能 | 内容 |
| --- | --- |
| 项目与子项目 | 两级目录、独立任务、改名、归档、恢复、永久删除 |
| 排期任务 | 分类、负责人、起止日期、自然日工期、五种状态、百分比进度 |
| 甘特图 | 日 / 周 / 月视图，整条平移与两端拖动调整排期 |
| 情况说明 | 富文本、加粗、文字颜色、表格，停止输入约 1.2 秒后保存 |
| 查找与导出 | 关键词、状态、负责人筛选；导出当前结果为 CSV |
| 记录与恢复 | 任务回收区、变更历史、完整 JSON 手动备份及恢复 |
| 数据目录 | 应用内迁移到空文件夹，重启继续使用新位置 |
| 界面风格 | 原版清爽、P5 红黑、战锤 40K；导入自定义配色 JSON |

当前版本兼容展示旧推进记录，不再提供新增每日推进的入口。情况说明只保留每个项目当前内容，不提供正文历史版本。

## 打开网页版

准备 **Node.js 24.x**、**pnpm 11.19.0**，在源码根目录执行：

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

浏览器打开 **http://127.0.0.1:4318**，前台服务按 `Ctrl+C` 停止。首次安装依赖需要联网；之后可在本机离线使用。

构建后可双击 `启动网页端.cmd` 或运行 `pnpm open`，后台启动并打开浏览器。不要直接双击 `index.html`，界面需要 Node 后端。

网页版首次默认提供演示项目。若要空白启动，在尚未初始化的新数据目录首次启动前执行 `$env:PROJECT_EMPTY_WORKSPACE = '1'`；已有数据库不会因此清空。

Windows 桌面版安装后从桌面快捷方式启动，无需 Node 开发环境。仓库包含 Electron 源码和[桌面构建说明](desktop/README.md)，本次未在 Releases 附带安装包；修改源码不会自动更新已安装的 2.0.0。

## 数据位置

| 模式 | 默认数据库 |
| --- | --- |
| 网页版 | `<源码目录>/data/workbench.sqlite` |
| Windows 桌面版 | `%APPDATA%\ProjectWorkbench\data\workbench.sqlite` |

以“记录与备份”显示的实际目录为准。两种模式默认数据独立，不会自动同步。界面偏好和未保存草稿保存在各自浏览器存储中。

完整备份需手动导出；恢复会替换当前工作区，不是合并。下载源码不会恢复原电脑的数据。详见[数据保存与迁移](docs/数据保存与迁移.md)。

## 技术结构

```text
src/                    React 界面、业务模型、富文本和主题
server.mjs              Node HTTP 服务、API、业务变更、SQLite 写入
data-location.mjs       数据目录配置与迁移
server-validation.mjs   情况说明格式校验
project-backups.mjs     兼容旧备份与删除清理
desktop/                Electron 外壳、IPC、Windows 打包
docs/                   图文手册、设计资料和截图
scripts/                源码备份、截图和手册生成
tests/                  模型、保存、迁移、恢复及主题测试
skills/                 已有的风格设计工作说明
```

## 维护

```powershell
pnpm test
pnpm build
pnpm screenshots:install
pnpm screenshots
pnpm manual
pnpm backup:source
```

截图脚本只使用新建的临时演示数据。CI 执行测试、构建、真实界面操作与截图，生成可离线阅读的 HTML 手册。参见[开发与运行](docs/开发与运行.md)和[验证记录](docs/发布验证记录.md)。

源码仓库不包含个人数据库、目录配置、浏览器资料、业务备份、依赖或安装包。尚未选择开源许可证；公开可见不等于已授予任意使用许可。P5、战锤界面为非官方风格实验，名称不表示官方关联。

