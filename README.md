# Yan AI 学习教练（Java 前端）

独立的 React + TypeScript + Vite 前端项目，对接 `yan-ai-agent` Spring Boot 后端。前端不保存模型密钥，也不与 Python 版共用源码或环境配置。

## 本地运行

1. 启动 Java 后端（默认端口 `8123`，应用 context path 为 `/api`）。
2. 复制 `.env.example` 为 `.env.local`，按需修改 `API_PROXY_TARGET`。
3. 安装并启动前端：

```bash
npm install
npm run dev
```

Vite 使用独立端口 `5174`，并将 `/api` 请求代理到 Spring Boot。浏览器端的 `VITE_API_BASE_URL` 默认为 `/api`。

## 常用命令

```bash
npm run dev
npm test
npm run lint
npm run build
npm run preview
```

`npm test` 使用 Node.js 24 的内置测试运行器和模拟流，覆盖分块、协议错误、取消及请求隔离，不需要启动后端或调用模型。

## 阶段二 · 流式问答

- Enter 发送，Shift + Enter 换行。中文输入法确认候选字时不会发送。对话仅保存在当前页面，刷新后清空。每次请求只发送当前问题。
- 回答逐步显示。向上滚动可暂停自动跟随，回到底部后恢复。点击「停止生成」保留已显示的内容。最近一次回答停止或失败后可点击「重试」，重新发送同一问题并替换该次回答。
- 回答支持 Markdown、GFM 表格及带语言标记的代码高亮。原始 HTML 和图片不会渲染，仅允许 HTTP(S) 链接。

浏览器通过 `fetch` 向 `POST /api/v1/chat/stream` 发送 JSON `{"message":"问题"}`，请求头 `Accept` 包含 `text/event-stream` 和 `application/problem+json`。代理应关闭 SSE 响应缓冲，确保增量及时送达。

HTTP 非成功响应按 ProblemDetail 读取 `detail`、`requestId` 和 `code`。成功流按 UTF-8 解码并按 SSE 空行分帧，依次接收 `message_start`（`requestId`）、`message_delta`（`content`）和 `message_completed`（`finishReason` 为 `stop`）。`message_error` 携带错误信息并终止本次回答。缺少结束事件的断流会提示回答不完整。
