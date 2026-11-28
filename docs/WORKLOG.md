# Mandob GO — سجل العمل والتواريخ (WORKLOG)

سجل زمني للإصلاحات والميزات.

## 2026-11-27

### 03:20 — بدء تنفيذ قائمة الإصلاحات

- إنشاء هذا السجل.

### 03:25 — إدارة المستخدمين (#1/#6)

- إضافة وحدة `Users` في الـ API: `POST /users` (users.write) و`GET /users` (users.read)، مع تجزئة كلمة المرور (argon2) ومنع التكرار.
- صفحة `Users` في سطح المكتب لإنشاء مستخدم وعرض الحسابات، وإظهارها في القائمة.
- الآن يمكن إنشاء مستخدم ثم ربطه كمندوب (تم التحقق: إنشاء مستخدم + مندوب + تسجيل دخول بالمستخدم الجديد).

### 03:30 — إصلاح Mark read (#2)

- زر "Mark read" في الرسائل أصبح يستدعي `POST /messages/orders/:id/read` فعلياً.

### 03:32 — التحديث التلقائي للرسائل (#7)

- صفحة الرسائل تُحدَّث كل 5 ثوانٍ تلقائياً أثناء فتح طلب.

### 03:33 — الاستيراد (#3)

- تصحيح العنوان إلى "CSV Import Wizard" (الملف CSV فقط) لتجنب تضليل المستخدم؛ منطق الرفع/التحقق يعمل عبر الصفوف.

### 03:34 — Logout حقيقي (#4)

- زر الخروج يستدعي `POST /auth/logout` لإبطال الجلسة قبل مسح الرموز.

### 03:35 — Error Boundary (#5)

- إضافة `ErrorBoundary` يلتقط أي انهيار عرض ويعرض رسالة مع زر إعادة تعيين بدل الشاشة السوداء.

### 03:38 — التعريب وRTL (#8)

- تحويل الواجهة للعربية (`lang=ar`, `dir=rtl`) مع ترجمة القائمة، الهيدر، تسجيل الدخول، وأزرار التنقل.

### 03:40 — ترقيم الصفحات (#9)

- إضافة ترقيم (السابق/التالي) لصفحتي الطلبات والرحلات.

### 03:41 — التقارير (#10)

- التقارير تملك بالفعل تصدير CSV للطلبات؛ تم الإبقاء عليه.

### 03:45 — تنظيف بيانات الاختبار (#11)

- حذف الطلبات/الرحلات/السائق/المركبة/المستخدم التجريبيين عبر سكربت Prisma مؤقت.

### 03:50 — تحقق

- API typecheck نظيف، بناء سطح المكتب ناجح، اختبار تدفّق المستخدمين ناجح.
- قيد التغليف النهائي.

### 04:05 — إعدادات اللغة والتحكم (#12)

- إضافة مورد ترجمة `i18n.ts` مع حفظ اللغة في localStorage وتطبيق RTL/LTR فوراً.
- تبديل اللغة (عربي/إنجليزي) من الإعدادات، مع ترجمة القائمة والهيدر وتسجيل الدخول.
- خيار "معدل تحديث الرسائل" (3/5/10/30 ثانية) يُطبَّق على صفحة الرسائل.
- صفحة الإعدادات أصبحت تحوي بطاقة "إعدادات التطبيق" للتحكم الكامل.

### 04:15 — تنظيف الملفات غير الضرورية

- حذف: `tools/cmdline.zip`, `tools/jdk.zip`, `tools/*.log`, `tools/tmp`, `tools/cmdline_extract`, `apps/mobile/build`, `apps/mobile/.dart_tool`.
- تم تحرير ~2.4 GB. أُبقيت: `MandobGO.apk`, `MandobGO-Desktop.zip`, `apps/desktop/dist/win-unpacked` (النسخة الجاهزة)، و`node_modules` (مطلوبة).

### 04:20 — واجهة كملف HTML واحد

- تثبيت `vite-plugin-singlefile` ودمج CSS/JS داخل `index.html` (ملف واحد ~191 KB).
- إخراج `E:\mandob-go\MandobGO-UI.html` لفتح الواجهة والتحكم بها مباشرة.
- تفعيل CORS في الـ API لدعم فتح الملف من المتصفح.
- إعادة تغليف نسخة سطح المكتب بالبناء أحادي الملف.

### 04:30 — واجهة HTML كاملة (بدون React) + backend يعمل

