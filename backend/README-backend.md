# INUXLUX — الباك إند (Google Sheets + Drive) والتقييمات والتحليلات

> **التخزين:** كل الطلبات كتمشي مباشرة لـ **Google Sheet** ديالك، والتقييمات الموثقة كتحفظ فـ ورقة `Reviews`، والمرفقات كترفع لـ **Google Drive فمجلد `INUXLUX`**.

---

## 🔄 كيفاش كيخدم النظام؟

### الطلبية
```
الزبون كيعمّر الفورم ← كيتولد رقم طلبية ID-XXXXXXX (7 أرقام)
        │
        ├── كيتحفظ فـ Sheet (ورقة Orders) عبر Apps Script
        └── كيظهر للزبون فشاشة النجاح + فالواتساب باش يحتفظ بيه
```

### التقييم (غير للزبناء الحقيقيين)
```
الزبون كيدخل ID-XXXXXXX ← الخادم كيقلب على الطلبية فـ ورقة Orders
        │
        ├── ما كايناش ❌ ──► ماكيتقبلش التقييم
        ├── تقيمات من قبل ⭐ ──► ماكيتعاودش
        └── مؤكدة ✅ ──► الاسم + النجوم + الملاحظة + مرفقات (← Drive/INUXLUX)
                 │
                 ▼
        التقييم كيبان فالقسم ديال التقييمات فالصفحة + سطر فـ ورقة Reviews
```

---

## 🚀 التفعيل (مرة وحدة — 5 دقائق)

### الخطوة 1: تركيب كود الخادم فـ Sheet ديالك
ملف الشيت ديالك:
`https://docs.google.com/spreadsheets/d/1F34MNXxro8CNyApzWkT5XFGTFi5OWFET8QsqNL8KTJM`

1. افتح الشيت ← **Extensions ← Apps Script**
2. مسح أي كود موجود والصق كامل محتوى ملف **[`google-appscript/Code.gs`](./google-appscript/Code.gs)** ← **Save** (💾)
3. **Deploy ← New deployment ← ⚙️ (Web app)**
   - Description: `INUXLUX Backend`
   - **Execute as: Me**
   - **Who has access: Anyone**
   - ← **Deploy** وأكّد الأذونات (المرة اللولة كيطلب الموافقة على Drive/Sheets)
4. انسخ رابط الـ Web App — كيبدا بـ `https://script.google.com/macros/s/.../exec`

### الخطوة 2: ربط الرابط بالموقع
فـ ملف `index.html` (فالأعلى، داخل `<head>`) عمّر الإعداد:
```js
googleScriptUrl: 'https://script.google.com/macros/s/XXXX/exec',
```
ثم ارفع `index.html` ومجلد `assets` على الاستضافة.

### الخطوة 3: التحقق
1. سجل طلبية تجريبية من الموقع ← خاص صف جديد يظهر فـ ورقة `Orders` بالرغم من `OrderID` ديالها
2. خد الرقم `ID-XXXXXXX` من شاشة النجاح ← جرّب التقييم فالقسم تحت
3. التقييم خاصو يظهر فـ ورقة `Reviews`، والمرفقات فـ مجلد **INUXLUX** فـ Drive:
   `https://drive.google.com/drive/folders/1-sgLOIJyFe-Ag6c1n4O3OwAPfXm5bnxB`

> ⚠️ **مهم:** عند أي تعديل على كود Apps Script، خاصك ديما: **Deploy ← Manage deployments ← Edit ← Version: New version** باش التعديلات تطبق.

---

## 📊 البنية ديال الشيت

**ورقة `Orders`** (كيإنشئها السكريبت أوتوماتيكياً):
`رقم الطلب | التاريخ | اسم الزبون | الهاتف | المدينة | العنوان | النوع | الحجم باللتر | الكمية | ثمن الوحدة | التخفيض | تعديل التوصيل | نوع التوصيل | المجموع | نوع البيع | ملاحظات | الحالة | المصدر`

**ورقة `Reviews`**:
`التاريخ | رقم الطلب | الاسم | النجوم | الملاحظة | روابط الملفات | موثق`

**مجلد Drive `INUXLUX`:** الملفات كتوصل بأسماء بحال `ID-1234567_1_photo.jpg` ومشاركة برابط عرض (Anyone with link) باش الصور تبان فالموقع.

---

