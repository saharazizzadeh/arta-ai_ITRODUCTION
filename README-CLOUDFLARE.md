# ARTAAI روی Cloudflare Workers + D1

## مراحل اجرا و انتشار (در CMD یا Git Bash)

1. استخراج فایل زیپ و نصب Wrangler:
   ```bash
   npm install
   ```
2. ورود به اکانت کلودفلر:
   ```bash
   npx wrangler login
   ```
3. ساخت دیتابیس D1 و کپی کردن `database_id` داخل `wrangler.toml`:
   ```bash
   npx wrangler d1 create artaai-db
   ```
4. ساخت جدول‌های دیتابیس روی کلودفلر:
   ```bash
   npm run db:init
   ```
5. ثبت دو کلید امنیتی (سکرت‌ها):
   ```bash
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put ENCRYPTION_KEY
   ```
   (در صورت نیاز به مدل هوش مصنوعی، `LIARA_AI_API_KEY` یا `GROQ_API_KEY` را هم همین‌طور اضافه کنید.)
6. انتشار سایت:
   ```bash
   npm run deploy
   ```
7. بررسی سلامت:
   آدرس `https://<your-worker-url>/api/health` را باز کنید؛ باید `ok: true` و `db: "ok"` برگرداند.
