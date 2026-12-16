# Merry Shipmas — Build Break 改造说明

全家福礼盒定制器（Family Portrait Gift Box Configurator）原本是单文件静态页：选场景、配四种口味份数、填收礼人与贺卡、生成下单文本。Build Break 改造在不改变原有交互的前提下，给它补上「能存下来」和「坏了能看见」两条线。

## Build：用 Convex 把配置与留言存下来

- Convex 部署：`https://scintillating-corgi-996.convex.cloud`（已填入 `index.html` 的 `window.GIFTBOX_CONFIG.convexUrl`）。
- `convex/schema.ts` 定义两张表：
  - `configurations`：每一次生成的下单配置，含 `scene`、`items`（口味名 / 份数 / 单价）、`recipient`、`greeting`、`total`、`createdAt`，按 `createdAt` 建索引。
  - `messages`：贺卡留言墙，含可选的 `configurationId`、`author`、`body`、`createdAt`，按配置与创建时间建索引。
- `convex/giftbox.ts` 提供四个函数：

  | 函数 | 类型 | 作用 |
  | --- | --- | --- |
  | `saveConfiguration` | mutation | 校验并保存一份礼盒配置，返回配置 id |
  | `listConfigurations` | query | 按时间倒序读取最近的配置（默认 20 条，上限 50） |
  | `addMessage` | mutation | 新增一条留言，可关联到某份配置 |
  | `listMessages` | query | 读取留言（可按配置过滤），按时间正序返回 |

- `convex-client.js` 是浏览器端客户端：通过 Convex HTTP API（`/api/mutation`、`/api/query`）调用上面四个函数，挂在 `window.GiftBoxConvex` 上，静态托管无需构建步骤。
- `index.html` 点击「生成下单信息」时，除原有的复制下单文本与弹窗外，还会把当前配置写入 Convex；贺卡内容非空时，再以收礼人为作者写入一条关联留言。保存失败不阻断原有下单流程，只上报 Sentry。

## Break：用 Sentry 看见它怎么坏

- Sentry DSN 已填入 `index.html` 的 `window.GIFTBOX_CONFIG.sentryDsn`，页面通过 Sentry Browser CDN 初始化（`tracesSampleRate: 0.2`）。
- `convex-client.js` 捕获到 Convex 请求失败时，会先 `Sentry.captureException(error)` 再抛出，方便在 Sentry 里看到后端不可用、校验失败等问题。
- 验证方法：在浏览器控制台执行 `Sentry.captureException(new Error("Build Break test"))`，然后到 Sentry 项目里确认收到该事件。

## 本地运行与部署

```bash
npm install
npx convex dev      # 首次运行会生成 convex/_generated，并把 schema 与函数推到开发部署
npm run serve       # 本地预览静态页
npx convex deploy   # 把函数发布到生产部署（scintillating-corgi-996）
```

说明：`convex/_generated/` 由 `convex dev` 自动生成，不要手写；`giftbox.ts` 里 `from "./_generated/server"` 的导入依赖它。前端通过 HTTP API 调用函数，因此 GitHub Pages 上的静态页不需要打包 Convex SDK。

## 验证清单

1. 打开页面，选场景与口味、填写收礼人和贺卡，点击「生成下单信息」。
2. 在 Convex 控制台的 Data 页确认 `configurations` 新增一行，`messages` 新增关联留言。
3. 在控制台执行 `await GiftBoxConvex.listConfigurations(5)` 与 `await GiftBoxConvex.listMessages({})`，能读回刚保存的数据。
4. 按上面 Break 的方法触发一条测试异常，确认 Sentry 收到事件。

## 文件清单

- `index.html`：原定制器页面，新增 Convex URL、Sentry DSN 与保存挂接。
- `convex/schema.ts`：`configurations` / `messages` 数据模型。
- `convex/giftbox.ts`：四个 Convex 函数。
- `convex-client.js`：浏览器端 Convex HTTP 客户端。
- `package.json`：`convex`、`@sentry/browser` 依赖与 `dev` / `deploy` / `serve` 脚本。
- `hackathon.md`：本说明。