## 📈 Google Analytics 4
1. [analytics.google.com](https://analytics.google.com) ← **Admin ← Create property** (المنطقة: Morocco، العملة: **MAD**)
2. **Data streams ← Add stream ← Web** — الرابط: `https://inuxlux.shop`
3. انسخ **Measurement ID** (`G-...`) وحطو فـ `SITE_CONFIG.gaId` فـ `index.html`
4. الأحداث المسجلة: `page_view` · `begin_checkout` · `select_material/size` · `submit_order` · `generate_lead` (مع المجموع) · `click_whatsapp` · `review_verified` · `submit_review`

## 🔎 Microsoft Clarity
1. [clarity.microsoft.com](https://clarity.microsoft.com) ← **New project** (الموقع: `https://inuxlux.shop`)
2. انسخ **Project ID** وحطو فـ `SITE_CONFIG.clarityId`
3. تسجيلات الجلسات والـ Heatmaps كيبداو بعد دقائق من إطلاق الموقع على HTTPS
4. 🔒 **بلا PII:** الأحداث كتمشي لـ GA/Clarity بلا اسم/هاتف أبداً

## 📘 Meta (Facebook) Pixel — INUXLUX Pixel
- **Pixel ID:** `1508761197881401` — مضاف فـ `SITE_CONFIG.metaPixelId` فـ `index.html` و`thank-you.html` (الاسم «INUXLUX Pixel» كيبان فـ Events Manager)
- الأحداث المبرمجة: `PageView` (كل صفحة) · `ViewContent` (تحميل صفحة المنتج) · `InitiateCheckout` (أول تفاعل مع الاختيارات) · `Lead` (إرسال طلبية صحيحة) · `Purchase` · `Contact` (نقر واتساب)
- **`Purchase` كتمشي غير مرة وحدة لكل طلبية تحفظات فعلياً فـ الشيت** (صفحة `thank-you.html`، بشرط `stored=true`، مع `eventID` = رقم الطلب لمنع التكرار) — الطلبات الاحتياطية عبر واتساب كتتحسب `Lead` ماشي `Purchase`
- القيمة والعملة: `value` = مجموع الطلبية بـ `MAD`، و`content_ids` مثال: `inuxlux-galvanise-11l` / `inuxlux-inox-5l` — 🔒 بلا PII أبداً
- التحقق: [Events Manager](https://business.facebook.com/events_manager2) ← INUXLUX Pixel ← **Test Events** ← افتح `https://inuxlux.shop` وسجّل طلبية تجريبية، خاص يبانو الأحداث بالترتيب وفي الأخير `Purchase`
- فـ Ads Manager: اختر Pixel «INUXLUX Pixel» كـ Data Source وحسّن الحملة على حدث `Purchase`

---

## 🎙️ التقييمات الصوتية
- الزبون المؤكد (طلبية `تم تسليمه` أو `تم رفضه`) يقدر يكتب التقييم، يسجّل صوته مباشرة فـ المتصفح (زر الميكروفون — `MediaRecorder`)، يرفع تسجيلاً جاهزاً، أو الاثنين معاً. الصوت اختياري والملاحظة اختيارية
- التسجيل المباشر محدود بـ **60 ثانية** (كيوقف تلقائياً)، والملفات المرفوعة بحد **4MB** — الباك إند كيقبل حتى 8MB وكيتحقق من `audio/*`
- الصوت كيتحفظ فـ نفس مجلد Drive ‏`INUXLUX` باسم `ID-XXXXXXX_voice.webm` (أو `.m4a` فـ iPhone)، والرابط المباشر ديالو كيتحفظ فـ عمود جديد **«التقييم الصوتي»** فـ ورقة Reviews، وكيظهر كمشغّل صوت ▶️ فـ بطاقة التقييم فـ الموقع
- 🔒 بلاصة الخصوصية: تحت المسجّل جملة موافقة على النشر — الصوت معرّف لصاحبه
- التفعيل بعد التحديث: الصق `Code.gs` الجديد ← Deploy ← Manage deployments ← New version، ثم افتح `?action=setup` مرة وحدة (كيزيد عمود «التقييم الصوتي»)، وارفع `index.html` المحدّث للموقع

## 🛟 حل المشاكل
| المشكل | الحل |
|---|---|
| الطلب ماوصلش للشيت | تأكد من `googleScriptUrl` صحيح ومن Deploy ← Who has access: Anyone؛ شوف Executions فـ Apps Script للأخطاء |
| التحقق من التقييم كيقول "ما كاينش" | الرقم خاصو يكون بالشكل `ID-1234567` وبنفس الرقم اللي فالشيت (الطلب التجريبي أولاً) |
| المرفقات ما كترفعش | تأكد من أذونات Drive عند أول Deploy، ومن حجم الملف ≤ 4MB |
| التقييم ماكيبانش فالموقع | ورّي واش سطر التقييم فـ Reviews فيه `Verified = verified`، وعاود تحميل الصفحة |
| تعديل على السكريبت ماطبقش | Manage deployments ← New version (بلا ما تبدل الرابط) |


---

## 🆕 تحديث: الخانات بالعربية + حالات الطلب + شروط التقييم

- الخانات فـ **Orders** و **Reviews** بالعربية (شوف البنية الفوق).
- ورقة **Orders** فيها **قائمة منسدلة** فعمود **الحالة** (Q): `جديد | تم إلغاؤه | تم تأكيده | في الطريق | تم تسليمه | فشل تسليمه | تم رفضه`
- الطلبات الجديدة كتبدأ بـ الحالة **`جديد`**.
- التقييم كيتقبل **غير** إلا كانت حالة الطلب **`تم تسليمه`** أو **`تم رفضه`** — والخادم (Apps Script) هو اللي كيتحقق، ماشي غير الواجهة. أي تقييم لطلبية بـ حالة أخرى (جديد/في الطريق/فشل تسليمه...) كيترفض.
- `تم إرجاعه` و`تم رفضه` هما **نفس الحالة**: القائمة المنسدلة فيها غير `تم رفضه`، والخادم كيتقبّل `تم إرجاعه` كمرادف إلا تكتبت يدوياً فالشيت.
- **باش تطبق التحديث على الشيت الحالي:** الصق `Code.gs` المحدث ← **Deploy ← Manage deployments ← Edit ← Version: New version** ← افتح مرة وحدة الرابط `https://script.google.com/macros/s/.../exec?action=setup` — هاد الرابط كيبدّل الخانات للعربية فالشيت الموجود، كيصاوب ورقة **Reviews** إلا ما كايناش، وكيزيد القائمة المنسدلة لعمود الحالة.
