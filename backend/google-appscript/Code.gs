/**
 * ============================================================
 * INUXLUX — Backend (Google Apps Script)
 * الطلبات ← Google Sheet | التقييمات الموثقة ← Reviews sheet
 * المرفقات ← Google Drive (مجلد INUXLUX)
 * ============================================================
 * طريقة التفعيل (مرة وحدة، 5 دقائق):
 * 1) افتح Google Sheet ديالك
 * 2) Extensions ← Apps Script
 * 3) مسح أي كود موجود والصق هذا الملف كاملاً ← Save
 * 4) Deploy ← New deployment ← Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5) انسخ رابط الـ Web App (كيبدا بـ https://script.google.com/macros/s/...)
 *    وحطو فـ index.html فـ SITE_CONFIG.googleScriptUrl
 * 6) عند أي تعديل على الكود: Deploy ← Manage deployments ← Edit ← Version: New version
 * 7) مرة وحدة بعد التحديث: افتح الرابط ?action=setup — كيبدّل الخانات للعربية، كيصاوب ورقة Reviews، ويزيد قائمة الحالات فعمود الحالة
 * ============================================================
 */

const SPREADSHEET_ID = '1F34MNXxro8CNyApzWkT5XFGTFi5OWFET8QsqNL8KTJM'; // الشيت ديالك
const STORE_FOLDER_NAME = 'INUXLUX';
const STORE_FOLDER_ID = '1-sgLOIJyFe-Ag6c1n4O3OwAPfXm5bnxB'; // المجلد اللي تصاوب فـ Drive

const ORDERS_SHEET = 'Orders';
const REVIEWS_SHEET = 'Reviews';

const ORDERS_HEADERS = ['رقم الطلب', 'التاريخ', 'اسم الزبون', 'الهاتف', 'المدينة', 'العنوان', 'النوع', 'الحجم باللتر', 'الكمية', 'ثمن الوحدة', 'التخفيض', 'تعديل التوصيل', 'نوع التوصيل', 'المجموع', 'نوع البيع', 'ملاحظات', 'الحالة', 'المصدر'];
const REVIEWS_HEADERS = ['التاريخ', 'رقم الطلب', 'الاسم', 'النجوم', 'الملاحظة', 'روابط الملفات', 'موثق', 'التقييم الصوتي'];

// قائمة حالات الطلب — كتظهر كقائمة منسدلة فعمود "الحالة" (Q)
const ORDER_STATUSES = ['جديد', 'تم إلغاؤه', 'تم تأكيده', 'في الطريق', 'تم تسليمه', 'فشل تسليمه', 'تم رفضه'];
const STATUS_COL = 17;
// التقييم مسموح غير للطلبات اللي حالتها تم تسليمه أو تم رفضه
// ملاحظة: "تم إرجاعه" و"تم رفضه" هما نفس الحالة — القائمة فيها غير "تم رفضه"، والكود كيتقبّل "تم إرجاعه" كمرادف
const REVIEWABLE_STATUSES = ['تم تسليمه', 'تم رفضه'];

