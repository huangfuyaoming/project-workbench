# 可导入配色 JSON

权威来源：仓库 `src/themes/schema.js` 和 `src/themes/registry.js`。先读当前代码，避免本文与后续版本变化脱节。
可从 `docs/风格模板_雾蓝.json` 复制一个完整实例。

## 当前 schemaVersion 1

顶层仅允许以下字段，且需全部提供：

| 字段 | 约束 |
| --- | --- |
| schemaVersion | 数字 1 |
| id | custom- 开头，后跟 1～32 位小写字母、数字或短横线，第一位为字母/数字；不要复用其他模板 ID |
| name | 去两侧空白后 1～24 个字符 |
| description | 字符串，最多 100 字符 |
| base | classic 或 phantom；warhammer 不是可导入的 base |
| motion | none、gentle 或 snappy |
| colors | 恰好 8 个颜色字段，全部六位 #RRGGBB |

8 色：accent、background、surface、text、muted、border、sidebar、sidebarText。
禁止增加 gradient、css、assets、script 等字段；也不能在色号字段写 linear-gradient。

以下颜色组合均需达到 4.5:1：
text/surface、text/background、muted/surface、sidebarText/sidebar、accent/surface。
浅亮色可用于边线；若将它用作 accent 导致强调文字对比度不足，要调整强调色，不能绕过校验。
文件为 UTF-8 JSON，最多 20KB；应用最多保留 20 个自定义模板。
当前模板不改变语义状态色、危险操作色或用户在说明中设置的文字颜色。

## 校验与交付

在仓库根目录：

```text
node skills/workbench-theme-designer/scripts/validate-template.mjs path/to/template.json
```

脚本引用真实应用校验器，不复写另一套规则。若 skill 被安装到别处，可加第二个参数指定本次仓库：

```text
node path/to/skill/scripts/validate-template.mjs path/to/template.json path/to/repository
```

交付 JSON、通过/失败结果，以及“界面风格 → 风格模板 → 导入风格文件”步骤。
原 ID 再次导入会更新原模板；不同风格用新 ID。
如果用户需要渐变或全新形状，解释需完整 CSS 主题，并按用户授权范围处理，不自动扩大为源码改造。