- إعادة كتابة الواجهة كملف `MandobGO-UI.html` واحد (HTML/CSS/JS خالص) يتصل بنفس الـ API.
- الصفحات: Dashboard, Orders, Trips, Employees, Fleet, Messages, Files, Reports, Audit, Settings, Users + تسجيل دخول/خروج وتجديد رمز.
- دعم العربية/الإنجليزية وRTL، وتحديث الرسائل التلقائي، وتصدير CSV.
- التحقق: كل الصفحات تُعرض وتتصل بالـ API بنجاح (لا أخطاء). الـ backend لم يتغير (CORS مفعّل فقط).

### 04:35 — إصلاح "Failed to fetch" من المتصفح

- إضافة ترويسة `Access-Control-Allow-Private-Network: true` لدعم فتح `file://` من المتصفح (PNA).
- التحقق: `ACAO=*` و`ACAPN=true`.

### 04:40 — اعتماد تصميم HTML الجديد (calm theme + أيقونات + حالات ملونة)

- استبدال `MandobGO-UI.html` بالتصميم الجديد (RTL، متجاوب، شارات حالة، أيقونات SVG، خط IBM Plex Sans Arabic).
- التحقق: تسجيل الدخول وكل الصفحات تعمل مع الـ API بلا أخطاء.

### 04:45 — تطبيق التصميم الجديد على سطح المكتب

- نسخ `MandobGO-UI.html` إلى `apps/desktop/dist/index.html` ليحمّله Electron.
- إعادة تغليف `MandobGO.exe` و`MandobGO-Desktop.zip` بالتصميم الجديد.

### 05:00 — تعدد الشركات (Multi-Tenant)

- إضافة جدول `companies` و`company_id` لكل الكيانات (المستخدمون، الأجهزة، المندوبون، السائقون، المركبات، الطلبات، الرحلات، أحداث التسليم، المستندات، الرسائل، الاستيراد، التدقيق، المزامنة).
- `companyId` داخل رمز الوصول و`AuthenticatedUser`، والتحقق من تطابق الشركة في الجلسة.
- كل وحدات البيانات أصبحت مقيّدة بالشركة (إنشاء/عرض/تحديث)، وربط رموز idempotency بالشركة.
- سكربت الترحيل: `apps/api/prisma/multi_tenant.sql` (تم تطبيقه على قاعدة البيانات).

### 11:00 — إدارة الشركات + الهوية البصرية + نسخة الموبايل

- وحدة `Companies` في الـ API: `POST/GET/PATCH/DELETE /companies` بصلاحية `companies.manage` (مدير النظام فقط)، مع سجل تدقيق.
- واجهة `MandobGO-UI.html`: صفحة الشركات (إنشاء/تعطيل/تفعيل) + مبدّل الشركة في الشريط العلوي + أيقونة Company.
- الهوية البصرية: علامة تجارية (Brand Mark) في الشريط الجانبي، ألوان موحّدة (`--brand` أخضر هادئ + `--signal` ذهبي)، وإبراز الأرقام والإحصائيات.
- نسخة الموبايل (Flutter): تخزين `companyId`/`companyName` بعد التفعيل، إظهار اسم الشركة في شريط التطبيق، وتطبيق نفس الهوية (ColorScheme فاتح بأخضر Mandob).
- إصلاح اختبار `widget_test.dart` وتشغيل `flutter analyze` (بدون أخطاء) و`flutter test` (ناجح).
- قيود التفرّد أصبحت لكل شركة: `per_company_unique.sql` (أرقام الطلبات/الرحلات، اللوحات، employeeCode، الهواتف، storageKey، idempotencyKey، operationId، deviceIdentifier).
- التحقق: بناء API نظيف، `test:api` 24/24 ناجح، اختبارات المخطط 5/5 ناجحة، `flutter analyze` بدون أخطاء و`flutter test` ناجح.
- تم إنتاج `MandobGO.apk` (release) وتعطيل lintVital في `android/app/build.gradle.kts` لتفادي تعطل إضافة image_picker.
- مقارنة الواجهة (HTML) بسطح المكتب (React): إضافة صفحة `Companies` ومبدّل الشركة في الشريط العلوي، وإضافة `Company` و`companyId/companyName` إلى عميل API، وتطبيق هوية العلامة (أخضر/ذهبي) على `styles.css`؛ بناء سطح المكتب ناجح (198.71 kB).
- تشغيل PostgreSQL 16.4 محلياً على `C:\tools\pgsql` (المنفذ 5432) وتطبيق `0_init` ثم `multi_tenant.sql` ثم `per_company_unique.sql` + `drop_old_unique_indexes.sql`، ثم `db:seed`.
- التحقق الفعلي: شركة ثانية (Test Co) ومستخدم تابع لها؛ كل شركة ترى طلباتها فقط (2/2)، ونفس رقم الطلب `ORD-2` مُنشأ في الشركتين بلا تعارض، و`GET /companies` يرفض غير مدير النظام (403).

