# Skill 逐文件读取与执行顺序

本说明基于当前源码中的实际引用和调用编写。列出三条技能工作路线，以及校验、构建、启动、导入、切换、桌面打包和源码归档的相关文件。

## 阅读方式

- **读**：模型阅读说明、源码或图片以理解要求；不会因此自动执行文件。
- **写**：模型生成或修改文件；文件保存并不等于程序已加载。
- **运行**：Node、浏览器、测试工具等真正执行代码或函数。
- **加载**：程序导入模块、读取配置或应用 CSS。图片和 CSS 不像 JavaScript 一样执行函数。
- **条件步骤**：仅与当前任务相关时发生。
- **生成文件**：下面写为“拟新增”或“构建后产生”的文件，当前不保证存在。

A、B、C 是模型工作的可操作阅读顺序；相互独立的资料可合并读取，并不存在一个强制按编号自动调度它们的总程序。
脚本内部列出的调用顺序则由当前代码确定。模块导入、浏览器请求和测试文件可能存在并发，不能把依赖图当成唯一的逐毫秒执行轨迹。
本次仅核对并说明源码，没有为了制作本文运行应用、读取用户数据库或生成新主题。

## 目录

1. 公共入口与技能自身的 7 个文件
2. 路线 A：只生成设计稿
3. 路线 B：生成 JSON 配色模板
4. B 的校验脚本内部顺序
5. 路线 C：实现完整主题
6. 前端模块与 CSS 的关联清单
7. 测试与网页构建顺序
8. 网页服务启动与页面初始化
9. 主题面板的全部主要交互
10. 桌面准备、打包及运行（条件流程）
11. 源码归档与恢复校验（条件流程）
12. 哪些文件不会自动执行

---

## 1. 公共入口

| 编号 | 文件或来源 | 动作 | 本步结果 / 下一步 |
| --- | --- | --- | --- |
| S0 | 用户当前需求 | 模型理解 | 整理交付范围、视觉参考、排除元素和功能约束；这一步没有固定文件。 |
| S1 | [AGENTS.md](../AGENTS.md) | 读，条件步骤 | 仓库约定被宿主加载或模型主动读取时，发现该 skill 的路径。用户直接指定 SKILL.md 时也可到达入口。 |
| S2 | [skills/workbench-theme-designer/SKILL.md](../skills/workbench-theme-designer/SKILL.md) 的 YAML 头部 | 发现阶段读取摘要 | 宿主提供 name、description 和入口位置，模型判断是否适用；目录需要先被发现或由用户明确指定。 |
| S3 | [skills/workbench-theme-designer/agents/openai.yaml](../skills/workbench-theme-designer/agents/openai.yaml) | 宿主按支持情况读取 | 提供显示名称、简介和默认调用提示；与发现阶段有关，不是每次模型任务都要运行的步骤。 |
| S4 | [skills/workbench-theme-designer/SKILL.md](../skills/workbench-theme-designer/SKILL.md) 的完整正文 | 读 | 了解业务约束并选择 A 设计稿、B 配色 JSON 或 C 完整主题。 |
| S5 | [src/themes/registry.js](../src/themes/registry.js)、[package.json](../package.json) | 按需定位 / 核对 | 确定仓库根位置和当前主题能力；这一检查可与各路线读取合并，不强制先运行程序。 |

### 技能自身 7 个文件是否会执行

| 文件 | 类型 | 何时使用 |
| --- | --- | --- |
| [skills/workbench-theme-designer/SKILL.md](../skills/workbench-theme-designer/SKILL.md) | 说明入口 | 所有被选中的任务阅读；头部用于发现，正文用于执行指导。 |
| [skills/workbench-theme-designer/agents/openai.yaml](../skills/workbench-theme-designer/agents/openai.yaml) | 宿主配置 | 由支持该格式的宿主读取。 |
| [skills/workbench-theme-designer/references/design.md](../skills/workbench-theme-designer/references/design.md) | 说明 | 路线 A；路线 C 缺少设计方案时也可阅读。 |
| [skills/workbench-theme-designer/references/json-contract.md](../skills/workbench-theme-designer/references/json-contract.md) | 说明 | 路线 B。 |
| [skills/workbench-theme-designer/references/integration.md](../skills/workbench-theme-designer/references/integration.md) | 说明 | 路线 C。 |
| [skills/workbench-theme-designer/assets/design-brief.md](../skills/workbench-theme-designer/assets/design-brief.md) | 输出提纲 | 设计方案需要明确配色、控件、交互等内容时阅读。 |
| [skills/workbench-theme-designer/scripts/validate-template.mjs](../skills/workbench-theme-designer/scripts/validate-template.mjs) | 可执行 Node 脚本 | 路线 B 校验模板时运行；也能单独调用。 |

这里没有自动生成所有主题的总入口脚本。模型负责根据说明组织后续工作。

## 2. 路线 A：只生成设计稿

入口条件：“先设计”“看看模板”“先不要直接做”。

