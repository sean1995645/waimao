# Heatnexis `/api/inquiry` 实时询盘推送配置指南

网站询盘接口 `/api/inquiry` 同时运行在 **Cloudflare Worker（生产环境 [worker/index.ts](../worker/index.ts)）** 与 **本地静态预览服务器（[scripts/serve-out.mjs](../scripts/serve-out.mjs)）**，核心调度逻辑位于 [worker/inquiry.mjs](../worker/inquiry.mjs)。

支持以下 **4 个独立通知通道**，可按需开启其中 1 个或多个：
- 若 **均未配置**，接口保持真实 **HTTP 503**（前端显示 **Prepare Inquiry** 与本地草稿/WhatsApp/邮箱导出）。
- 若 **至少配置 1 个通道**，前端自动切换为 **Send B2B Inquiry**，提交后会并发推送至已开启的所有通道，并在收到上游确认后返回真实 `200` 与 `HN-RFQ-YYYYMMDD-XXXX` 追踪编号。
- 若所有已开启通道暂时发送失败，接口返回真实 **HTTP 502**，前端绝不提示“已发送”，并自动兜底生成本地草稿与 WhatsApp/Email 一键转发按钮。

---

## 一、四通道密钥获取方式

### 1. 企业微信群机器人（推荐团队协作，免备案）
1. 在企业微信电脑端打开需要接收询盘的内部工作群 → 点击右上角 **群设置 → 群机器人 → 添加机器人**。
2. 创建后复制 **Webhook 地址**（形如 `https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=xxxx`）。
3. 将其填入环境变量 **`WECOM_WEBHOOK_URL`**。

### 2. 飞书自定义群机器人（卡片通知，支持签名校验）
1. 打开飞书目标工作群 → **设置 → 群机器人 → 添加机器人 → 自定义机器人**。
2. 获取 **Webhook 地址**（形如 `https://open.feishu.cn/open-apis/bot/v2/hook/xxxx`），填入 **`FEISHU_WEBHOOK_URL`**。
3. **强烈建议**在安全设置中勾选 **“签名校验”**，并将生成的 Secret 填入 **`FEISHU_WEBHOOK_SECRET`**（代码已内置飞书 v2 HMAC-SHA256 签名计算）。

### 3. 邮件直达客户邮箱 / 业务员邮箱（Resend）
1. 注册登录 [Resend](https://resend.com/)（免费额度每月 3,000 封、每日 100 封），创建 **API Key** 填入 **`RESEND_API_KEY`**。
2. 填写接收询盘的邮箱 **`INQUIRY_TO_EMAIL`**（支持多个邮箱用英文逗号 `,` 分隔，默认 `sean.org.cn@gmail.com`）。
3. **发件人 `INQUIRY_FROM_EMAIL` 说明**：
   - 未绑定域名测试期可使用 `Heatnexis B2B Desk <onboarding@resend.dev>`（仅可发送至 Resend 账号自己的注册邮箱）。
   - 正式上线前请在 Resend 后台验证你的官网域名（添加 SPF/DKIM DNS 记录），再将 **`INQUIRY_FROM_EMAIL`** 改为 `Heatnexis B2B Desk <rfq@你的域名>`，即可稳定投递到任意公司邮箱并保留客户 `Reply-To`。

### 4. 微信个人实时提醒（Server酱 / ServerChan）
1. 访问 [Server酱官网](https://sct.ftqq.com/) 微信扫码登录，绑定你的微信消息通道（服务号 / 企业微信应用号）。
2. 复制页面上的 **SendKey**（形如 `SCTxxxx`），填入 **`SERVERCHAN_SENDKEY`**。

---

## 二、生产环境部署（Cloudflare Workers）

本仓库已配置通过 Cloudflare Git / Wrangler 部署静态站点与 API Worker（见 [wrangler.toml](../wrangler.toml)）：

1. 登录 **Cloudflare Dashboard → Workers & Pages → `waimao` → Settings → Variables and Secrets**。
2. 点击 **Add**，选择 **Secret**（敏感密钥推荐全部设为 Secret），按上面需要填入：
   - `WECOM_WEBHOOK_URL`
   - `FEISHU_WEBHOOK_URL`（以及可选 `FEISHU_WEBHOOK_SECRET`）
   - `RESEND_API_KEY`、`INQUIRY_TO_EMAIL`、`INQUIRY_FROM_EMAIL`
   - `SERVERCHAN_SENDKEY`
3. 保存并触发部署后，访问线上域名：
   - 打开浏览器检查 `GET https://你的域名/api/inquiry`，返回 `{"ok":true,"configured":true,"channels":[...]}` 即表示激活成功。
   - 在 `/contact#inquiry` 提交一条测试询盘（`Company` / `Name` / `Email` / `Market` / `Requirements`），即可同时在对应邮箱、飞书、企业微信或个人微信秒收消息。

---

## 三、本地测试方式

1. 复制 [.env.example](../.env.example) 为 `.env.local`（`.env.local` 已被 `.gitignore` 忽略，不会误提交密钥）：
   ```bash
   cp .env.example .env.local
   ```
2. 在 `.env.local` 中填入至少 1 个通道密钥，随后构建并启动本地预览：
   ```bash
   pnpm build && pnpm start
   ```
3. 访问 `http://127.0.0.1:3000/contact#inquiry`，可看到提交按钮已自动变为 **Send B2B Inquiry**，填写后直接真实发送并验证回执编号。
