# راهنمای استقرار ARTAAI روی لیارا

این بسته شامل کل فایل‌های فرانت‌اند (`public/`) و بک‌اند بدون وابستگی Node.js 24 (`server.js` با دیتابیس داخلی `node:sqlite`) است.

## ۱. ساخت کلیدهای امنیتی

در ترمینال دو کلید تصادفی مجزا بسازید و بیرون از سرور هم بکاپ بگیرید:

```bash
# ENCRYPTION_KEY (دقیقاً ۶۴ کاراکتر هگز)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# ADMIN_TOKEN (حداقل ۱۶ نویسه تصادفی برای ورود به /admin)
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"
```

نکته: اگر بعد از ثبت درخواست‌ها `ENCRYPTION_KEY` عوض یا گم شود، داده‌های قبلی داخل دیتابیس رمزگشایی نمی‌شوند.

## ۲. تست محلی

```bash
cp .env.example .env
# دو کلید بالا را داخل .env بگذارید
npm run dev
```

سپس آدرس‌های زیر را چک کنید:
- `http://localhost:3000`
- `http://localhost:3000/api/health`
- `http://localhost:3000/admin`

## ۳. آماده‌سازی در پنل لیارا

1. یک برنامه با پلتفرم **Node.js** بسازید (مثلا با شناسه `artaai-site`).
2. اگر شناسه برنامه با `artaai-site` فرق دارد، فیلد `"app"` را در `liara.json` مطابق آن عوض کنید.
3. اگر از طریق **GitHub** دیپلوی می‌کنید، دو کلید `"app"` و `"platform"` را از `liara.json` حذف کنید.
4. در تب **دیسک‌ها** یک دیسک دقیقاً با نام **`data`** بسازید (متصل به `/data`).
5. در تب **متغیرهای محیطی** مقادیر زیر را ثبت کنید (هیچ‌وقت داخل `envs` فایل `liara.json` نگذارید):
   - `PORT=3000`
   - `DB_PATH=/data/arta.db`
   - `RETENTION_DAYS=90`
   - `ADMIN_TOKEN=<کلید مرحله ۱>`
   - `ENCRYPTION_KEY=<کلید ۶۴ کاراکتر هگز مرحله ۱>`
   - `FORM_DAILY_LIMIT=50`
   - `SITE_URL=https://yourdomain.ir` (اختیاری؛ برای `sitemap.xml` و `canonical`)
   - اختیاری (هوش مصنوعی لیارا): `LIARA_AI_BASE_URL`، `LIARA_AI_API_KEY`، `LIARA_AI_MODEL`، `LIARA_AI_DAILY`
   - اختیاری (پشتیبان Groq): `GROQ_API_KEY`، `GROQ_MODEL`، `GROQ_DAILY`

## ۴. دیپلوی با Liara CLI

```bash
npm install -g @liara/cli
liara login
liara deploy
```

بعد از بالا آمدن:
- `/api/health` باید `{"ok":true,"db":"ok","encryption":true,"admin":true}` برگرداند.
- صفحه اصلی، چت‌بات، فرم درخواست جلسه، `#privacy`، `#account` و `/admin` را تست کنید.