| 编号 | 文件 | 动作 | 详细工作与结果 |
| --- | --- | --- | --- |
| A1 | [skills/workbench-theme-designer/references/design.md](../skills/workbench-theme-designer/references/design.md) | 读 | 确定如何把参考作品的配色、形状、材质和节奏转成工作界面。 |
| A2 | [skills/workbench-theme-designer/assets/design-brief.md](../skills/workbench-theme-designer/assets/design-brief.md) | 读 | 取得交付结构：方向、配色、页面控件、交互、交付和验证。 |
| A3 | [docs/风格切换与新增模板说明.md](../docs/风格切换与新增模板说明.md) | 按需读 | 了解现有应用的主题能力和功能边界；不把设计稿当成可导入文件。 |
| A4 | 下表列出的相关风格文档和概念图 | 按需读 / 看 | 选择与当前需求有关的一组参考，不要求所有风格全读。 |
| A5 | [src/App.jsx](../src/App.jsx)、[src/Gantt.jsx](../src/Gantt.jsx)、[src/Notes.jsx](../src/Notes.jsx)、[src/TaskViews.jsx](../src/TaskViews.jsx) | 需要贴合实际页面时读 | 识别项目导航、任务表、甘特与编辑器真实结构；可以结合可用的运行截图。 |
| A6 | 拟新增：设计说明文档 | 写 | 依据 design-brief 的结构描述完整方案。文件名由本次任务决定，skill 没有强制输出路径。 |
| A7 | 拟新增：概念图片或静态预览 HTML/CSS | 生成，取决于工具 | 展示代表性任务表/甘特页面，并补充说明区域和控件。也可能由图像工具直接输出图片。 |
| A8 | A6、A7 的产物 | 读 / 看 / 检查 | 核对用户要求、文字可读性、状态区分、操作入口和装饰密度。 |
| A9 | 有问题的设计产物 | 按需修改 | 回到 A6/A7 修正，再交付；明确标注尚未接入应用。 |

### A4 可以读取的全部现有风格参考文件

| 参考方向 | 说明文件 | 对应图片 |
| --- | --- | --- |
| P5 | [docs/P5界面设计规范.md](../docs/P5界面设计规范.md) | [docs/界面参考/P5-任务表概念.png](../docs/界面参考/P5-任务表概念.png)；[docs/界面参考/P5-情况说明概念.png](../docs/界面参考/P5-情况说明概念.png) |
| 战锤 | [docs/战锤40K风格设计说明.md](../docs/战锤40K风格设计说明.md)；[docs/界面参考/铜框花纹生成说明.md](../docs/界面参考/铜框花纹生成说明.md) | [docs/界面参考/战锤40K-任务表概念.png](../docs/界面参考/战锤40K-任务表概念.png)；[docs/界面参考/战锤40K-米白纸面概念.png](../docs/界面参考/战锤40K-米白纸面概念.png)；[docs/界面参考/战锤40K-铜框米白纸面概念.png](../docs/界面参考/战锤40K-铜框米白纸面概念.png) |
| 创骑天才 | [docs/创骑天才渐变风格草案.md](../docs/创骑天才渐变风格草案.md) | [docs/界面参考/创骑天才-渐变线条概念.png](../docs/界面参考/创骑天才-渐变线条概念.png)；[docs/界面参考/创骑天才-配色控件参考.png](../docs/界面参考/创骑天才-配色控件参考.png) |

**结束条件**：交付设计说明与可用的预览，不登记新主题、不构建安装包。图像工具是否执行、执行哪个程序，由当前环境决定，仓库没有为它写死一个生成脚本。

## 3. 路线 B：生成可导入的 JSON 配色模板

入口条件：只需现有基础造型上的配色变化。当前 JSON 支持 8 个纯色，不能携带 CSS、图片或渐变表达式。

| 编号 | 文件 | 动作 | 详细工作与结果 |
| --- | --- | --- | --- |
| B1 | [skills/workbench-theme-designer/references/json-contract.md](../skills/workbench-theme-designer/references/json-contract.md) | 读 | 了解当前格式和校验要求。 |
| B2 | [src/themes/schema.js](../src/themes/schema.js) | 读 | 核对当前版本、允许字段、颜色键、大小和对比度规则。源码是格式依据。 |
| B3 | [src/themes/registry.js](../src/themes/registry.js) | 读 | 了解内置主题保留 ID、EXAMPLE_TEMPLATE 和可选基础样式。 |
| B4 | [docs/风格模板_雾蓝.json](../docs/风格模板_雾蓝.json) | 读 | 取得可复制的完整 JSON 文件结构。 |
| B5 | 拟新增：本次主题 JSON | 写 | 填写 schemaVersion、id、name、description、base、motion 与 colors。 |
| B6 | [skills/workbench-theme-designer/scripts/validate-template.mjs](../skills/workbench-theme-designer/scripts/validate-template.mjs) | 运行 | 传入 B5 文件路径；内部细节见下一节。也可通过 package.json 的 check:theme 命令调用同一个脚本。 |
| B7 | B5 的 JSON 与 B6 输出 | 判断 / 按需改写 | 检查失败就按错误修改文件，再执行 B6；通过则交付文件和导入步骤。 |
| B8 | [src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx) → [src/themes/store.js](../src/themes/store.js) → [src/themes/schema.js](../src/themes/schema.js) | 用户导入时才运行 | 这是应用中的导入流程，见第 9 节；命令行校验通过不会自行导入应用。 |

校验命令的逻辑是“运行校验脚本，并把生成文件作为参数”。它不会执行 JSON 内的代码，也不会修改 JSON 原文件。

## 4. validate-template.mjs 内部的严格调用顺序

