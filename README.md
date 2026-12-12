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
npm run lint
npm run build
npm run preview
```

阶段一仅提供当前页面内的即时问答；刷新页面后，临时对话记录会清空。每次请求只发送当前问题，不包含历史记录。
