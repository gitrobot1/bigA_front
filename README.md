# BigA Front · 股市行情分析前台

Vue 3 + Vite + Element Plus，对接 **BigA Market API**（`http://127.0.0.1:8000`）。

## 前置条件

1. 启动后端（默认 `8000` 端口）
2. Swagger 文档：http://127.0.0.1:8000/api/doc

## 已对接接口

| 模块 | 接口 |
|------|------|
| 用户 | `POST /api/v1/users/register`、`POST /api/v1/users/login`、`GET /api/v1/users/me` |
| 行情 | `GET /api/v1/market/status`、`indices`、`quotes`、`search`；`POST /api/v1/market/refresh` |
| 自选 | `GET/POST /api/v1/watchlist`、`DELETE /api/v1/watchlist/{id}` |
| 提醒 | `GET/POST /api/v1/alerts`、`DELETE /api/v1/alerts/{id}`、`GET /api/v1/alerts/events` |

开发时 Vite 将 `/api` 代理到 `http://127.0.0.1:8000`。

## 页面

- `/login` — 注册 / 登录（OAuth2 表单，JWT Bearer）
- `/market` — 行情概览、指数、报价列表、手动刷新
- `/watchlist` — 自选 CRUD + 搜索标的
- `/alerts` — 涨跌提醒与触发记录

## 开发

```bash
npm install
npm run dev
```

默认账号可自行注册，或使用已注册账号登录。