| 编号 | 实际文件 / 函数 | 运行者 | 内部动作 |
| --- | --- | --- | --- |
| V1 | [skills/workbench-theme-designer/scripts/validate-template.mjs](../skills/workbench-theme-designer/scripts/validate-template.mjs) 的 import | Node | 加载内置 fs、path、url 模块；这些模块来自 Node，不是仓库里的另一个 skill 文件。 |
| V2 | 同文件：process.argv | Node | 读取模板路径和可选仓库目录参数。缺少模板路径时立即报错。 |
| V3 | 同文件：findRoot(start) | Node | 没有明确仓库参数时，先从当前工作目录向上查找，再从脚本位置向上查找。 |
| V4 | [src/themes/schema.js](../src/themes/schema.js)、[src/themes/registry.js](../src/themes/registry.js) | Node 文件检查 | findRoot 检查两者是否存在；此时仅检查路径，不读取其规则内容。找不到仓库则报错。 |
| V5 | [src/themes/schema.js](../src/themes/schema.js) | Node 动态导入 | 取出 parseTemplate。 |
| V6 | [src/themes/registry.js](../src/themes/registry.js) | Node 动态导入 | 取出 BUILTIN_THEMES，随后提取内置主题 ID 作为保留名单。 |
| V7 | 命令参数指定的 JSON 文件 | Node 读取 | 以 UTF-8 读取文件内容；路径错误或无权限时失败。 |
| V8 | [src/themes/schema.js](../src/themes/schema.js)：parseTemplate(text, reservedIds) | Node 调用 | 检查是否为字符串以及 UTF-8 字节数是否超出 20KB。 |
| V9 | 同文件：JSON.parse | Node 调用 | 去掉开头可能存在的 BOM，再解析 JSON；解析失败时抛出格式错误。 |
| V10 | 同文件：validateTemplate(value, reservedIds) | Node 调用 | 按下表依次检查结构、字段和颜色。 |
| V11 | [skills/workbench-theme-designer/scripts/validate-template.mjs](../skills/workbench-theme-designer/scripts/validate-template.mjs)：console.log | Node 输出 | 打印有效模板名称和 ID；不写入任何应用偏好。 |
| V12 | 任意一步抛出的错误 | Node 错误退出 | 向调用者返回失败；模型据此修正 B5 文件。 |

### V10 的逐项检查

1. value 是普通对象，顶层没有不支持的字段。
2. schemaVersion 等于 1。
3. id 符合 custom- 标识规则，且不与保留 ID 冲突。
4. name 为字符串，去除两侧空白后长度为 1～24。
5. description 为字符串，长度不超过 100。
6. base 为 classic 或 phantom。
7. motion 为 none、gentle 或 snappy。
8. colors 是对象，没有额外字段，8 个字段齐全，都是六位十六进制色号。
9. 将色号统一为小写。
10. 检查 text/surface、text/background、muted/surface、sidebarText/sidebar、accent/surface 五组对比度。
11. 每组对比度通过 contrast → luminance 计算；不足 4.5 则报错。
12. 返回标准化后的模板对象（去名称和说明两侧空白等）。

## 5. 路线 C：实现完整主题

入口条件：用户要求接入应用，或需要实现新控件造型、渐变、边框、图片装饰和特殊动画。

### C1～C18：模型读取哪些文件

| 编号 | 文件 | 动作 | 本步重点 |
| --- | --- | --- | --- |
| C1 | [skills/workbench-theme-designer/references/integration.md](../skills/workbench-theme-designer/references/integration.md) | 读 | 确定接入方式和功能不变的约束。 |
| C2 | [skills/workbench-theme-designer/references/design.md](../skills/workbench-theme-designer/references/design.md)、[skills/workbench-theme-designer/assets/design-brief.md](../skills/workbench-theme-designer/assets/design-brief.md) | 缺少方案时读 | 先形成设计规则；已有确认方案可直接沿用。 |
| C3 | [docs/风格切换与新增模板说明.md](../docs/风格切换与新增模板说明.md) | 读 | 了解整个外观扩展方式，核对用户侧操作和开发侧步骤。 |
| C4 | [src/themes/registry.js](../src/themes/registry.js) | 读 | 选择唯一 id/rootClass，确认注册字段和默认主题。 |
| C5 | [src/themes/store.js](../src/themes/store.js) | 读 | 了解 getThemes、setTheme、applyAppearance、偏好与动效；普通扩展通常不改此文件。 |
| C6 | [src/themes/schema.js](../src/themes/schema.js) | 读 | 了解导入配色的边界，避免把完整主题误当成可导入 JSON。 |
| C7 | [src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx) | 读 | 了解卡片如何由注册表生成、如何保留焦点和选区。 |
| C8 | [src/App.jsx](../src/App.jsx) | 读 | 确定样式导入点、界面组成与独立主题面板位置。 |
| C9 | [src/styles.css](../src/styles.css)；[src/revision1.css](../src/revision1.css)；[src/revision2.css](../src/revision2.css)；[src/revision3.css](../src/revision3.css) | 读相关规则 | 掌握当前基础布局和历史样式覆盖；不应靠新增主题重写业务尺寸。 |
| C10 | [src/phantom-theme.css](../src/phantom-theme.css)；[src/themes/warhammer-theme.css](../src/themes/warhammer-theme.css) | 读相关规则 | 参考独立根类的隔离、装饰和减弱动态效果写法。 |
| C11 | [src/themes/theme-ui.css](../src/themes/theme-ui.css)；[src/themes/custom-theme.css](../src/themes/custom-theme.css) | 读 | 避免破坏主题选择面板或已有 JSON 配色映射。 |
| C12 | [src/themes/templates/new-theme.css.example](../src/themes/templates/new-theme.css.example) | 读 / 复制起点 | 建立独立主题的样式骨架。 |
| C13 | [src/Gantt.jsx](../src/Gantt.jsx) | 读 | 确认日期网格、固定列、任务条、左右手柄和事件绑定；不改变坐标关系。 |
| C14 | [src/Notes.jsx](../src/Notes.jsx)；[src/ColorPalette.jsx](../src/ColorPalette.jsx)；[src/color-palette.css](../src/color-palette.css) | 读相关部分 | 确认说明纸面、装饰层、编辑器、颜色菜单和用户文字颜色。 |
| C15 | [src/TaskViews.jsx](../src/TaskViews.jsx)；[src/ui.jsx](../src/ui.jsx)；[src/ChoiceInput.jsx](../src/ChoiceInput.jsx) | 读相关部分 | 覆盖任务表单、表格、按钮、弹窗、状态与下拉选择控件。 |
| C16 | [src/ProjectTree.jsx](../src/ProjectTree.jsx)；[src/Records.jsx](../src/Records.jsx)；[src/DataDirectory.jsx](../src/DataDirectory.jsx)；[src/data-directory.css](../src/data-directory.css) | 读相关部分 | 覆盖目录树、历史、全部项目、备份和数据目录窗口。 |
| C17 | [src/DesktopWindow.jsx](../src/DesktopWindow.jsx)；[src/desktop-window.css](../src/desktop-window.css) | 读 | 确认自定义关闭按钮和拖动区域不被新装饰影响。 |
| C18 | [src/model.js](../src/model.js) 及本次相关数据模块 | 按需读 | 理解五种状态与业务含义；常规视觉主题无需改数据逻辑。 |

