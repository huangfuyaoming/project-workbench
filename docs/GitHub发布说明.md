# 上传 GitHub

目标公开仓库为 [huangfuyaoming/project-workbench](https://github.com/huangfuyaoming/project-workbench)。源码、技术说明和图文手册在同一仓库维护。原试用目录、已有数据和已安装程序保持原样。

## 上传前

- 源码、文档、测试、主题资源、技能和锁文件应上传。
- 不上传 data、data-location.json、node_modules、desktop/app、desktop/runtime、desktop/tools、releases、日志或手动导出的项目备份。
- .gitignore 会排除这些常见生成文件。手动导出的 JSON 不应放进 src、docs 等源码目录。
- 检查自己的项目名称、截图和文档是否有私有信息。概念图是设计参考，不是用户数据导出。
- 本次没有替你选择开源许可证；根据自己的授权意愿决定是否增加 LICENSE。

## 首次上传命令参考

以下仅供在另一个新空仓库手动发布时参考；已有仓库请先克隆并核对远程状态，不要重复初始化或覆盖分支：

```powershell
git init -b main
git add .
git diff --cached --stat
git status --short
git commit -m "Initial source release"
git remote add origin <你的仓库地址>
git push -u origin main
```

提交前查看暂存文件清单，确认没有私人文件。安装包适合另放 GitHub Releases，不放源码树。

## 从源码恢复

1. 下载源码 ZIP 或克隆仓库，放到任意可写目录。
2. 安装 Node.js 24 和 pnpm 11.19.0。
3. 根目录运行 pnpm install --frozen-lockfile、pnpm test、pnpm build。
4. pnpm start 启动网页端。桌面安装包按 desktop/README.md 构建。

这份备份没有项目数据。新电脑不会看到原电脑的项目；也不依赖原电脑的盘符或用户目录。
