# genshin-web-v3 重构方案

## 一、现状核对

- 框架：Vue 3.3.4 + Quasar 2.12.3 + Vite（@quasar/app-vite 1.0）。已经是 Vue 3，缺的是 TypeScript 与 Composition API 写法，不需要升级框架。
- 组件：9 个 `.vue`，约 3190 行。其中 8 个是 Options API（data / methods / mounted），`IndexPage`、`item_selector`、`area_selector`、`popup_window` 混用了只返回 ref 的 `setup()`；只有 `level_switch.vue` 用 `<script setup>`。
- 脚本：约 2884 行 `.js`。大头是 `api/client.js` 803 行、`api/layer.js` 307 行、`api/url_target.js` 261 行、`api/map.js` 207 行。
- 样式：全局 scss 约 1500 行（`selector.scss` 969、`map.scss` 403），组件内 `<style>` 块 5 处。
- 工具链：ESLint 8.10 + `.eslintrc.js` + Prettier 3；无 TypeScript、无 vue-tsc。
- 测试：无。`test` 脚本是占位符。
- 状态：存在 `dist` 与 `.env.local`，是运行中的项目。当前分支 `master`，工作区干净。

## 二、已定决策

1. ESLint 改用独立 flat config。新增 `eslint.config.mjs` 使用 `@antfu/eslint-config`，同时关闭 Quasar 内置的 eslint 段。依据：antfu v3 要求 ESLint 9.5+ 且只支持 flat config，与 Quasar 内置的 eslintrc 集成属于两套体系，并存会长期冲突。
2. 移除 Prettier。antfu 自带格式化，默认风格（单引号、无分号、尾逗号、import 排序）与当前 Prettier 冲突，两套并存会互相覆盖。
3. 类型迁移渐进推进。先 `allowJs` 加宽松检查，`api` / `service` 层优先，再逐文件收紧，不直接开 strict。
4. 每个阶段以 `pnpm build` 为验收门槛，关键交互手动冒烟。项目无测试，这是唯一可靠的回归防线。
5. 全程不改 git 暂存与提交。

## 三、分阶段执行

### 阶段 1 工具链底座

- 依赖：eslint 升到 9.5+，新增 `@antfu/eslint-config`、`typescript`、`vue-tsc`、`@types/leaflet`；移除 `prettier`、`eslint-plugin-prettier`、`eslint-config-prettier`、`eslint-plugin-vue`（antfu 已内置 Vue 支持）。
- 配置：新建 `eslint.config.mjs`、`tsconfig.json`（承接 `jsconfig.json` 的全部 paths 别名）；`quasar.config.js` 中关闭 `eslint` 段；删除 `.eslintrc.js` 与 `.eslintignore`。
- 脚本：`lint` = `eslint .`，`lint:fix` = `eslint . --fix`，`typecheck` = `vue-tsc --noEmit`。
- 验收：`pnpm lint` 与 `pnpm build` 通过。
- 注意：此阶段会产生全仓格式改动，单独成组，不与逻辑改动混在一起，便于回退。

### 阶段 2 类型迁移

- 顺序：`src/api` → `src/service` → `src/boot` → `src/router` → `src/stores` → `src/i18n` → 组件。
- 大头：`client.js`、`layer.js`、`url_target.js` 多为 axios 返回结构与 Leaflet 对象。先用 interface 描述响应体，避免 any 扩散。
- Leaflet 无内置类型，用 `@types/leaflet`；`src/api/leaflet_markercluster/` 是仓库内的源码副本，保持 JS 不动，由 `allowJs` 放过。
- 验收：`pnpm typecheck` 与 `pnpm build` 通过。

### 阶段 3 组合式改造

- 8 个 Options API 组件迁为 `<script setup lang="ts">`。
- 对应关系：`data` → `ref` / `reactive`，`methods` → 普通函数，`computed` → `computed()`，`mounted` → `onMounted()`，`mapStores` → `useXxxStore()`。
- 模板与 DOM 结构保持不动，只改 script，缩小回归面。
- props 用 `defineProps` 泛型声明，emits 用 `defineEmits`，替换 `level_switch.vue` 中显式导入的 `defineProps` 宏。
- 验收：逐组件 build，并手动冒烟地图渲染、点位点击弹窗、地区与物品筛选。

### 阶段 4 hooks 拆分

- 把巨型组件内部的逻辑抽成 composable，统一放 `src/composables/`。
- 建议切分如下，命名可调：
  - `useMapLayer`：点位组增删、缓存复用、标记着色。来源 `IndexPage` 的 `switch_layergroup` / `refresh_layergroup` / `mark_count`。
  - `useMapPopup`：弹窗显隐与当前 layer。来源 `IndexPage`。
  - `useAreaSelection`：地区与子地区选择。来源 `area_selector`。
  - `useItemFilter`：物品筛选与图标映射。来源 `item_selector`。
  - `useSaveData`：存档读取与提交。来源 `save_dialogs`。
  - `useOverlay`：分层遮罩配置与渲染。来源 `level_switch`。
- 组件之间原有的 props / emits 通信保持原样，只抽组件内部逻辑，不改变数据流。
- 验收：`pnpm typecheck`、`pnpm build` 与关键交互冒烟。

### 阶段 5 样式优化

- 全局 scss 按组件归属收敛：`selector.scss` 969 行拆到对应组件的 scoped style 或独立 scss，全局只留 reset 与主题变量。
- 颜色、间距、层级抽成 CSS 变量，统一放在 `quasar.variables.scss` 或新建 `variables.scss`。
- 清理组件内 5 处 style 块与全局样式的重复定义。
- 验收：`pnpm build` 通过，逐页视觉比对地图、选择器、弹窗、存档对话框。

## 四、风险与执行纪律

- 无测试是最大风险。每个阶段结束跑 build，关键交互手动冒烟，不跨阶段合并提交。
- 全仓格式改动单独成组，不与逻辑改动混在一起。
- 涉及 Leaflet 事件绑定、localStorage 键名、i18n 调用时保持原样，不顺便改。
- 当前代码未见 `$t` 或 `useI18n` 的实际调用。迁移时确认这一结论；若要全面切到 composition API，需在 `@intlify/vite-plugin-vue-i18n` 配置中开启 `compositionOnly: true`。
- 不改 git 暂存与提交。

## 五、工作量分布

| 阶段 | 主要对象 | 规模 | 风险 |
| --- | --- | --- | --- |
| 1 工具链底座 | 配置文件与全仓格式 | 配置约 5 个文件，格式改动全仓 | 中 |
| 2 类型迁移 | api / service 脚本 | 约 2884 行 | 中 |
| 3 组合式改造 | 8 个 Options API 组件 | 约 2600 行 | 高 |
| 4 hooks 拆分 | 3 个巨型组件 | 约 1700 行 | 高 |
| 5 样式优化 | 全局 scss 与组件 style | 约 1500 行 | 低 |

风险集中在阶段 3 与阶段 4，因为这两步直接改动运行逻辑且无测试保护。阶段 1 与阶段 5 相对独立，可作为开头和收尾的稳妥落点。
