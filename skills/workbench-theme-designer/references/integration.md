# 完整主题接入与验证

## 读取真实实现

| 文件 | 需要了解的内容 |
| --- | --- |
| src/themes/registry.js | 内置注册项、预览、根类、动画类型 |
| src/themes/store.js | localStorage、根类切换、变量清理、动效；通常无需修改 |
| src/themes/ThemeSettings.jsx | 自动生成的主题卡片、弹窗焦点保护 |
| src/App.jsx | CSS 导入顺序与业务页面结构 |
| src/themes/templates/new-theme.css.example | 可复制的起始 CSS |
| src/phantom-theme.css、src/themes/warhammer-theme.css | 现有完整主题的作用域例子 |
| src/Notes.jsx 与甘特实现 | 说明编辑器和时间轴实际结构；不要靠猜测选择器 |

偏好键为 workbench-appearance-v1，与数据库分离。业务 App 不订阅外观 store，不为主题重建编辑器。

## 接入

1. 选唯一 id 与单个根类（例如 theme-aurora）；新增 `src/themes/aurora.css`。所有选择器、变量和伪元素限定到该根类，动画名称也加唯一前缀。
2. 在 BUILTIN_THEMES 增加 id、name、description、base、rootClass、motion、chromeColor、preview。参考已有结构；preview 包含 background/surface/sidebar/accent。
3. 在 App.jsx 基础样式之后导入新主题 CSS，保留共享 theme-ui 和 custom-theme 样式。主题卡片由注册表生成，通常不需要修改业务 JSX。
4. 新资源放 `src/themes/assets/`，使用相对 URL/导入，不引用用户目录、生成工具临时路径或网络 CDN。附简短资源来源记录。
5. 更新风格扩展文档的内置列表，原主题仍然可选。只有用户要求更新默认风格时才改 DEFAULT_THEME_ID。

JSON schema 不必因新内置主题而扩大。若用户明确要求新的可导入 base，则需同步考虑 schema、store 基础类映射与 custom-theme 配色规则。

## 易受视觉改动影响的边界

- 甘特图固定列宽与日期网格、拖拽条及左右手柄保持坐标一致。不要变换容器比例、旋转业务内容或改变拖拽命中区域。装饰 pointer-events:none。
- 编辑器容器可以做框，用户字体颜色的行内样式不可被后代强制颜色规则覆盖。颜色按钮当前为文字入口。
- note-frame 的装饰层现由战锤主题启用。新主题复用前检查隐藏状态，避免切回原版后残留。
- 不增加已移除的斜体/撤销/重做按钮、色号栏或说明历史版本。
- 不改变任务状态含义、日期计算、保存/删除/迁移/API；不因切换生成修改记录。
- 不给 dialog 或桌面主窗口容器施加 transform/filter，防止固定“×”关闭按钮被挪动或遮挡。
- 静态装饰不遮挡焦点与滚动条；动画尊重 prefers-reduced-motion，不等待动画结束才保存。

## 验证

运行 pnpm test 与 pnpm build，然后在隔离测试数据的应用里检查：

- 新主题 ↔ 三种旧主题连续切换，无残留样式；刷新后偏好恢复。
- 未提交的任务表单、搜索筛选、甘特视图和说明文字选区保持；切换不改变项目 revision。
- 新建/修改任务，五种状态（未开始、进行中、已完成、阻塞、延期）可辨认。
- 甘特拖动与周期调整、编辑器加粗/颜色/表格及保存正常。
- 项目树、历史、备份与数据目录窗口、风格窗口的菜单层级不被装饰盖住。
- 默认桌面 16:9 和较窄窗口、键盘焦点、减少动态效果；右上角关闭控件可用。
- 保存流程或桌面层未改时按风险选择回归深度，不必重复制作安装包。

优先使用环境提供的浏览器工具；没有时使用项目可用的 Playwright。若无法运行浏览器，写明只完成了静态/自动测试，不声称交互验证通过。
测试数据放临时隔离目录；不要为了截图改动用户现有项目。
