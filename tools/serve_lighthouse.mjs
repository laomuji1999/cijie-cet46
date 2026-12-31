// Lighthouse CI 专用本地服务：固定本机端口，避免与日常预览端口冲突。
process.env.HOST = '127.0.0.1';
process.env.PORT = '4179';
await import('../server.mjs');