这些文件可以按问题合并阅读。C13～C18 的深度取决于新风格影响范围；全面覆盖界面时应检查全部相关区域，而非只改一处按钮颜色。

### C19～C29：生成、接入与交付

| 编号 | 文件或对象 | 动作 | 结果 / 下一步 |
| --- | --- | --- | --- |
| C19 | 拟新增：本次主题 CSS（如 src/themes/aurora.css） | 写 | 所有选择器限定在唯一根类下，动画名称加独有前缀。此示例文件当前未创建。 |
| C20 | [src/themes/assets](../src/themes/assets) 下拟新增资源 | 按需写 | 存放图片、SVG 等；由 CSS 相对路径引用，记录来源。 |
| C21 | [src/themes/registry.js](../src/themes/registry.js) | 改 | 追加主题 id/name/description/base/rootClass/motion/chromeColor/preview，保留原主题。 |
| C22 | [src/App.jsx](../src/App.jsx) | 改 | 增加新 CSS 的导入，保留原有基础与共享样式。 |
| C23 | [docs/风格切换与新增模板说明.md](../docs/风格切换与新增模板说明.md) | 改 | 补充新主题名称、特点和实际使用方法。 |
| C24 | [package.json](../package.json)、[pnpm-lock.yaml](../pnpm-lock.yaml)、[pnpm-workspace.yaml](../pnpm-workspace.yaml) | 缺少依赖时由 pnpm 读取 | 安装现有锁定依赖；主题任务通常不需要增加新依赖。 |
| C25 | [package.json](../package.json) 的 test 命令及 tests 目录 | 运行 | 运行原有自动测试，逐文件说明见第 7 节。 |
| C26 | [package.json](../package.json) 的 build 命令与 [vite.config.js](../vite.config.js) | 运行 / 读取 | 生成网页构建产物，详见第 7 节。 |
| C27 | 第 8 节的启动文件和第 9 节的主题交互文件 | 运行并检查 | 在隔离数据中验证任务、甘特、说明、弹窗、主题来回切换和桌面控件。 |
| C28 | 发现问题的 CSS、资源或接入文件 | 按需改 | 修正后重新检查受影响环节。 |
| C29 | 源码、预览与验证说明 | 交付 | 说明已经接入的效果、通过的检查和未覆盖项；打安装包是另一个条件流程。 |

## 6. 前端完整的一层文件依赖清单

下表的右侧表示“左侧模块引用它们”，不表示右侧所有模块按显示顺序重新执行一次。共享依赖会复用，组件函数主要在渲染或事件触发时运行。
标准 React、ReactDOM、Tiptap 依赖由锁文件记录；它们属于第三方库，不是 skill 文件。

| 模块 | 直接引用的本项目文件 |
| --- | --- |
| [src/main.jsx](../src/main.jsx) | [src/App.jsx](../src/App.jsx) |
| [src/App.jsx](../src/App.jsx) | [src/ui.jsx](../src/ui.jsx)；[src/TaskViews.jsx](../src/TaskViews.jsx)；[src/Gantt.jsx](../src/Gantt.jsx)；[src/ProjectTree.jsx](../src/ProjectTree.jsx)；[src/DesktopWindow.jsx](../src/DesktopWindow.jsx)；[src/ChoiceInput.jsx](../src/ChoiceInput.jsx)；[src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx)；[src/themes/store.js](../src/themes/store.js)；[src/Records.jsx](../src/Records.jsx)；[src/model.js](../src/model.js) |
| [src/ui.jsx](../src/ui.jsx) | [src/model.js](../src/model.js)；[src/DesktopWindow.jsx](../src/DesktopWindow.jsx)；[src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx) |
| [src/TaskViews.jsx](../src/TaskViews.jsx) | [src/model.js](../src/model.js)；[src/ui.jsx](../src/ui.jsx)；[src/ChoiceInput.jsx](../src/ChoiceInput.jsx) |
| [src/Gantt.jsx](../src/Gantt.jsx) | [src/model.js](../src/model.js)；[src/ui.jsx](../src/ui.jsx)；[src/ChoiceInput.jsx](../src/ChoiceInput.jsx) |
| [src/ProjectTree.jsx](../src/ProjectTree.jsx) | [src/ui.jsx](../src/ui.jsx) |
| [src/DesktopWindow.jsx](../src/DesktopWindow.jsx) | [src/desktop-window.css](../src/desktop-window.css) |
| [src/ChoiceInput.jsx](../src/ChoiceInput.jsx) | 无其他本项目文件依赖 |
| [src/Records.jsx](../src/Records.jsx) | [src/ui.jsx](../src/ui.jsx)；[src/DataDirectory.jsx](../src/DataDirectory.jsx)；[src/ChoiceInput.jsx](../src/ChoiceInput.jsx)；[src/backup-export.js](../src/backup-export.js)；[src/note-data.js](../src/note-data.js)；[src/color-palette.css](../src/color-palette.css)；[src/model.js](../src/model.js)；[src/project-data.js](../src/project-data.js) |
| [src/DataDirectory.jsx](../src/DataDirectory.jsx) | [src/ui.jsx](../src/ui.jsx)；[src/data-directory.css](../src/data-directory.css) |
| [src/backup-export.js](../src/backup-export.js) | [src/note-data.js](../src/note-data.js) |
| [src/Notes.jsx](../src/Notes.jsx) | [src/ui.jsx](../src/ui.jsx)；[src/ColorPalette.jsx](../src/ColorPalette.jsx) |
| [src/ColorPalette.jsx](../src/ColorPalette.jsx) | [src/color-palette.css](../src/color-palette.css) |
| [src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx) | [src/DesktopWindow.jsx](../src/DesktopWindow.jsx)；[src/themes/registry.js](../src/themes/registry.js)；[src/themes/schema.js](../src/themes/schema.js)；[src/themes/store.js](../src/themes/store.js) |
| [src/themes/store.js](../src/themes/store.js) | [src/themes/registry.js](../src/themes/registry.js)；[src/themes/schema.js](../src/themes/schema.js) |
| [src/themes/registry.js](../src/themes/registry.js) | 无其他本项目文件依赖 |
| [src/themes/schema.js](../src/themes/schema.js) | 无其他本项目文件依赖 |
| [src/model.js](../src/model.js) | 无其他本项目文件依赖 |
| [src/note-data.js](../src/note-data.js) | 无其他本项目文件依赖 |
| [src/project-data.js](../src/project-data.js) | 无其他本项目文件依赖 |