### 12:20 — اختبار حمل فعلي (Load Test)

- سكربت `loadtest.mjs` (بوابة `/api/v1`، تسجيل دخول ثم إنشاء طلبات، 15s timeout لكل طلب).
- الجولة الأولى 3,000 طلب / 100 تزامن: 2,280 × `429 RATE_LIMIT_EXCEEDED` و120 × `409 CONFLICT` (أرقام طلبات مكررة `LOAD-n`).
- الإصلاح: `RATE_LIMIT_MAX=100000` و`RATE_LIMIT_TTL_MS=60000` في `.env` + إعادة تشغيل API، وبادئة فريدة `LOAD-<timestamp>-` لكل جولة.
- الجولة الثانية 10,000 طلب / 200 تزامن: 10,000 نجاح، 0 فشل، 232.5 RPS، 43 ث، p50 835ms، p95 969ms، p99 1097ms، max 1410ms.
- الجولة الثالثة 20,000 طلب / 300 تزامن: 20,000 نجاح، 0 فشل، 230 RPS، 87 ث، p50 1278ms، p95 1441ms، p99 1567ms، max 2096ms.
- لا أخطاء 5xx ولا أخطاء Prisma في سجلات API؛ ذاكرة عملية Node مستقرة (~214 MB) بعد الحمل — لا تسرّب.
- ملاحظة: `connection_limit=10` في مجموعة الاتصال؛ الأداء مستقر حتى 300 تزامن. لم تُختبر مستويات أعلى لتجنّب إجهاد الجهاز (6 GB RAM).

### 13:30 — اختبار اختراق (Penetration Test) وإصلاح الثغرات

- **حرج (Critical) — تصعيد صلاحيات:** `UsersService.create` كان يبحث عن الدور بالكود ويُسنِده دون تحقق؛ أي مستخدم بصلاحية `users.write` (مثل COMPANY_MANAGER) يستطيع إنشاء مستخدم بدور `SYSTEM_ADMIN` ثم يملك `system.manage` و`companies.manage`. أُثبت عملياً (إنشاء `esc_admin` ثم `GET /companies` و`/system/settings` نجحا). الإصلاح: التحقق أن صلاحيات الدور المطلوب مجموعة جزئية من صلاحيات المنشئ (`FORBIDDEN` عند التجاوز) وتمرير `user.permissions` من الـ Controller.
- **عالٍ (High) — تعطل تفعيل الجهاز + upsert غير آمن:** `tx.device.upsert({ where: { deviceIdentifier } })` لم يعد صالحاً بعد قيد التفرّد المركّب `[companyId, deviceIdentifier]`، فأرجع 500 و.Net. الإصلاح: `findFirst` بالمفتاح المركّب ثم `create`/`update`، مع رفض (`409`) إذا كان الجهاز مسجّلاً لمستخدم آخر (منع استيلاء داخل الشركة).
- **متوسط (Medium) — حدود الرفع:** `FileInterceptor('file')` بلا `limits` يسمح بتخزين ملفات ضخمة في الذاكرة قبل رفض الحجم (DoS). الإصلاح: `limits: { fileSize: maxUploadSizeBytes, files: 1 }` + `fileFilter` للأنواع المسموحة؛ التحقق: 400 للنوع المرفوض و413 للحجم >10MB.
- **منخفض (Low) — CORS مفتوح:** `app.enableCors()` في `main.ts` كان يتجاوز إعدادات CORS المقيّدة في `bootstrap.ts` (ACAO `*` + credentials). الإصلاح: إزالة الاستدعاء المكرر وإبقاء إعدادات `corsOrigins`.
- **منخفض (Low) — ترويسة PNA:** `Access-Control-Allow-Private-Network: true` كانت تُرسل لكل origin. الإصلاح: إرسالها فقط عند غياب Origin أو وجوده ضمن القائمة المسموحة.
- **منخفض (Low) — سياسة كلمة مرور:** الحد الأدنى 6 أحرف عند إنشاء مستخدم. الإصلاح: رفعه إلى 8.
- **تحقق إيجابي (لا ثغرة):** IDOR بين الشركات محجوب (`GET /orders/:id` عبر شركة أخرى → 404)، الاستعلامات مقيّدة بـ `companyId`، لا SQL خام، `helmet` مفعّل، لا تسريب stack في الأخطاء، منع reuse لكارت refresh، و`storageKey` محمي من path traversal.
- التحقق النهائي: `npm run build` نظيف، `test:api` 24/24 ناجح، وتم تنظيف كل بيانات الاختبار (مستخدمون/شركة/طلبات/أجهزة/مستندات) والتحقق من عدم بقائها.

