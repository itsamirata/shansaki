# راهنمای استقرار Backend شانسکی روی Cloudflare Workers + D1

این راهنما مراحل دقیق استقرار Backend پروژه **شانسکی** (`worker/index.ts`) را روی **Cloudflare Workers** با دیتابیس پایدار **Cloudflare D1** توضیح می‌دهد.

> فرانت‌اند پروژه همچنان روی **GitHub Pages** باقی می‌ماند و فقط آدرس HTTPS سرویس Worker را از طریق `VITE_EITAA_API_BASE_URL` در زمان Build دریافت می‌کند.

---

## ۱. پیش‌نیازها
- حساب Cloudflare (طرح رایگان Workers + D1 کافی است)
- Node.js نسخه `22.18+`
- ورود به حساب از طریق Wrangler:

```bash
npx wrangler login
```

---

## ۲. ساخت دیتابیس Cloudflare D1 و اجرای Migration

### الف) ساخت دیتابیس
```bash
npx wrangler d1 create shanski-welcome-db
```

خروجی دستور شامل یک `database_id` خواهد بود. آن مقدار را داخل `wrangler.jsonc` جایگزین `REPLACE_WITH_YOUR_D1_DATABASE_ID` کنید.

> نکته: `database_id` یک شناسه عمومی منبع است، نه Secret.

### ب) اجرای Migration روی دیتابیس واقعی (Remote)
```bash
npm run cf:d1:migrate:remote
```

*(برای اجرای محلی در دستگاه توسعه: `npm run cf:d1:migrate:local`)*

جدول ایجادشده فقط **هش SHA-256** شناسه کاربر (`user_hash`)، وضعیت (`pending` / `sent`)، شناسه مالکیت قفل (`claim_id`) و زمان‌ها را ذخیره می‌کند. هیچ شناسه خام یا اطلاعات شخصی در D1 ذخیره نمی‌شود.

---

## ۳. تنظیم Secretها و متغیرهای محیطی در Cloudflare

### Secretها (هرگز داخل `wrangler.jsonc` یا GitHub نگذارید)
از طریق CLI:
```bash
npx wrangler secret put EITAA_APP_TOKEN
npx wrangler secret put EITAA_SESSION_SECRET
```

یا از داشبورد Cloudflare:
**Workers & Pages → `shanski-api` → Settings → Variables and Secrets → Add → Type: Secret**

- **`EITAA_APP_TOKEN`** (الزامی): توکن رسمی برنامه ایتا از پنل توسعه‌دهندگان ایتا.
- **`EITAA_SESSION_SECRET`** (الزامی — حداقل ۱۶ کاراکتر، پیشنهاد: ۳۲+ بایت تصادفی):
  می‌توانید یک کلید تصادفی امن بسازید با:
  ```bash
  node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
  ```

### متغیرهای عادی (Vars — غیرمحرمانه، داخل `wrangler.jsonc` یا داشبورد)
- **`EITAA_ALLOWED_ORIGINS`** (الزامی برای GitHub Pages): روی origin دقیق فرانت‌اند با `https://` و بدون اسلش یا مسیر مخزن تنظیم شده است:
  ```text
  https://itsamirata.github.io
  ```
  (چند origin را با کاما جدا کنید.)
- **`EITAA_INIT_DATA_MAX_AGE_SECONDS`** (اختیاری، پیش‌فرض `86400`): حداکثر عمر معتبر `auth_date` برحسب ثانیه (بازه معتبر `60` تا `604800`).

---

## ۴. بررسی محلی و استقرار

### بررسی تایپ‌ها و باندل قبل از Deploy
```bash
npm run cf:typecheck
npm run cf:build:check
```

### اجرای محلی (نیازمند CPU سازگار با `workerd`)
```bash
npm run cf:d1:migrate:local
npm run cf:dev
```
*(برای کلیدهای تست محلی می‌توانید یک فایل `.dev.vars` بسازید؛ این فایل در `.gitignore` قرار دارد و commit نمی‌شود.)*

### انتشار واقعی
```bash
npm run cf:deploy
```

پس از انتشار، آدرس Worker نمایش داده می‌شود؛ مثلاً:
```text
https://shanski-api.<your-subdomain>.workers.dev
```

---

## ۵. اتصال فرانت‌اند GitHub Pages به Worker

1. در مخزن GitHub به مسیر زیر بروید:
   **Settings → Secrets and variables → Actions → Variables**
2. متغیر **`VITE_EITAA_API_BASE_URL`** را برابر آدرس HTTPS سرویس Worker (بدون اسلش انتهایی) قرار دهید:
   ```text
   https://shanski-api.<your-subdomain>.workers.dev
   ```
3. فایل `.github/workflows/deploy.yml` از قبل این متغیر را در مرحله Build می‌خواند؛ کافی است Workflow **Deploy Shansaki** را یک‌بار دیگر اجرا کنید (`workflow_dispatch` یا push).

---

## ۶. چک‌لیست آزمایش پس از انتشار

1. بررسی سلامت سرویس:
   ```bash
   curl https://shanski-api.<your-subdomain>.workers.dev/api/eitaa/health
   ```
   انتظار می‌رود پاسخ شامل `"ok": true`، `"configured": true`، `"sessionSecretConfigured": true` و `"storageConfigured": true` باشد (بدون افشای هیچ کلیدی).
2. بررسی `CORS` با ارسال هدر `Origin: https://itsamirata.github.io`.
3. بررسی نبود هدرهای مسدودکننده iframe (`X-Frame-Options: sameorigin` و `Content-Security-Policy: frame-ancestors 'self'`).
4. آزمایش واقعی داخل **ایتا اندروید**، **ایتا دسکتاپ** و **ایتا وب**:
   - تأیید `initData` و صدور Session Token
   - ارسال پیام خوش‌آمدگویی فقط یک‌بار (و عدم ارسال تکراری در بازدیدهای بعدی یا پس از درخواست‌های هم‌زمان)
   - کارکرد عادی دکمه `BackButton`، تم و Safe Area

---

## ۷. اجرای محلی Node.js (بدون تغییر)
اجرای محلی قبلی همچنان فعال است:
- توسعه: `npm run dev` (`tsx server.ts` با Vite middleware و `server/welcomeStore.ts`)
- تولید محلی Node: `npm run build` و سپس `NODE_ENV=production npm start` (`node server.ts`)