### CSS 主导入顺序

App.jsx 中当前明确写出的样式导入顺序：

1. [src/styles.css](../src/styles.css)
2. [src/revision1.css](../src/revision1.css)
3. [src/revision2.css](../src/revision2.css)
4. [src/revision3.css](../src/revision3.css)
5. [src/phantom-theme.css](../src/phantom-theme.css)
6. [src/themes/theme-ui.css](../src/themes/theme-ui.css)
7. [src/themes/custom-theme.css](../src/themes/custom-theme.css)
8. [src/themes/warhammer-theme.css](../src/themes/warhammer-theme.css)

另外，desktop-window.css、data-directory.css、color-palette.css 由上表相应组件导入。
CSS 最终效果还受选择器范围、优先级、继承和构建处理影响，不能把“文件排在后面”理解为可以覆盖所有规则。

战锤样式通过 URL 引用以下资源：

- [src/themes/assets/gothic-tracery.svg](../src/themes/assets/gothic-tracery.svg)：哥特纹理。
- [src/themes/assets/imperial-seal.png](../src/themes/assets/imperial-seal.png)：徽章装饰。
- [src/themes/assets/copper-frame.png](../src/themes/assets/copper-frame.png)：连续边框。
- [src/themes/assets/copper-leaf-corner.png](../src/themes/assets/copper-leaf-corner.png)：四角花纹。
- [src/themes/assets/copper-leaf-crest.png](../src/themes/assets/copper-leaf-crest.png)：四边中央花纹。

这些图片是加载资源，不执行脚本；请求时间由浏览器是否需要绘制、缓存等情况决定。

### 情况说明的按需加载

App.jsx 使用 lazy(() => import('./Notes.jsx'))。首次显示说明界面时才加载对应模块：
App 的说明视图 → Notes.jsx → Tiptap 编辑器依赖 / ui.jsx / ColorPalette.jsx → 颜色菜单与正文。
生产构建会形成按需加载代码块，文件名含构建生成的摘要，不能固定写成某个永不变化的文件名。

## 7. 测试与网页构建顺序

### 7.1 pnpm test

1. pnpm 读取 [package.json](../package.json) 的 test 命令。
2. 执行 Node 测试运行器，匹配 tests 目录中的 .test.mjs 文件。
3. 测试运行器加载下表文件；它们没有“必须上一文件结束才下一文件开始”的业务依赖，不应把表格顺序当成保证的执行顺序。
4. 各文件运行自己的测试和断言，输出通过/失败。

| 测试文件 | 加载或启动的项目文件 | 验证内容 |
| --- | --- | --- |
| [tests/backup-export.test.mjs](../tests/backup-export.test.mjs) | [src/backup-export.js](../src/backup-export.js) → [src/note-data.js](../src/note-data.js) | 备份选择位置、取消/失败处理和只保留当前说明；测试通过替身对象模拟相关环境。 |
| [tests/data-location.test.mjs](../tests/data-location.test.mjs) | [data-location.mjs](../data-location.mjs)，并启动 [server.mjs](../server.mjs) | 数据目录迁移、失败处理、重启后保存。 |
| [tests/desktop-server.test.mjs](../tests/desktop-server.test.mjs) | 启动 [server.mjs](../server.mjs) | 空白初始化、独立端口、数据隔离、重启。它不等同于打开完整 Electron 窗口。 |
| [tests/note-storage.test.mjs](../tests/note-storage.test.mjs) | Node SQLite 创建隔离样本，并启动 [server.mjs](../server.mjs) | 说明迁移、恢复和重复启动。 |
| [tests/themes.test.mjs](../tests/themes.test.mjs) | [src/themes/schema.js](../src/themes/schema.js)、[src/themes/registry.js](../src/themes/registry.js) | 注册标识、合法模板、不合法字段与颜色、对比度。 |
| [tests/workbench.test.mjs](../tests/workbench.test.mjs) | [src/model.js](../src/model.js)，并启动 [server.mjs](../server.mjs) | 日期进度、旧数据升级、项目层级、保存与删除等。 |

涉及服务的测试还会间接使用 server.mjs 的依赖，见第 8 节。当前共有 6 个测试文件、11 个测试项。
浏览器里的主题外观、点击命中区域和视觉满意度，不能仅靠这些测试判定。

### 7.2 pnpm build