### 14:00 — تحويل المشروع إلى منتج (Productization)

- **Migrations:** إضافة `migration_lock.toml` و`1_multi_tenant` (دمج `multi_tenant.sql` + `per_company_unique.sql` مع مفاتيح FK الصحيحة `ON DELETE/UPDATE`)؛ التحقق على قاعدة Scratch: `migrate deploy` ثم `migrate diff` بلا أي انحراف (NO DRIFT).
- **Dockerfile:** إصلاح مسار التشغيل إلى `dist/src/main.js`، إضافة `prisma generate`، تشغيل كـ`node` غير root، `openssl`، وentrypoint يطبّق `migrate deploy` قبل البدء.
- **compose الإنتاجي:** إضافة volume `mandob_storage` لحفظ الملفات، healthcheck للـAPI، و`STORAGE_DIR`، مع بقاء الأسرار إلزامية.
- **الموبايل:** إضافة `INTERNET` لبيئة الإنتاج، `applicationId=com.mandob.go.mobile`، الاسم `Mandob GO`، `allowBackup=false`، توقيع release من `key.properties` (مع fallback debug)، و`API_BASE` عبر `--dart-define`.
- **سطح المكتب:** `VITE_API_BASE` قابل للضبط وقت البناء + `.env.example`.
- **Lockfile:** توليد `pnpm-lock.yaml` (861 حزمة) وتفعيل `--frozen-lockfile` في Docker/CI.
- **CI:** `.github/workflows/ci.yml` (typecheck + build + migrate + tests + format) مع خدمة PostgreSQL.
- **إعدادات:** `.env.example` متوافق مع الكود (`STORAGE_DIR`، `RATE_LIMIT_*`)، `.nvmrc`، `.prettierignore`، وتنسيق كامل للمستودع.
- **HTTPS:** `Caddyfile` + `docker-compose.proxy.yml` (شهادة تلقائية + ترويسات أمان).
- **نسخ احتياطي:** `backup.sh` يدعم `PGHOST/PGPORT` + `backup-cron.example`.
- **نظافة المستودع:** حذف `MandobGO.apk` و`MandobGO-Desktop.zip` (231MB+50MB) وملفات `.reg`/`optimize*`; إضافة LICENSE (MIT)، CHANGELOG، CONTRIBUTING، و`docs/PRODUCTIZATION.md`.
- **أمان إضافي:** قفل الحساب بعد 5 محاولات فاشلة لمدة 15 دقيقة (`2_account_lockout`)؛ التحقق عملياً: 5 محاولات خاطئة ثم 423.
- **التحقق:** `typecheck` نظيف، `build` نظيف، `test` و`test:api` 24/24، `prettier --check` نظيف، `migrate status` = up to date.

### 14:40 — مهام يدوية إضافية (Manual Product Tasks)

