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

聊天页面通过 `fetch` 向 `POST /api/v1/conversations/{id}/messages/stream` 发送 JSON。输入框左下角可选择概念讲解、循序辅导或模拟面试，例如 `{"message":"接口是什么","mode":"TUTOR"}`。选择“跟随默认”时省略 `mode`。新会话首发保存模式，已有会话通过 PATCH /api/v1/conversations/{id}/mode 立即保存，传 {"mode":null} 恢复默认。刷新或重启后按会话恢复。无会话的演示接口为 `POST /api/v1/chat/stream`。请求头 `Accept` 包含 `text/event-stream` 和 `application/problem+json`。代理应关闭 SSE 响应缓冲，确保增量及时送达。

首问先显示简短摘要，后台生成标题期间列表短暂轮询，手动改名优先。每次发送或重试立即回底；向上阅读时，重取历史和 Markdown 排版不会强制回底。

HTTP 非成功响应按 ProblemDetail 读取 `detail`、`requestId` 和 `code`。成功流按 UTF-8 解码并按 SSE 空行分帧，依次接收 `message_start`（`requestId`）、`message_delta`（`content`）和 `message_completed`（`finishReason` 为 `stop`）。`message_error` 携带错误信息并终止本次回答。缺少结束事件的断流会提示回答不完整。

体验教练模式时，可以分别新建三个会话，选择不同模式并发送同一个问题「在订单系统里，订单列表经常按用户 ID 查询，再按下单时间倒序排列。MySQL 索引该怎么设计？」概念讲解应先解释联合索引设计，循序辅导应先给一个容易验证的提示，模拟面试应先让你说自己的方案。实际回答措辞由模型生成。回答面试题后可在原会话继续追问，观察模型怎样利用刚才的答案。

## 阶段三 · 会话历史

- 点击「新建会话」只在前端切换到空白草稿，不会立即写入数据库；首次发送问题时才创建持久化会话，并自动选中该会话。
- 发送失败且会话创建失败时，问题会保留在输入框中，便于重试；取消草稿或切换已有会话不会产生空的会话历史记录。
- 会话行右侧的「⋯」菜单提供重命名和删除操作。删除前会提示 Spring AI 上下文无法恢复。业务会话标记为已删除，消息记录仍留在数据库。侧栏支持切换会话和分页加载。
- 普通 JSON 接口使用 `{ code, data, message }` 统一响应；HTTP 错误继续使用 `ProblemDetail`，读取 `detail`、`requestId` 和业务 `code`。SSE 保持独立事件格式。

## 阶段五 · RAG 个人资料库

- 页面右上角的「资料库」打开独立侧栏，可以创建知识库并上传 PDF、Markdown 或 TXT。前端只发送 multipart 文件；解析、切片、Embedding 和 pgvector 写入都在 Java 后端完成。
- 资料库支持选择「用于当前问答」。选中后，发送给会话接口的 JSON 会额外包含 `knowledgeBaseId`。清除输入框中的资料库标签可恢复普通问答。
- RAG 流在 `message_delta` 之前接收 `message_sources`。正文中的 `[资料1]` 等编号按本次检索顺序显示为可点击标签，点击查看文件名、页码、章节、相似度和引用片段。底部「查看来源」可切换所有检索片段，刷新会话后从消息 metadata 恢复。代码和无对应来源的编号保留原样。
- 当前后端提供本地资料的片段预览，不含原文件链接。若来源元数据提供 `sourceUrl`，前端仅支持 HTTP(S) 网页跳转，不从文件名或模型回答推断地址。
- 删除文档会同时请求后端清理文件、Chunk 元数据和 pgvector 向量。失败状态显示后端返回的安全原因。

「资料库」会在上传或删除请求结束后重新读取当前操作对应的知识库。已经显示为「正在处理」的文档会定期更新，直到处理结束；也可以手动刷新文档列表。

资料库浏览器回归使用模拟 API，不需要 Java 后端。启动前端后，用已安装 Playwright 和 Chromium 的 Python 运行 `python tests/knowledge_library_browser.py`。可用 `TEST_URL` 指定前端地址，或设置 `PLAYWRIGHT_CHANNEL=msedge` 使用本机 Edge。

## 阶段六 · 学习计划与学习记录

打开顶部「学习计划」即进入新建页，可手填任务或用 AI 生成可编辑草案；保存后再确认启用。查看已有计划时，可点击「新建计划」返回新建页。任务支持记录完成、延期和跳过，进度和历史由 Java API 返回。需要 Java 后端的 `session-postgres` profile 和 Flyway V7；仅生成草案依赖 Chat 模型。

在「学习周期」点选两个日期（含首尾，最多 90 天），同一天点两次可安排单日计划。7、14、30 天快捷选项默认从今天算起，也可以先点选起始日再选天数。点击年份或月份可快速切换，按 Esc 取消未完成的选择。鼠标移入日期框后，点击右侧的 × 可清空日期（触屏上直接显示）。清空周期不会删除任务安排。重新选择周期后，超出范围的任务会保留原日期并提示重选；延期只能选原安排次日至计划截止日。