| 编号 | 文件 / 工具 | 动作与输出 |
| --- | --- | --- |
| P1 | [package.json](../package.json) | pnpm 读取 build 命令，启动 Vite。 |
| P2 | [vite.config.js](../vite.config.js) | Vite 加载配置。当前配置主要包含开发服务 API 转发地址。 |
| P3 | [index.html](../index.html) | Vite 读取 HTML 入口，找到 src/main.jsx 的模块引用。 |
| P4 | [src/main.jsx](../src/main.jsx) → [src/App.jsx](../src/App.jsx) | Vite 分析前端模块依赖；使用第 6 节文件图处理 JSX、JavaScript 和 CSS。 |
| P5 | 主题图片和其他被引用资源 | 构建工具复制或转换引用，生成带摘要的资源地址。 |
| P6 | 构建后产生：dist/index.html、dist/assets 下的 JS/CSS/图片 | 写入可由后端提供给浏览器的构建产物。 |
| P7 | 构建报告 | 构建成功后才能按生产网页模式启动。构建读取源码并转换它们，不等同于执行一次真实用户操作。 |

## 8. 网页启动、后端与页面初始化

### 8.1 三个启动入口的关系

| 用户入口 | 文件顺序 | 区别 |
| --- | --- | --- |
| 双击网页启动脚本 | [启动网页端.cmd](../启动网页端.cmd) → [launch.mjs](../launch.mjs) → 必要时启动 [server.mjs](../server.mjs) | 检查 Node，识别本目录已有服务，后台启动并打开浏览器。 |
| pnpm open | [package.json](../package.json) → [launch.mjs](../launch.mjs) → 必要时启动 [server.mjs](../server.mjs) | 与上一行复用同一个启动模块。 |
| pnpm start | [package.json](../package.json) → [server.mjs](../server.mjs) | 直接在当前终端运行后端；不经过 launch，也不自动打开浏览器。 |
| pnpm dev | [package.json](../package.json) → Vite → [vite.config.js](../vite.config.js) | 开发模式按需处理源码；后端另行启动。当前开发代理指向本机 4318 端口。 |

### 8.2 launch.mjs 的顺序

1. 根据自身文件位置取得仓库根目录，读取 PORT（默认 4318）。
2. 请求该端口的 /api/info，判断是否为当前源码目录的服务。
3. 若已就绪，跳过后端创建。
4. 若未就绪，检查构建后的 dist/index.html 是否存在。
5. 新建或追加 server.log、server-error.log，并启动 server.mjs。
6. 写入 server.pid，轮询等待服务就绪。
7. 输出地址；没有 --no-browser 时调用系统浏览器打开。
8. 失败则提示检查构建、端口和日志。

server.log、server-error.log、server.pid 都是运行产物，不是 skill 文件，也不进入源码归档。

### 8.3 server.mjs 的本项目依赖

| 文件 | 后端何时使用 |
| --- | --- |
| [src/model.js](../src/model.js) | 日期、任务、项目只读状态、种子数据和旧数据升级。 |
| [src/note-data.js](../src/note-data.js) | 整理为每个项目当前说明。 |
| [server-validation.mjs](../server-validation.mjs) | 保存/恢复说明时验证富文本内容。 |
| [src/project-data.js](../src/project-data.js) | 确定项目分支和删除相关数据。 |
| [project-backups.mjs](../project-backups.mjs) | 列出现有备份、删除项目时清理相关备份内容；其自身还引用 project-data.js。 |
| [data-location.mjs](../data-location.mjs) | 打开 SQLite 保存位置，处理数据目录配置和迁移。它调用 Node 内置 node:sqlite。 |
| [folder-picker.mjs](../folder-picker.mjs) | 收到选择文件夹请求时使用系统对话框；模块被导入不表示启动时立即弹窗。 |

后端启动的因果顺序：

1. 导入以上依赖和 Node 内置模块。
2. 计算默认数据目录与目录配置文件位置。
3. 调用 openStorage，取得数据库连接与实际目录。
4. 建立/检查 workspace 表，仅在没有状态时初始化。
5. 对已有状态执行必要的升级与当前说明整理。
6. 建立 HTTP 请求处理器，监听本机端口。
7. 收到网页请求时返回构建文件；收到 /api/state 时返回状态；收到 /api/mutate 时处理业务更改。

主题切换不需要请求 /api/mutate。业务编辑和主题操作可能在时间上交错，不能仅根据日志发生时间认定切换写了项目数据。

### 8.4 前端初始化

生产网页由 server.mjs 提供 dist/index.html 与生成的 JS/CSS；浏览器不直接解析 JSX 源文件。
以下按源码解释生成代码的行为：

1. index.html 的模块入口 → main.jsx → App.jsx 及第 6 节依赖。
2. App.jsx 在创建 React 根之前调用 store.initializeAppearance()。
3. store.readPreference() 读取 localStorage 中的 workbench-appearance-v1。
4. 无偏好时使用注册表默认主题；当前默认是 phantom。
5. 有偏好时解析配置，对已保存的自定义模板调用 schema.validateTemplate，过滤无效条目；选中项无效时回退。
6. store.applyAppearance() 应用根类、主题属性和颜色变量。
7. initializeAppearance 注册浏览器 storage 事件监听。
8. App.jsx 调用 createRoot(...).render(...)，渲染 DesktopWindow、App 和独立 ThemeSettings。
9. App 的 effect 请求 /api/state，取得项目状态。
10. App 按当前项目和视图显示对应组件；首次打开说明视图时再加载 Notes。
11. 当项目、视图或就绪状态变化时，App 的 effect 调用 animatePageEntry；它检查当前主题动效和系统减少动态效果偏好。

## 9. 主题面板的完整交互调用路径

### 9.1 打开与关闭面板

| 编号 | 文件 / 函数 | 动作 |
| --- | --- | --- |
| U1 | [src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx)：ThemeButton | 点击后派发 workbench:open-appearance 事件。 |
| U2 | 同文件：ThemeSettings 的 open | 记录当前焦点、输入选择范围和可编辑正文的选区。 |
| U3 | 同文件：dialog.showModal() | 显示风格面板，聚焦当前选中主题。 |
| U4 | [src/themes/store.js](../src/themes/store.js)：getThemes / getSnapshot | 提供内置主题、自定义主题和当前选择；面板生成卡片。 |
| U5 | [src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx)：close | 关闭弹窗，尝试恢复仍存在的输入焦点和选区。 |