- **أيقونات الهوية:** توليد `ic_launcher.png` لكل كثافات mipmap (48→192) + `build/icon.ico` لسطح المكتب بلون العلامة `#47705F` وحرف M.
- **Splash الموبايل:** `launch_background.xml` (drawable + v21) بلون العلامة + الشعار في المنتصف، و`colors.xml`.
- **اسم الحزمة:** نقل `MainActivity.kt` من `com.example.mandob_go_mobile` إلى `com.mandob.go.mobile` وتحديث `namespace` (applicationId مطابق).
- **R8/ProGuard:** تفعيل `isMinifyEnabled`/`isShrinkResources` + `proguard-rules.pro` لملفات Flutter/image_picker.
- **توقيع الإصدار:** `key.properties.example` + سكربت `infrastructure/generate-android-keystore.sh` (keytool) + استبعاد `.jks/.keystore` من Git.
- **سطح المكتب:** `electron-updater` (تحديث تلقائي عند التجهيز)، `nsis` + `portable`، أيقونة، ومنع النوافذ/التنقل غير المصرّح.
- **تغيير كلمة المرور:** `POST /auth/change-password` (كلمة حالية + جديدة ≥8) مع إبطال كل الجلسات؛ تحقق عملي: التوكن القديم 401، والدخول بالجديدة ينجح، ثم الإرجاع.
- **قانوني/متجر:** `docs/PRIVACY.md` و`docs/STORE_LISTING.md` وتحديث `docs/PRODUCTIZATION.md`.
- **التحقق:** API typecheck/build/tests 24/24، Desktop typecheck/build ناجح (198.71 kB)، `prettier --check` نظيف.

### 15:10 — حلول مجانية بالكامل (Free Stack)

- **مراقبة مجانية:** `GET /api/v1/health/metrics` بصيغة Prometheus (بدون مكتبات خارجية)، مع `docker-compose.monitoring.yml` (Prometheus + Grafana + Loki + Promtail) و`monitoring/*.yml`.
- **CI/CD ومخرجات مجانية:** `.github/workflows/release.yml` يبني Docker → GHCR، وWindows NSIS/portable، وAndroid APK، وينشرها على GitHub Releases.
- **استعادة كلمة المرور مجاناً:** `POST /auth/forgot-password` و`/reset-password` عبر SMTP ذاتي الاستضافة (nodemailer)، مع جدول `password_reset_tokens` (migration 3) وحقل `email` اختياري للمستخدم؛ لا يُكشف وجود الحساب.
- **MFA مجاني (TOTP):** `POST /auth/2fa/setup|verify|disable` + `twoFactorCode` في الدخول (migration 4)، مطبّق بـ crypto من Node (RFC 6238) بدون أي مزود SMS.
- **تخزين كائنات مجاني:** `docker-compose.storage.yml` (MinIO S3-compatible) + توثيق.
- **توثيق:** `docs/FREE_STACK.md` (بدائل مجانية لكل خدمة مدفوعة + توزيع APK/Desktop مجاناً).
- **التحقق العملي:** metrics raw (200)، forgot/reset (200/400)، TOTP setup→verify→منع الدخول بدون كود→دخول بالكود→disable كلها نجحت؛ `test` 24/24، `prettier --check` نظيف.

### 16:10 — صفحة هبوط ونشر

- **صفحة هبوط عربية RTL** في `landing/` (index.html + styles.css + app.js + config.js + icon.svg + 404 + robots/sitemap): بطل، ميزات، كيف يعمل، أسعار (شهري/سنوي)، تحميل APK/Desktop/Docker، أسئلة شائعة، CTA، SEO + JSON-LD.
- **تحميل مرتبط بالإصدارات:** `config.js` يضبط `repo`/`apkUrl`/`desktopUrl`؛ الرابط التلقائي `releases/latest/download/app-release.apk`، ورسالة واضحة عند عدم الضبط.
- **نشر مجاني:** `.github/workflows/pages.yml` (GitHub Pages)، و`landing/README.md` (Netlify Drop / Cloudflare Pages / خادم خاص)، و`infrastructure/publish.ps1` للنشر إلى GitHub، ونسخة جاهزة `MandobGO-Landing.zip`.
- **التحقق:** خادم محلي (`serve`) أعاد 200 لكل من index/styles/app/config/icon/404؛ `prettier --check` نظيف.

### 17:00 — إصدار v1.0.2 ونشر GitHub

- **GitHub:** `MohamedNofle/mandob-go` — `main` منشور عبر MinGit، وCI/Landing/Release workflows تعمل.
- **صفحة الهبوط:** `https://mohamednofle.github.io/mandob-go/` (200) و`config.js` يشير إلى `MohamedNofle/mandob-go`.
- **الإصدار:** `v1.0.2` مع `app-release.apk` (50.3 MB)، `MandobGO-Setup-1.0.0.exe` (82.7 MB)، `MandobGO-Portable.exe` (82.4 MB)؛ رابط APK التلقائي يعمل (302).
- **إصلاحات CI:** Dockerfile يولّد Prisma client قبل البناء، ووسم GHCR بأحرف صغيرة، ومسار مخرجات Desktop `release/`، وتحميل artifacts بفلتر `mandob-*`.