function normalizeArabic(s) {
  return String(s || '')
    .trim()
    .replace(/[إأآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ');
}
function canonicalStatus(s) {
  const n = normalizeArabic(s);
  // "تم إرجاعه" و"تم رفضه" حالة وحدة — كنرجّعهم لنفس القيمة
  if (n === 'تم ارجاعه' || n === 'تم رفضه وارجاعه' || n === 'تم ارجاعه ورفضه') return 'تم رفضه';
  return n;
}
function canReviewStatus(status) {
  const n = canonicalStatus(status);
  return REVIEWABLE_STATUSES.some(function (x) { return canonicalStatus(x) === n; });
}
function materialAr(m) {
  const x = String(m || '');
  if (x === 'galvanise') return 'غالفانيزي';
  if (x === 'inox') return 'إينوكس';
  return x;
}
function deliveryTypeAr(t) {
  const x = String(t || '');
  if (x === 'casa') return 'الدار البيضاء';
  if (x === 'south') return 'الجنوب';
  if (x === 'standard' || x === 'none') return 'عادي';
  return x || 'عادي';
}

function getSS() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function ensureSheet(name, headers) {
  const ss = getSS();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
  return sh;
}

function setupSheets() {
  const orders = ensureSheet(ORDERS_SHEET, ORDERS_HEADERS);
  orders.getRange(1, 1, 1, ORDERS_HEADERS.length).setValues([ORDERS_HEADERS]);
  orders.getRange(1, 1, 1, ORDERS_HEADERS.length).setFontWeight('bold');
  orders.setFrozenRows(1);
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(ORDER_STATUSES, true)
    .setAllowInvalid(false)
    .build();
  orders.getRange(2, STATUS_COL, 1000, 1).setDataValidation(rule);

  const reviews = ensureSheet(REVIEWS_SHEET, REVIEWS_HEADERS);
  reviews.getRange(1, 1, 1, REVIEWS_HEADERS.length).setValues([REVIEWS_HEADERS]);
  reviews.getRange(1, 1, 1, REVIEWS_HEADERS.length).setFontWeight('bold');
  reviews.setFrozenRows(1);

  return { ok: true, message: 'تم إعداد الخانات بالعربية وقائمة الحالات وورقة Reviews', statuses: ORDER_STATUSES };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- POST: إنشاء طلب / إرسال تقييم ---------------- */
function doPost(e) {
  try {
    let data = {};
    const raw = (e && e.postData && e.postData.contents) || '';
    if (raw) data = JSON.parse(raw);
    if ((!data || !Object.keys(data).length) && e && e.parameter) data = e.parameter;

    const action = data.action || 'create_order';
    if (action === 'create_order') return jsonOut(createOrder(data));
    if (action === 'submit_review') return jsonOut(submitReview(data));
    return jsonOut({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

/* ---------------- GET (JSONP): التحقق من طلبية / جلب التقييمات ---------------- */
function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = params.action || '';
  let result;
  if (action === 'verify_order') result = verifyOrder(params.orderId);
  else if (action === 'list_reviews') result = listReviews();
  else if (action === 'setup') result = setupSheets();
  else result = { ok: false, error: 'unknown_action' };

  if (params.callback) {
    return ContentService
      .createTextOutput(params.callback + '(' + JSON.stringify(result) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return jsonOut(result);
}

/* ---------------- الطلبات ---------------- */
function createOrder(d) {
  const sh = ensureSheet(ORDERS_SHEET, ORDERS_HEADERS);
  sh.appendRow([
    d.order_id || '',
    new Date(),
    d.customer_name || '',
    d.phone || '',
    d.city || '',
    d.address || '',
    materialAr(d.material),
    d.size_liters || '',
    d.quantity || '',
    d.unit_price || 0,
    d.discount || 0,
    d.delivery_adjustment || 0,
    deliveryTypeAr(d.delivery_type),
    d.total || 0,
    d.is_wholesale ? 'جملة' : 'تقسيط',
    d.notes || '',
    d.status || 'جديد',
    (d.source === 'landing_page' || !d.source) ? 'صفحة الهبوط' : d.source
  ]);
  return { ok: true, orderId: d.order_id || '' };
}

function findOrder(orderId) {
  if (!orderId) return null;
  const sh = ensureSheet(ORDERS_SHEET, ORDERS_HEADERS);
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][0]) === String(orderId)) return { row: i + 1, values: vals[i] };
  }
  return null;
}

function verifyOrder(orderId) {
  const found = findOrder(orderId);
  if (!found) return { ok: true, found: false };
  const v = found.values;
  return {
    ok: true,
    found: true,
    orderId: String(orderId),
    customerName: String(v[2] || ''),
    material: String(v[6] || ''),
    size: String(v[7] || ''),
    quantity: String(v[8] || ''),
    city: String(v[4] || ''),
    date: String(v[1] || ''),
    status: String(v[16] || 'جديد'),
    canReview: canReviewStatus(v[16]),
    alreadyReviewed: alreadyReviewed(orderId)
  };
}

/* ---------------- التقييمات والمرفقات ---------------- */
function getStoreFolder() {
  // المجلد المعروف بالـ ID أولاً (تم إنشاؤه مسبقاً فـ Drive)
  if (STORE_FOLDER_ID) {
    try { return DriveApp.getFolderById(STORE_FOLDER_ID); } catch (e) { /* نكمل بالبحث بالاسم */ }
  }
  const it = DriveApp.getFoldersByName(STORE_FOLDER_NAME);
  if (it.hasNext()) return it.next();
  return DriveApp.createFolder(STORE_FOLDER_NAME);
}

function alreadyReviewed(orderId) {
  const sh = getSS().getSheetByName(REVIEWS_SHEET);
  if (!sh) return false;
  const vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    if (String(vals[i][1]) === String(orderId)) return true;
  }
  return false;
}

function submitReview(d) {
  const orderId = String(d.orderId || '').trim();

  // التحقق الأساسي: الطلبية خاصها تكون موجودة فالشيت
  const foundOrder = findOrder(orderId);
  if (!foundOrder) return { ok: false, error: 'order_not_found' };
  // التقييم مسموح غير للطلبات اللي تم تسليمها أو رفضها
  if (!canReviewStatus(foundOrder.values[16])) return { ok: false, error: 'not_delivered', status: String(foundOrder.values[16] || 'جديد') };
  if (alreadyReviewed(orderId)) return { ok: false, error: 'already_reviewed' };

  // حفظ المرفقات فـ Drive (مجلد INUXLUX)
  const urls = [];
  if (d.files && d.files.length) {
    const folder = getStoreFolder();
    d.files.slice(0, 3).forEach(function (f, i) {
      try {
        const bytes = Utilities.base64Decode(String(f.data || ''));
        const blob = Utilities.newBlob(bytes, f.mimeType || 'application/octet-stream', orderId + '_' + (i + 1) + '_' + (f.name || 'file'));
        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        urls.push(file.getUrl());
      } catch (e) { /* نتجاهل الملف اللي فشل ونكمل */ }
    });
  }

  // حفظ التقييم الصوتي (إن وُجد) فـ نفس مجلد Drive — رابط مباشر كيصلح لمشغّل <audio> فـ الموقع
  let audioUrl = '';
  if (d.audio && d.audio.data) {
    try {
      const aMime = String(d.audio.mimeType || '');
      const aName = String(d.audio.name || '');
      const aOkExt = /\.(webm|mp3|m4a|ogg|wav|aac|opus)$/i.test(aName);
      if (aMime.indexOf('audio/') === 0 || aOkExt) {
        const bytes = Utilities.base64Decode(String(d.audio.data));
        if (bytes.length && bytes.length <= 8 * 1024 * 1024) {
          let ext = (aName.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
          if (!ext) ext = aMime.indexOf('mp4') > -1 ? 'm4a' : (aMime.indexOf('ogg') > -1 ? 'ogg' : (aMime.indexOf('mpeg') > -1 ? 'mp3' : 'webm'));
          ext = ext.toLowerCase().replace(/[^a-z0-9]/g, '') || 'webm';
          const blob = Utilities.newBlob(bytes, aMime || 'audio/webm', orderId + '_voice.' + ext);
          const file = getStoreFolder().createFile(blob);
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
          audioUrl = 'https://drive.google.com/uc?export=download&id=' + file.getId();
        }
      }
    } catch (e) { /* نتجاهل الصوت اللي فشل ونكمل بالتقييم المكتوب */ }
  }

  const sh = ensureSheet(REVIEWS_SHEET, REVIEWS_HEADERS);
  sh.appendRow([
    new Date(),
    orderId,
    d.customerName || '',
    Number(d.stars || 0),
    d.note || '',
    urls.join(','),
    'موثق',
    audioUrl
  ]);
  return { ok: true };
}

function listReviews() {
  const sh = getSS().getSheetByName(REVIEWS_SHEET);
  if (!sh) return { ok: true, reviews: [] };
  const vals = sh.getDataRange().getValues();
  const out = [];
  for (let i = vals.length - 1; i >= 1 && out.length < 30; i--) {
    const r = vals[i];
    const urls = String(r[5] || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    out.push({
      date: String(r[0] || ''),
      orderId: String(r[1] || ''),
      name: String(r[2] || ''),
      stars: Number(r[3] || 0),
      note: String(r[4] || ''),
      images: urls,
      verified: (String(r[6] || '') === 'موثق' || String(r[6] || '') === 'verified'),
      audio: String(r[7] || '')
    });
  }
  return { ok: true, reviews: out };
}