这些函数位于已加载的模块中。打开面板不等于重新读取 skill 的 MD 文件。

### 9.2 选择已有主题

| 编号 | 文件 / 函数 | 动作 |
| --- | --- | --- |
| T1 | [src/themes/ThemeSettings.jsx](../src/themes/ThemeSettings.jsx)：卡片 onClick | 调用 setTheme(theme.id)。 |
| T2 | [src/themes/store.js](../src/themes/store.js)：setTheme | 使用 getThemes 验证该 ID 是否存在；不存在则报错。 |
| T3 | 同文件：publish | 更新内存 snapshot，尝试把偏好写入 localStorage。 |
| T4 | 同文件：applyAppearance | 根据 getActiveTheme 取得当前主题，执行下面的外观更新清单。 |
| T5 | 同文件：listeners | 通知订阅者更新；ThemeSettings 和 ThemeButton 更新选中状态及显示名称。 |
| T6 | 已加载的基础 CSS / 对应主题 CSS | 浏览器按新的根类和变量重算外观。 |

applyAppearance 当前的实际工作顺序：

1. 获取 document.documentElement 与当前主题。
2. 遍历注册表 rootClass，打开当前根类、清除其他内置主题根类。
3. 设置或移除 theme-custom 类。
4. 写入 data-theme、data-theme-base、data-theme-motion。
5. 对 8 项配色变量进行设置或清理。
6. 自定义主题计算强调色上的文字颜色；内置主题清理该变量。
7. 更新页面 theme-color 元信息。
8. 更新内嵌 SVG favicon。
9. 取消仍在运行的页面进入动画，清空相应集合。

切换不是每次重新导入 CSS 文件。进入某个页面的动画由 App 的页面变化 effect 另外触发。

### 9.3 导入自定义 JSON

1. ThemeSettings.jsx 的导入按钮打开隐藏的文件选择控件。
2. input 的 onChange 取得文件，调用 chooseFile(file)。
3. chooseFile 检查文件是否超过 MAX_TEMPLATE_BYTES。
4. file.text() 读取文件内容；随后调用 store.importTheme(text)。
5. store.importTheme 调用 schema.parseTemplate(text, builtinIds)。
6. 执行第 4 节 V8～V10 相同的校验。
7. 检查同 ID 是否已存在；新 ID 且模板已达 20 个时拒绝。
8. 同 ID 替换对应自定义模板；新 ID 追加条目。
9. 调用 publish，并立即选择导入主题。
10. publish 保存偏好、应用外观、通知卡片列表。
11. 成功时 chooseFile 显示提示；异常时显示错误。
12. 文件 input 的值被重置，便于以后再次选择同一个文件。

此处直接调用应用 schema，不会运行命令行 validate-template.mjs。

### 9.4 移除自定义模板

1. ThemeSettings.jsx 的移除按钮调用 store.removeTheme(id)。
2. store 验证该 ID 属于自定义模板；否则返回。
3. 从 customThemes 移除条目。
4. 若移除的是当前主题，将 themeId 切到 FALLBACK_THEME_ID（当前 classic）。
5. 调用 publish，保存和应用结果，通知面板更新。
6. ThemeSettings 显示已移除提示。

它不删除用户项目，不删除源码中的内置 CSS。

### 9.5 下载示例

1. ThemeSettings.jsx 调用 downloadExample()。
2. 使用从 registry.js 导入的 EXAMPLE_TEMPLATE。
3. JSON.stringify → Blob → Object URL。
4. 创建下载链接，文件名为“风格模板_雾蓝.json”，触发下载。
5. 稍后释放 Object URL。

**运行时不会去读取 docs/风格模板_雾蓝.json。** 文档目录文件供人和模型参考；下载按钮的数据源是 registry.js。修改示例时应注意两者保持一致。

### 9.6 刷新与其他窗口的偏好变化

- 刷新：重新进入第 8.4 节初始化，重新读取本机偏好。
- storage 事件：store 发现相关键变化 → readPreference → publish(..., false) → applyAppearance → 通知订阅者；false 表示不再次写回偏好。
- 存储不可写：外观可在当前会话生效，同时显示无法记住选择的警告。
- 这些流程由应用执行，不需要再次调用 skill。

## 10. 桌面构建与运行：仅在任务要求时进入

这不是 A/B/C 每次都要经过的步骤，以下供了解源码接入后如何形成桌面程序。

### 10.1 构建文件顺序

