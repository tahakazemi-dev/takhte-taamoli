# تخته تعاملی ریاضی (Takhte Taamoli)

وایت‌برد دیجیتال آموزشی طراحی‌شده برای معلمان و اجرا با سرعت بالا روی موبایل، تبلت و دسکتاپ، قابل نصب به‌صورت **PWA** و آماده استقرار رایگان روی **GitHub Pages**.

## ساختار ماژولار پروژه

- `src/config/brand.ts` — تنظیمات برندینگ، واترمارک، لینک‌ها و پیشوند خروجی‌ها (متمرکز در یک فایل)
- `src/config/assets.manifest.ts` — مانیفست خودکار فونت‌های WOFF2 و تصاویر بهینه‌شده WebP
- `src/engine/` — موتور بوم Canvas، تشخیص اشکال قلم هوشمند، هندسه، کش تصاویر و تاریخچه ۶۰ مرحله‌ای `Ctrl+Z` / `Ctrl+Y`
- `src/widgets/` — رجیستری ابزارک‌های تعاملی (محور اعداد، ساعت، کسر، جدول ارزش مکانی، نقاله، خط‌کش و گونیا، پرگار، تانگرام، شمارش انگشتی، تا و تقارن) و واردکننده تنبل PDF
- `src/storage/` — ذخیره‌سازی خودکار صفحات و فایل‌ها در `IndexedDB` و تنظیمات ظاهری در `localStorage` + خروجی PNG / JSON
- `src/ui/` — رابط کاربری واکنش‌گرا با سایدبار راست قابل تغییر عرض، آیکون‌های یکپارچه Duotone، و مدیریت وضعیت PWA
- `public/` — مانیفست PWA، آیکون‌های برنامه، Service Worker آفلاین (`sw.js`) و دارایی‌های استاتیک

## دستورات اجرا و بیلد

```bash
npm install
npm run dev        # اجرای سرور توسعه محلی
npm run build      # بررسی تایپ‌اسکریپت و ساخت نسخه نهایی در dist/
npm run preview    # پیش‌نمایش نسخه بیلدشده مشابه محیط واقعی
```

## مراحل انتشار روی GitHub Pages

1. در گیت‌هاب یک مخزن (Repository) جدید بسازید.
2. داخل پوشه پروژه دستورات زیر را بزنید (آدرس مخزن خودتان را جایگزین کنید):
   ```bash
   git init
   git add .
   git commit -m "Initial release of modular Takhte Taamoli PWA"
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPO_NAME.git
   git push -u origin main
   ```
3. در گیت‌هاب به مسیر **Settings → Pages** بروید.
4. در بخش **Build and deployment → Source** گزینه **GitHub Actions** را انتخاب کنید.
5. ورک‌فلوی `.github/workflows/deploy.yml` به‌صورت خودکار پروژه را بیلد و روی آدرس `https://USERNAME.github.io/REPO_NAME/` منتشر می‌کند.
