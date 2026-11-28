# Mandob GO — Landing Page

صفحة هبوط عربية (RTL) لبيع Mandob GO وتوزيع التحميلات.

## التشغيل محلياً

```bash
npx serve landing
# أو
python -m http.server 8080 --directory landing
```

## النشر المجاني

1. **GitHub Pages** (مجاني): ارفع المشروع إلى GitHub ثم شغّل workflow `Deploy Landing Page`، أو:
   - Settings → Pages → Source: GitHub Actions.
   - الصفحة تصبح: `https://<user>.github.io/<repo>/`.
2. **Netlify Drop** (مجاني): اسحب مجلد `landing` إلى https://app.netlify.com/drop.
3. **Cloudflare Pages** (مجاني): اربط المستودع واختر `landing` كمجلد خروج.

## ضبط التحميلات

عدّل `landing/config.js`:

```js
window.MANDOB_CONFIG = {
  repo: 'your-org/mandob-go', // مستودع GitHub للنشر
  apkUrl: '', // رابط APK مباشر (اختياري)
  desktopUrl: '', // رابط Windows (اختياري)
  supportEmail: 'sales@your-domain.com',
  showSales: true,
};
```

- إذا تركت `repo` فارغاً أو `your-org`، تظهر رسالة "حدد الرابط" بدل التحميل.
- رابط APK التلقائي: `https://github.com/<repo>/releases/latest/download/app-release.apk`.
- ملف APK يُنتجه workflow `Release` عند إنشاء وسم `v*`.

## بدون GitHub (مجاني بالكامل)

- ارفع المجلد إلى أي استضافة ثابتة تدعم HTTPS (Netlify/Cloudflare/Vercel المجانية).
- أو شغّله على خادمك الخاص خلف Caddy (شهادة مجانية).
- وزّع ملف APK مباشرة من نفس الصفحة عبر رابط مباشر.

## ملاحظات

- الصور/الأيقونات: `assets/icon.svg` فقط (لا صور خارجية).
- الخطوط: نظام محلي (بدون Google Fonts) لتسريع التحميل.
- SEO: Open Graph + JSON-LD + sitemap + robots.
- لتحسين الظهور في البحث: غيّر `example.com` في `sitemap.xml` و`robots.txt` إلى نطاقك.