| 编号 | 文件 / 工具 | 动作与产物 |
| --- | --- | --- |
| D1 | [package.json](../package.json)、[pnpm-lock.yaml](../pnpm-lock.yaml)、[pnpm-workspace.yaml](../pnpm-workspace.yaml) | 准备根目录网页依赖。 |
| D2 | [desktop/package.json](../desktop/package.json)、[desktop/pnpm-lock.yaml](../desktop/pnpm-lock.yaml)、[desktop/pnpm-workspace.yaml](../desktop/pnpm-workspace.yaml) | 准备 Electron、electron-builder、esbuild 等构建依赖。 |
| D3 | 安装依赖后出现的 Electron install.js | 按 desktop/README 的步骤准备 Electron 二进制文件。 |
| D4 | [desktop/setup-build-tools.mjs](../desktop/setup-build-tools.mjs) | 准备固定版本 Node 与 rcedit，检查摘要；支持离线文件参数。 |
| D5 | [desktop/assets/node-LICENSE.txt](../desktop/assets/node-LICENSE.txt) | 正常联网准备分支读取这份许可证；离线 Node 分支从指定目录读取 LICENSE。 |
| D6 | 生成的 desktop/runtime 与 desktop/tools | 存放 Node 运行库和构建时使用的 rcedit，不纳入源码备份。 |
| D7 | [desktop/package.json](../desktop/package.json)：pack → [desktop/prepare.mjs](../desktop/prepare.mjs) | 先运行构建准备脚本。 |
| D8 | [desktop/prepare.mjs](../desktop/prepare.mjs) → Vite | 读取根目录前端入口和依赖，构建到 desktop/app/web。 |
| D9 | 同脚本 → esbuild → [server.mjs](../server.mjs) | 打包后端及本项目依赖到 desktop/app/backend/server.mjs，并固定新工作区空白初始化配置。 |
| D10 | [desktop/main.cjs](../desktop/main.cjs)、[desktop/preload.cjs](../desktop/preload.cjs)、[desktop/assets/icon.png](../desktop/assets/icon.png) | 由 prepare 复制进 desktop/app，尚未运行桌面主进程。 |
| D11 | [desktop/prepare.mjs](../desktop/prepare.mjs) | 生成 app/package.json，收集依赖许可到 THIRD-PARTY-NOTICES.txt，并检查运行库存在。 |
| D12 | [desktop/electron-builder.json](../desktop/electron-builder.json) | electron-builder 读取文件白名单、目标平台、图标、版本和安装器配置。 |
| D13 | [desktop/after-pack.cjs](../desktop/after-pack.cjs) 与生成的 rcedit-x64.exe | 构建钩子修改应用可执行文件的图标和版本资源。 |
| D14 | electron-builder / NSIS | 生成 releases 下的安装包。资源包含 runtime/node.exe 和 LICENSE。 |

### 10.2 桌面应用运行顺序

1. 安装后的 Electron 可执行程序读取应用 package.json，找到 main.cjs。
2. main.cjs 注册 workbench 协议，设置用户配置位置、单实例锁和事件处理。
3. Electron 就绪后，main.cjs 调用 startBackend。
4. 用随包 runtime/node.exe 启动打包后的 backend/server.mjs，后端申请随机本机端口。
5. 后端初始化数据并通过 IPC 报告端口，main.cjs 保存后端地址。
6. main.cjs 设置 workbench 协议处理器，创建居中 16:9 的无系统标题栏窗口。
7. 窗口加载 preload.cjs，向页面暴露受限的 desktopWorkbench 接口。
8. 窗口访问 workbench://app/，main.cjs 返回 app/web/index.html 和构建资源。
9. 前端执行第 8.4 节同一套初始化与主题逻辑。
10. 页面 API 请求由 main.cjs 转发至本机后端；主题偏好仍由前端 store 管理。

### 10.3 桌面关闭调用链

DesktopWindow.jsx 的关闭按钮 → preload.cjs 的 closeWindow → main.cjs 接收关闭请求 → 向页面发送 before-close → App.jsx 等待说明保存和业务队列，并处理未提交表单 → preload.cjs 回复结果 → main.cjs 等待必要操作结束、停止后端、销毁窗口。

如果页面拒绝关闭或保存失败，正常关闭链不会继续销毁窗口。这属于应用功能，风格技能只需确保按钮没有被样式遮挡。

## 11. 源码归档与校验：仅手动调用

| 编号 | 文件 | 动作与输出 |
| --- | --- | --- |
| Z1 | [package.json](../package.json)：backup:source | 启动备份脚本。 |
| Z2 | [scripts/backup-source.mjs](../scripts/backup-source.mjs) | 取得归档输出路径，准备文件和清单。 |
| Z3 | [scripts/source-files.mjs](../scripts/source-files.mjs) | 根据源码白名单枚举文件，排除数据、依赖、运行库、构建产物等。 |
| Z4 | 白名单内的源码、说明和资源 | backup-source 读取字节，为每个文件计算 SHA256 和大小。MD 在此作为普通文件打包，不作为指令执行。 |
| Z5 | [scripts/backup-source.mjs](../scripts/backup-source.mjs) | 生成 ZIP；包内写入 SOURCE_MANIFEST.json，包外写入同名 .sha256。 |
| Z6 | 系统解压工具 | 用户解压归档，得到包含清单的源码目录。 |
| Z7 | [scripts/verify-source.mjs](../scripts/verify-source.mjs) | 读取解压目录的 SOURCE_MANIFEST.json，验证路径、大小和逐文件 SHA256。 |
| Z8 | [scripts/source-files.mjs](../scripts/source-files.mjs) | 校验器再次枚举当前源码集合，检查是否增加或缺少源码文件。 |
| Z9 | [scripts/verify-source.mjs](../scripts/verify-source.mjs) | 输出通过或抛出错误；不会自动安装依赖或启动应用。 |

这套脚本不会在模型挑选 skill 或切换界面主题时自动运行。它也不会导出项目数据库。

## 12. 哪些文件不会被自动执行

- Markdown：需要模型或人阅读，不会因打开一个目录而自动运行其中的命令。
- openai.yaml / package.json / electron-builder.json：由相应宿主或工具读取配置，本身没有“从第一行运行到最后一行”的脚本语义。
- CSS：由浏览器应用样式；不会运行后端保存逻辑。
- JSON 配色：作为数据读取，校验器拒绝额外脚本/CSS 字段。
- PNG/SVG：这里作为视觉资源使用。
- docs 下的 PRD、使用说明、设计演进与既有流程文档：提供背景和操作说明，A/B/C 不必每次全部读取。
- .gitignore / .gitattributes：由 Git 等相关工具处理；技能执行时不承担任务调度作用。
- 未生成的 dist、desktop/app、runtime、tools 和 node_modules：是构建或安装产物，源码备份中不存在这些目录是预期结果。

本文讲的是这份项目的文件关系。其他平台如何发现技能，仍由其宿主配置决定；此仓库没有定义所有平台通用的技能扫描程序。
