/* =========================================================
   نظام مختبر جودة المشاريع - النسخة النظيفة المستقرة
   - اتصال مباشر بـ Supabase عبر fetch (بدون مكتبة خارجية)
   - حفظ سريع محلي + رفع للسحابة
   - يعمل على الجوال والكمبيوتر
   ========================================================= */

/* ====== الإعدادات ====== */
const LAB_SUPABASE_URL = "https://uuhldvdgyyxvtmjqqwex.supabase.co";
ملاحظة: عند تجديد الاشتراك، Supabase قد يدوّر المفاتيح تلقائياً
// في حال رأيت رسالة "انتهت صلاحية المفتاح"، انسخ المفتاح الجديد من:
إعدادات لوحة تحكم Supabase → → API → مفاتيح Project API → قابلة للنشر
const LAB_SUPABASE_KEY = "sb_publishable_HM4vP8LsEZJaZC9Cyug5fg_fhQ050qL";
const REST_URL = LAB_SUPABASE_URL + "/rest/v1/";
const STORAGE_URL = LAB_SUPABASE_URL + "/storage/v1/object/";
الرؤوس التابعة = {
    "apikey": LAB_SUPABASE_KEY،
    "التفويض": "حامل" + LAB_SUPABASE_KEY،
    "نوع المحتوى": "application/json"
};
const DEFAULT_ACTION_TEXT = "تم رفض الطلب وإبلاغ المقاول بالملاحظات";
Cont LAB_LOGIN_PASSWORD = "lab2026";

/* ====== فحص صحة المفتاح (يكتشف انتهاء/تغيير المفتاح) ====== */
ليكن _keyHealthState = { تم التحقق: false, valid: null, lastCheck: 0, errorShown: false };
دالة async validateSupabaseKey() {
    // فحص كل ساعة فقط
    const now = التاريخ. الآن();
    إذا (_keyHealthState.تم التحقق && (الآن - _keyHealthState.lastCheck) < 3600000) {
        أعد _keyHealthState. صالح;
    }
    حاول {
        const res = انتظار fetch(REST_URL + "clearances?select=id&limit=1", {
            الطريقة: "GET"،
            الرؤوس: { "apikey": LAB_SUPABASE_KEY، "التفويض": "حامل " + LAB_SUPABASE_KEY }
        });
        إذا (Res.status === 401 || res.status === 403) {
 _keyHealthState. صحيح = خطأ;
 _keyHealthState. errorCode = "AUTH_" + res.status;
 _keyHealthState. errorMsg = "انتهت صلاحية مفتاح Supabase أو تم تغييره. اذهبي إلى: Supabase Dashboard ← Settings ← API ← انسخ Publishable Key الجديد ثم حدّثي السطر التالي في script.js: const LAB_SUPABASE_KEY";
            إذا (!_keyHealthState.الخطأ المعروض) {
                showKeyExpiredWarning(_keyHealthState.errorMsg);
 _keyHealthState. errorShown = true;
            }
        } else if (res.ok) {
 _keyHealthState. صحيح = صحيح;
 _keyHealthState. errorShown = false;
        } غير {
 _keyHealthState. صحيح = null;
        }
    } الصيد (ه) {
 _keyHealthState. صحيح = null;
    }
 _keyHealthState. تم التحقق = صحيح;
 _keyHealthState. lastCheck = الآن;
    أعد _keyHealthState. صالح;
}
الدالة showKeyExpiredWarning(message) {
    حاول {
        // إزالة التحذير السابق إن وجد
        const old = document. getElementById("key-warning-banner");
        إذا كان (قديم) قديما. إزالة();
        const banner = document. createElement("div");
 راية. id = "لافتة تحذير المفتاح";
 راية. أسلوب. cssText = "position:fixed; الأعلى: 0; يسار: 0; صحيح:0; مؤشر z: 9999999; الخلفية: #dc2626؛ اللون: #fff; الحشوة: 12 بكسل 16 بكسل; font-family: system-ui، Arial; محاذاة النص: الوسط; حجم الخط: 14 بكسل; ظلال الصندوق: 0 2 بكسل 8 بكسل RGB (0,0,0,0.3); الاتجاه: RTL;";
 راية. innerHTML = '<div style="max-width:900px; الهامش: 0 تلقائي؛" ><b> ⚠️ تنبيه:</b> ' + رسالة + '<br><small>سيستمر التطبيق بالحفظ محلياً حتى يتم تحديث المفتاح.</small></div>';
 وثيقة. الجسد. appendChild (لافتة)؛
    } catch (e) { console.error("showKeyExpiredWarning:", e); }
}

/* ====== البيانات ====== */
let التصاريح = JSON. parse(localStorage.getItem("التصاريح") || "[]");
ليكن حالات الطوارئ = JSON. parse(localStorage.getItem("حالات الطوارئ") || "[]");
let notes = JSON. parse(localStorage.getItem("notes") || "[]");
let editingClearance = -1، editingEmergency = -1، editingNote = -1;
دع currentUserName = localStorage. getItem("labUserName") || "";
let skippedImagesCount = 0;

/* ====== أدوات مساعدة ====== */
الدالة val(id) { const el = document.getElementById(id); إرجاع إل؟ el.value : ""; }
دالة setVal(id, value) { const el = document.getElementById(id); إذا (el) el.value = قيمة || ""; }
دالة مع Timeout (وعد، مللي ثانية) {
    أعد وعدك. race([وعد، وعد جديد(دالة (_، رفض) {
        setTimeout(دالة () { reject(new Error("انتهت المهلة")); }, ms);
    })]);
}
function blobToDataUrl(blob) {
    إرجاع دالة جديدة Promise((resolve) {
        قارئ const = قارئ الملفات الجديد();
 القارئ. onload = الوظيفة () { resolve(reader.النتيجة); };
 القارئ. onerror = دالة () { حل(""); };
 القارئ. readAsDataURL(blob);
    });
}

/* ====== IndexedDB للصور ====== */
let idbPromise = null;
function openImageDB() {
    if (idbPromise) return idbPromise;
 idbPromise = الوعد الجديد (دالة (الحل) {
        حاول {
            const req = indexedDB. open("labImagesDB", 1);
 req.onupgradeneeded = الوظيفة (e) {
                const db = e.target. النتيجة;
                إذا (!db.objectStoreNames. يحتوي على ("صور")) قاعدة بيان. createObjectStore("images");
            };
 req.onsuccess = دالة (e) { resolve(e.target.النتيجة); };
 req.onerror = دالة () { resolve(null); };
        } catch (e) { resolve(null); }
    });
    إرجاع idbPromise;
}
دالة async idbPut(key, dataUrl) {
    const db = waitit openImageDB(); إذا (!db) أعاد false;
    إرجاع دالة جديدة Promise((resolve) {
        حاول {
            const tx = قاعدة بيان. المعاملة("images", "readwrite"));
 تكساس. objectStore("images"). put(dataUrl، المفتاح);
 تكساس. oncomplete = دالة () { الحل(true); };
 تكساس. onerror = دالة () { resolve(false); };
        } catch (e) { resolve(false); }
    });
}
دالة async idbGet(key) {
    const db = waitit openImageDB(); إذا (!db) تعيد null;
    إرجاع دالة جديدة Promise((resolve) {
        حاول {
            const tx = قاعدة بيان. المعاملة("صور"، "للقراءة فقط");
            const req = tx. objectStore("images"). get(key);
 req.onsuccess = دالة () { resolve(req.result || فارغ); };
 req.onerror = دالة () { resolve(null); };
        } catch (e) { resolve(null); }
    });
}
دالة async idbDelete(key) {
    const db = waitit openImageDB(); إذا (!db) أعدت;
    إرجاع دالة جديدة Promise((resolve) {
        حاول {
            const tx = قاعدة بيان. المعاملة("images", "readwrite"));
 تكساس. objectStore("images"). delete (مفتاح);
 تكساس. oncomplete = دالة () { الحل(true); };
 تكساس. onerror = دالة () { resolve(false); };
        } catch (e) { resolve(false); }
    });
}
الدالة newImageRef() { تعيد "idb://img_" + التاريخ.now() + "_" + Math. random(). toString(36). السلسلة الفرعية(2, 10)); }
الدالة isIdbRef(value) { نوع العائد من القيمة === "string" &&value value.indexOf("idb://") === 0; }
دالة idbKeyFromRef(ref) { إرجاع ref.substring(6); }
مخزن الدوال غير المتزامن: ImageInIdb(dataUrl) {
    const ref = newImageRef();
    const ok = await idbPut(idbKeyFromRef(ref), dataUrl);
    return ok ? ref : "";
}

/* ====== شارة حالة الاتصال بالسحابة ====== */
function showCloudStatus(state, message) {
    try {
        if (!document.body) { setTimeout(function () { showCloudStatus(state, message); }, 100); return; }
        let badge = document.getElementById("cloudStatusBadge");
        if (!badge) {
            badge = document.createElement("div");
            badge.id = "cloudStatusBadge";
            badge.style.cssText =
                "position:fixed;bottom:12px;left:12px;z-index:9999999;padding:8px 14px;" +
                "border-radius:20px;font-size:13px;font-family:inherit;color:#fff;" +
                "box-shadow:0 2px 8px rgba(0,0,0,.3);direction:rtl;" +
                "min-height:24px;min-width:100px;text-align:center;";
            document.body.appendChild(badge);
        }
        badge.innerText = message;
        badge.style.display = "block";
        if (state === "ok") badge.style.background = "#1a7f4b";
        else if (state === "checking") badge.style.background = "#a86400";
        else badge.style.background = "#b3402a";
    } catch (e) {}
}

/* ====== طبقة قاعدة البيانات (fetch مباشر) ====== */
دالة async dbInsert(tableName, row) {
    حاول {
        var res = انتظار fetch(REST_URL + tableName, {
            الطريقة: "POST"،
            الرؤوس: كائن. assign({}, HEADERS, { "Prefer": "return=representation" }),
            الجسم: JSON. stringify (صف)
        });
        إذا (!res.ok) {
            var txt = انتظار res.text();
 كونسول. خطأ("خطأ إضافة في " + tableName + ": HTTP" + res.status, txt.السلسلة الفرعية(0، 200));
            إرجاع فارغا;
        }
        var data = await res.json();
        نتيجة var = مصفوفة. isarray (data)؟ البيانات[0] : البيانات;
 كونسول. log(" ✅ تم إدراج سجل في " + tableName + " - id: " + (result &results.التعريف));
        نتيجة الإرجاع؛
    } catch (e) { console.error("dbInsert:", e); إرجاع فارغا; }
}

دالة async dbUpdate(tableName, id, changes) {
    إذا (!id) أعاد خطأ;
    حاول {
        var res = انتظار fetch(REST_URL + tableName + "?id=eq." + id, {
            الطريقة: "PATCH"،
            الرؤوس: كائن. assign({}, HEADERS, { "Prefer": "return=representation" }),
            الجسم: JSON. stringify (تغييرات)
        });
        إذا (!res.ok) { console.خطأ ("خطأ تعديل في " + tableName + ": HTTP " + res.status); إرجاع خطأ; }
 كونسول. log(" ✅ تم تحديث سجل في " + tableName + " - id: " + id);
        إرجاع صحيح;
    } catch (e) { console.error("dbUpdate:", e); إرجاع خطأ; }
}

دالة async dbDelete(tableName, id) {
    إذا (!id) أعاد خطأ;
    حاول {
        var res = انتظار fetch(REST_URL + tableName + "?id=eq." + id, {
            الطريقة: "حذف"،
            الرؤوس: الرؤوس
        });
        إذا (!res.ok) { console.خطأ ("خطأ حذف في " + tableName + ": HTTP " + res.status); إرجاع خطأ; }
        إرجاع صحيح;
    } catch (e) { return false; }
}

دالة async dbFetchAll(tableName) {
    حاول {
        var allData = [];
        إزاحة var = 0;
        حد var = 500; /* حجم أصغر لضمان عمل الترقيم */
        var pageCount = 0;
        بينما (صحيح) {
            pageCount++;
            var url = REST_URL + tableName + "?select=*&order=id.asc&limit=" + limit + "&offset=" + إزاحة;
 كونسول. log(" 📄 جلب " + tableName + " - صفحة " + عدد صفحات + " (offset=" + offset + ")");
            var res = await fetch(url, { headers: HEADERS });
            if (!res.ok) {
                console.error("❌ خطأ قراءة " + tableName + ": HTTP " + res.status);
                return allData.length > 0 ? allData : null;
            }
            var pageData = await res.json();
            if (!Array.isArray(pageData) || pageData.length === 0) {
                console.log("✅ لا مزيد من البيانات في " + tableName);
                break;
            }
            allData = allData.concat(pageData);
            console.log("✅ تم جلب " + pageData.length + " سجل (المجموع: " + allData.length + ")");
            if (pageData.length < limit) {
                break; /* وصلنا للنهاية */
            }
            offset += limit;
            if (offset > 100000) break;
        }
        console.log("✅ إجمالي " + tableName + ": " + allData.length + " سجل");
        return allData;
    } catch (e) {
        console.error("❌ استثناء في dbFetchAll:", e);
        return null;
    }
}

function checkCloudHealth() {
    showCloudStatus("checking", "⏳ جاري التحقق من السحابة...");
    fetch(REST_URL + "clearances?select=id&limit=1", { headers: HEADERS })
        .then(function (res) {
            إذا (res.ok) { showCloudStatus("ok", " ☁️ متصل بالسحابة ✅ "); وحدة التحكم.log(" ✅ Supabase متصل"); }
            else { showCloudStatus("bad", " ❌ خطأ: HTTP " + res.status); }
        })
 . catch(function (err) { showCloudStatus("bad", " ❌ لا يوجد اتصال"); console.خطأ (خطأ)؛ });
}

/* ====== محولات البيانات ====== */
function stripIdbForDb(img) { return isIdbRef(img) ? "" : img; }
تصريح الدالة ToRow(item) {
    إرجاع { السماح ب: العنصر.تصريح || ""، المقاول: العنصر. مقاول || ""، المالك: العنصر. المالك || ""، الموقع: عنصر. الموقع || ""، الصور: (العنصر.صور || []). map(stripIdbForDb) };
}
دالة rowToClearance(row) {
    إرجاع { معرف: الصف.المعرف، التصريح: تجديف. تصريح || ""، المقاول: صف. مقاول || ""، المالك: الصف. المالك || ""، الموقع: صف. الموقع || ""، الصور: مصفوفة. isArray(الصف.صور) ؟ تجديف. الصور: [] };
}
دالة emergencyToRow(item) {
    إرجاع { السماح ب: العنصر.تصريح || ""، المقاول: العنصر. مقاول || ""، المالك: العنصر. المالك || ""، lab_receive: العنصر. لاب استلام || ""، work_start: العنصر. ابدأ || ""، work_end: العنصر. النهاية || ""، الموقع: عنصر. الموقع || ""، الصور: (العنصر.صور || []). map(stripIdbForDb) };
}
دالة rowToEmergency(row) {
    إرجاع { معرف: الصف.المعرف، التصريح: تجديف. تصريح || ""، المقاول: صف. مقاول || ""، المالك: الصف. المالك || ""، labRecefe: row. lab_receive || ""، ابدأ: صف. work_start || ""، نهاية: صف. work_end || ""، الموقع: صف. الموقع || ""، الصور: مصفوفة. isArray(الصف.صور) ؟ تجديف. الصور: [] };
}
دالة noteToRow(item) {
    إرجاع { النوع: العنصر.اكتب || "مشاريع الأمانة"، note_date: العنصر. تاريخ || ""، التصريح: العنصر. تصريح || ""، المقاول: العنصر. مقاول || ""، المالك: العنصر. المالك || ""، السبب: العنصر. السبب || ""، الفعل: العنصر. الإجراء || ""، before_image: isIdbRef(item.قبل)؟ "" : (البند.قبل || ""), after_image: isIdbRef(item.بعد) ؟ "" : (البند.بعد || "")، مكتمل: !! العنصر. مكتمل };
}
function rowToNote(row) {
    return { id: row.id, type: row.type || "مشاريع الأمانة", date: row.note_date || "", permit: row.permit || "", contractor: row.contractor || "", owner: row.owner || "", reason: row.reason || "", action: row.action || "", before: row.before_image || "", after: row.after_image || "", completed: !!row.completed };
}

/* ====== حفظ محلي آمن ====== */
async function moveBase64ToIdb(arr) {
    let moved = 0;
    for (const item of arr) {
        if (Array.isArray(item.images)) {
            for (let i = 0; i < item.images.length; i++) {
                if (typeof item.images[i] === "string" && item.images[i].indexOf("data:") === 0) {
                    const ref = await storeImageInIdb(item.images[i]);
                    if (ref) { item.images[i] = ref; moved++; }
                }
            }
        }
        if (typeof item.before === "string" && item.before.indexOf("data:") === 0) {
            const ref = await storeImageInIdb(item.before); if (ref) { item.before = ref; moved++; }
        }
        if (typeof item.after === "string" && item.after.indexOf("data:") === 0) {
            const ref = await storeImageInIdb(item.after); if (ref) { item.after = ref; moved++; }
        }
    }
    return moved;
}
async function saveLocalData(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); return true; }
    catch (e) {
        const moved = await moveBase64ToIdb(arr);
        try { localStorage.setItem(key, JSON.stringify(arr)); return true; }
        catch (e2) { alert("تعذر الحفظ المحلي. تأكد من وجود اتصال."); return false; }
    }
}
async function initialImageMigration() {
    const tasks = [{ arr: clearances, key: "clearances" }, { arr: emergencies, key: "emergencies" }, { arr: notes, key: "notes" }];
    let total = 0;
    for (const task of tasks) {
        const move = انتظار moveBase64ToIdb(مهمة.آر آر);
        إذا (تحرك > 0) { إجمالي += تحرك; جرب { localStorage.setItem(مهمة.المفتاح، JSON. stringify(مهمة.arr)); } catch (e) {} }
    }
    إذا (الإجمالي > 0) { renderClearances(); renderEmergencies(); renderNotes(); تحديث لوحة التحكم(); }
}

/* ====== المزامنة مع السحابة (دمج - لا حذف للبيانات المحلية) ====== */
دالة غير متزامنة syncFromCloud() {
    مهام const = [
        { الجدول: "التخاويح"، المصفوفة: التخاويح، إلى الصف: clearanceToRow، fromRow: rowToClearance، المفتاح: "التخاويح"، العرض: renderClearances }،
        { الجدول: "حالات الطوارئ"، مصفوفة: حالات طارئة، إلى الصف: طارئ إلى الصف، fromالصف: صف إلى الطوارئ، المفتاح: "حالات طارئة"، التصيير: العرض الطوارئ }،
        { جدول: "notes", array: notes, toRow: noteToRow, fromRow: rowToNote, key: "notes", render: renderNotes }
    ];
    let anySynced = false;
    ل (const task of thems) {
        const cloud = انتظار dbFetchAll(مهمة.الطاولة);
        إذا استمر (السحابة === الصفر)؛ /* السحابة غير متاحة، احتفظ بالبيانات المحلية */
        anySynced = true;

        /* بناء خريطة بالسجلات السحابية حسب id */
        const cloudMap = {};
 سحابة. forEach(دالة (صف) {
            const item = المهمة. fromRow(صف)؛
            إذا (العنصر & & العنصر.id) cloudMap[item.id] = العنصر;
        });

        /* دمج: لكل سجل محلي */
        ل (ليكن i = 0؛ i < المهمة.مصفوفة. الطول؛ i++) {
            const item = المهمة. مصفوفة[i];
            إذا (العنصر.id && cloudMap[item.التعريف]) {
                /* السجل موجود محلياً وسحابياً → حدّث من السحابة */
 مهمة. array[i] = cloudMap[item.التعريف];
                حذف cloudMap[item.التعريف];
            } else if (العنصر.id && !cloudMap[item.التعريف]) {
                /* السجل موجود محلياً بسحابياً لا → احتفظ به محلياً (لا حذف!) */
                /* حاول إعادة رفعه للسحابة */
                حاول {
                    const inserted = انتظار dbInsert(مهمة.طاولة، مهمة. toRow(item));
                    إذا (تم إدراجها وإدراج وإدراج فيها.id) { item.id = تم إدراجها. التعريف; }
                } الصيد (ه) {}
            } غير {
                /* سجل بدون id → حاول رفعه للسحابة، لكن احتفظ به محلياً بأي حال */
                حاول {
                    const inserted = انتظار dbInsert(مهمة.طاولة، مهمة. toRow(item));
                    إذا (تم إدراجها وإدراج وإدراج فيها.id) { item.id = تم إدراجها. التعريف; }
                } الصيد (ه) {}
            }
        }

        /* أضف السجلات السحابية الجديدة غير الموجودة محلياً */
        Object.values(cloudMap).forEach(function (item) {
            task.array.push(item);
        });

        await saveLocalData(task.key, task.array);
        task.render();
        console.log("✅ تم دمج " + task.table + ": " + task.array.length + " سجل");
    }
    if (anySynced) { updateDashboard(); console.log("تمت المزامنة ✅"); }
}

/* ====== الصور (ضغط + رفع + IndexedDB) ====== */
function compressImageToBlob(file, maxDim, quality) {
    return new Promise(function (resolve) {
        if (!file || !file.type || file.type.indexOf("image/") !== 0) { resolve(null); return; }
        const reader = new FileReader();
        reader.onload = function () {
            const img = new Image();
            img.onload = function () {
                try {
                    let w = img.width, h = img.height;
                    const scale = Math.min(1, maxDim / Math.max(w, h));
                    w = Math.round(w * scale); h = Math.round(h * scale);
                    const canvas = document.createElement("canvas");
                    canvas.width = w; canvas.height = h;
                    const ctx = canvas.getContext("2d");
                    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h);
                    ctx.drawImage(img, 0, 0, w, h);
                    canvas.toBlob(function (blob) { resolve(blob || null); }, "image/jpeg", quality);
                } catch (e) { resolve(null); }
            };
            img.onerror = function () { resolve(null); };
            img.src = reader.result;
        };
        reader.onerror = function () { resolve(null); };
        reader.readAsDataURL(file);
    });
}
async function uploadToSupabase(blobOrFile, mime) {
    const fileName = Date.now() + "_" + Math.random().toString(36).substring(2, 10) + ".jpg";
    const filePath = "uploads/" + fileName;
    try {
        const res = await fetch(STORAGE_URL + "images/" + filePath, {
            method: "POST",
            headers: {
                "apikey": LAB_SUPABASE_KEY,
                "Authorization": "Bearer " + LAB_SUPABASE_KEY,
                "Content-Type": mime || (blobOrFile && blobOrFile.type) || "image/jpeg"
            },
            الجسم: blobOrFile
        });
        إذا (!res.ok) { console.خطأ رفع الصورة:", res.status); عودة ""; }
        إرجاع LAB_SUPABASE_URL + "/storage/v1/object/public/images/" + filePath;
    } catch (e) { console.خطأ ("استثناء رفع الصورة:", e); عودة ""; }
}
الدالة هي موبايل() {
    جرب { return /Android|webOS|iPhone|iPad|iPod|بلاك بيري|IEMobile|أوبرا ميني/آي. اختبار (ملاح.userAgent) || نافذة. innerWidth <= 768; }
    catch (e) { return false; }
}
دالة async readImageFast(file) {
    إذا (!file) أعدت "";
    const blob = wait compressImageToBlob(file, isMobile() ? 900 : 1100، isMobile() ؟ 0.7 : 0.78);
    إذا (!blob) عاد "";
    return await blobToDataUrl(blob);
}
دالة async readImagesFast(files) {
    إذا (!files || files).الطول === 0) العودة [];
    وعود المعارضة = [];
    ل (ليز i = 0؛ i < الملفات.الطول؛ وعود i++). push(readImageFast(files[i]));
    const results = انتظار وعد. all(promises);
    أعد النتائج. filter(دالة (r) { return !! r; });
}
دالة async uploadSingleImageFast(file) {
    إذا (!file) أعدت "";
    const blob = wait compressImageToBlob(file, isMobile() ? 1000 : 1400، isMobile() ؟ 0.75 : 0.85);
    حاول {
        إذا (blob) عاد بانتظار مع Timeout(uploadToSupabase(blob, "image/jpeg"), 20000) || "";
        العودة تنتظر مع Timeout(uploadToSupabase(ملف، ملف.النوع)، 20000) || "";
    } catch (e) { console.warn("تعذر رفع الصورة:", e); عودة ""; }
}
دالة async uploadImagesInBackground(ملفات، احتياطيات) {
    إذا (!files || files).الطول === 0) إرجاع الاحتياطات || [];
    المهام الأساسية = [];
    ل (ليز i = 0؛ i < الملفات.الطول؛ مهام i++). push(uploadSingleImageFast(files[i]));
    const results = انتظار وعد. all(tasks);
    const out = [];
    ليكن fIdx = 0;
    ل (ليز i = 0؛ i < النتائج.الطول؛ i++) {
        إذا (results[i]) خرج. push(results[i]);
        else if (backbacks & backs[fIdx]) {
            const ref = await storeImageInIdb(fallbacks[fIdx]);
 اخرج. push(ref || backbacks[fIdx]); fIdx++;
        }
    }
    العودة إلى الخارج؛
}

/* ====== عرض الصور ====== */
function imageThumb(image, title) {
    title = title || "عرض الصورة";
    if (!image) return "<span>لا توجد صورة</span>";
    if (isIdbRef(image)) {
        return '<img data-idb="' + image + '" alt="' + title + '" title="' + title +
            '" onclick="openImageRef(this)" style="width:50px;height:50px;object-fit:cover;border-radius:6px;cursor:pointer;margin:2px;background:#eee;">';
    }
    return '<img src="' + image + '" alt="' + title + '" title="' + title +
        '" onclick="openImage(this.src)" style="width:50px;height:50px;object-fit:cover;border-radius:6px;cursor:pointer;margin:2px;">';
}
async function resolveIdbImages() {
    const imgs = document.querySelectorAll("img[data-idb]:not([data-loaded])");
    if (imgs.length === 0) return;
    const promises = Array.from(imgs).map(async function (img) {
        try {
            const ref = img.getAttribute("data-idb");
            const data = await idbGet(idbKeyFromRef(ref));
            if (data) { img.src = data; img.setAttribute("data-loaded", "1"); }
        } catch (e) {}
    });
    await Promise.all(promises);
}
async function openImageRef(imgEl) {
    let src = imgEl.getAttribute("src") || "";
    if (!imgEl.getAttribute("data-loaded")) {
        const ref = imgEl.getAttribute("data-idb");
        if (ref) src = (await idbGet(idbKeyFromRef(ref))) || src;
    }
    if (src) openImage(src);
}
function openImage(image) {
    const w = window.open("", "_blank");
    if (!w) { alert("يرجى السماح بفتح النوافذ"); return; }
    w.document.write('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>عرض الصورة</title><style>body{margin:0;background:#173f32;display:flex;justify-content:center;align-items:center;min-height:100vh;}img{max-width:95%;max-height:95vh;object-fit:contain;border-radius:12px;}</style></head><body><img src="' + image + '"></body></html>');
}

/* ====== مؤشر الحفظ + Toast ====== */
function setSaveBusy(busy) {
    try {
        document.querySelectorAll("button, input[type='button'], input[type='submit']").forEach(function (el) {
            const oc = el.getAttribute("onclick") || "";
            const wired = el.dataset ? el.dataset.wiredSave : "";
            const isSave = oc.indexOf("saveClearance") !== -1 || oc.indexOf("saveEmergency") !== -1 || oc.indexOf("saveNote") !== -1 || wired === "1";
            if (!isSave) return;
            إذا (مشغول) {
                إذا (!el.dataset.oldText) el.dataset. oldText = el.innerText || el.value || "";
 el.disabled = صحيح; el.innerText = "⏳ جاري الحفظ...";
            } غير {
 el.disabled = false;
                إذا (el.dataset.oldText) el.innerText = el.dataset. النص القديم;
            }
        });
    } الصيد (ه) {}
}
دالة showToast(رسالة، النوع) {
    النوع = النوع || "نجاح";
    Let toast = document. getElementById("appToast");
    إذا (!toast) {
 toast = مستند. createElement("div");
 توست. id = "appToast";
 توست. أسلوب. cssText =
            "الموقع: ثابت؛ الأعلى: 15 بكسل; اليمين: 15 بكسل; اليسار: 15 بكسل؛ مؤشر z: 9999999; اللون: #fff; الحشوة: 14 بكسل في 18 بكسل; نصف قطر الحدود: 10px;" +
            "ظل: 0 8px 24px rgba(0,0,0,.28); font-family:inherit; حجم الخط: 14 بكسل; أقصى عرض: 500 بكسل؛ الهامش: 0 تلقائي؛" +
            "الشفافية:0; transform:translateY(-15px); الانتقال: شفافية .25 ثانية سهل، تحويل .25 ثانية سهلة؛" +
            "ارتفاع الخط: 1.6؛ المساحات البيضاء: قبل الخط; محاذاة النص: الوسط؛";
 وثيقة. الجسد. appendChild (توست);
    }
 توست. textContent = رسالة;
 توست. أسلوب. خلفية = النوع === "خطأ" ؟ "#b00020" : النوع === "تحذير" ؟ "#a86400" : "#245c49";
 توست. أسلوب. العتامة = "1"; توست. أسلوب. transform = "translateY(0)";
    وقت التوقف الواضح (توست)._timer);
 توست. _timer = setTimeout(دالة () { toast.أسلوب. الشفافية = "0"; توست. أسلوب. transform = "translateY(-15px)"; }، 3500);
}

/* ====== التنقل بين الصفحات (يعمل على الجوال) ====== */
دالة showPage(page) {
 وثيقة. querySelectorAll(".page"). forEach(دالة (p) {
 p.classList. إزالة("نشط"));
 ب.ستايل. setProperty("display", "none", "important");
    });
    const selectedPage = document. getElementById(page)؛
    إذا (selectedPage) {
 selectedPage. classList. add("نشط");
 selectedPage. أسلوب. setProperty("display", "block", "important");
    }
 وثيقة. querySelectorAll(".navbar button"). forEach(دالة (btn) {
        Const OnClick = BTN. getAttribute("onclick") || "";
        إذا (onclick.indexOf("showPage") !== -1) {
 بالمناسبة. classList. إزالة("نشط"));
            إذا (onclick.indexOf("'" + صفحة + "'"") !== -1 || Onclick. indexOf('"' + صفحة + '"'') !== -1) {
 بالمناسبة. classList. add("نشط");
            }
        }
    });
    try { if (typeof updateDashboard === "function") updateDashboard(); } الصيد (ه) {}
    حاول { إذا (نوع resolveIdbImages === "function") resolveIdbImages(); } الصيد (ه) {}
}

/* ====== رؤوس الجداول ====== */
الدالة ensureTableHeaders(bodyId, headers) {
    const bodyEl = document. getElementById(bodyId);
    إذا (!bodyEl) عاد فارغا;
    لتكن parentTable = null، tbody = bodyEl;
    إذا (bodyEl.اسم العلامة === "TABLE") {
        parentTable = bodyEl;
 tbody = bodyEl. querySelector("tbody");
        إذا (!tbody) { tbody = document.createElement("tbody"); جسدي. ملحق الطفل (tbody); }
    } else if (bodyEl.الاسم المعروف === "TBODY") {
 parentTable = bodyEl. الأقن("table"));
    }
    إذا (parentTable) {
        let thead = parentTable. querySelector("thead");
        إذا (!thead) { thead = المستند.createElement("thead"); parentTable. insertBefore(thead, parentTable.الطفل الأول); }
 تهيد. innerHTML = "<tr>" + الرؤوس. map(دالة (h) { return "<th>" + h + "</th>"; }). join("") + "</tr>";
    }
    إعادة الجسم؛
}

/* ====== رخص الإخلاء ====== */
حفظ دالة  غير متزامنة() {
    إذا (نافذة._savingClearance) العودة;
 نافذة. _savingClearance = صحيح;
    حاول {
        const permit = val("تصريح التصريح"). الترطيب();
        المقاول التابع = القيمة ("المقاول التصريحي"). الترطيب();
        const owner = val("clearanceOwner"). الترطيب();
        const location = val("clearanceLocation"). الترطيب();
        let missing = [];
        إذا كان (!التصريح) مفقودا. push("رقم التصريح");
        إذا كان (!المقاول) مفقودا. push("اسم المقاول");
        إذا كان (!المالك) مفقودا. الدفع ("الجهة المالكة"));
        إذا كان (!location) مفقودا. push("الموقع");
        إذا (مفقود.الطول > 0) { alert("يرجى تعبئة:\n" + مفقود.انضمام("\n")); عودة; }

        const imagesEl = document. getElementById("clearanceImages");
        // نسخ المراجع إلى مصفوفة عادية قبل أي مسح - حتى لا تضيع الملفات
        const filesList = imagesEl ؟ صور إل. الملفات : [];
        const files = [];
        ل (ليز i = 0؛ i < filesList.الطول؛ i++). push(filesList[i]);
        const hasNewFiles = files. الطول > 0;
        setSaveBusy(true);
        const localImages = hasNewFiles ؟ انتظر readImagesFast(files) : [];
        const data = { تصريح، مقاول، مالك، موقع، صور: localImages };
        let oldId = null، oldImages = [];

        إذا (editingClearance >= 0) {
            const old = التصاريح التصريفية [تحريرClearance] || {};
 oldId = قديم. id || فارغ;
 oldImages = قديم. صور || [];
            if (localImages.length === 0) data.images = oldImages;
            data.id = oldId;
            clearances[editingClearance] = data;
            editingClearance = -1;
        } else { clearances.push(data); }

        try { localStorage.setItem("clearances", JSON.stringify(clearances)); } catch(e){}
        clearClearance(); renderClearances(); updateDashboard();
        showToast("جارٍ الحفظ على السحابة... ⏳", "success");

        (async function () {
            try {
                if (hasNewFiles) { data.images = await uploadImagesInBackground(files, localImages); }
                let cloudOk = false;
                if (oldId) {
                    const ok = await dbUpdate("clearances", oldId, clearanceToRow(data));
                    if (ok) cloudOk = true;
                    else { const ins = await dbInsert("clearances", clearanceToRow(data)); if (ins && ins.id) { data.id = ins.id; cloudOk = true; } }
                } else {
                    const ins = await dbInsert("clearances", clearanceToRow(data));
                    if (ins && ins.id) { data.id = ins.id; cloudOk = true; }
                }
                try { localStorage.setItem("clearances", JSON.stringify(clearances)); } catch(e){}
                renderClearances();
                if (cloudOk) showToast("تم الحفظ على السحابة ☁️✅", "success");
                else showToast("تم الحفظ محلياً ⚠️", "warn");
            } catch (e) { console.error(e); showToast("فشل الرفع للسحابة ❌", "error"); }
        })();
    } catch (error) { console.error(error); showToast("خطأ: " + error.message, "error"); }
    finally { setSaveBusy(false); window._savingClearance = false; }
}
function clearClearance() {
    ["clearancePermit", "clearanceContractor", "clearanceOwner", "clearanceLocation"].forEach(function (id) { setVal(id, ""); });
    const images = document.getElementById("clearanceImages"); if (images) images.value = "";
    editingClearance = -1;
}
function renderClearances(data) {
    data = data || clearances;
    const tbody = ensureTableHeaders("clearanceTable", ["رقم التصريح", "اسم المقاول", "الجهة المالكة", "الموقع", "الصور", "الإجراءات"]);
    if (!tbody) return;
    if (data.length === 0) { tbody.innerHTML = '<tr><td colspan="6">لا توجد رخص إخلاء مسجلة</td></tr>'; return; }
    let html = "";
    data.forEach(function (item) {
        const idx = clearances.indexOf(item);
        let imagesHTML = "";
        if (item.images && item.images.length > 0) { item.images.forEach(function (img) { imagesHTML += imageThumb(img, "صورة"); }); }
        else imagesHTML = "<span>لا توجد صور</span>";
        html += '<tr><td>' + (item.permit || "") + '</td><td>' + (item.contractor || "") + '</td><td>' + (item.owner || "") + '</td><td>' + (item.location || "") + '</td><td>' + imagesHTML + '</td><td><button class="edit" onclick="editClearance(' + idx + ')">تعديل</button> <button class="delete" onclick="deleteClearance(' + idx + ')">حذف</button></td></tr>';
    });
    tbody.innerHTML = html;
    setTimeout(function () { try { resolveIdbImages(); } catch (e) {} }, 50);
}
function searchClearance() {
    const input = document.getElementById("clearanceSearch");
    const result = document. getElementById("clearanceSearchResult");
    إذا كان (!input || !result) يعاد;
    قيمة const = المدخلات. قيمة. trim(). toLowerCase();
    إذا (!value) { result.innerHTML = '<div class="search-error">اكتب رقم رخصة الإخلاء</div>'; renderClearances(); عودة; }
    const results = التصاريح. filter(دالة (عنصر) { إرجاع String(item.تصريح || ""). toLowerCase(). يشمل (قيمة)؛ });
    إذا (النتائج.الطول === 0) { النتيجة.innerHTML = '<div class="search-error">لم يتم العثور</div>'; renderClearances([]); عودة; }
 النتيجة. innerHTML = '<div class="search-success">تم العثور على ' + results. الطول + '</div>';
    renderClearances(results);
}
الدالة clearClearanceSearch() {
    const input = المستند. getElementById("clearanceSearch"); const result = document. getElementById("clearanceSearchResult");
    إذا كان (input) input. القيمة = ""; إذا كانت (النتيجة) نتيجة. innerHTML = ""; renderClearances();
}
دالة editClearance(index) {
    const item = تصاريح [index]; إذا كان (!item) يعود;
    setVal("تصريح التصريح"، العنصر.تصريح); setVal("مقاول التصريح"، عنصر.مقاول);
    setVal("clearanceOwner"، عنصر.المالك); setVal("clearanceLocation"، عنصر.الموقع);
 editingClearance = index; showPage("تصريح");
 نافذة. scrollTo({ top: 0, السلوك: "smooth" });
}
دالة غير متزامنة حذف التصفية(فهرس) {
    إذا (!confirm("هل تريد حذف رخصة الإخلاء؟")) عودة;
    const item = تصاريح [index];
 التصاريح. الوصلا(الفهرس، 1);
    جرب { localStorage.setItem("التصاريح"، JSON.stringify (تصريحات)); } catch(e){}
    renderClearances(); تحديث لوحة التحكم();
    showToast("تم حذف الرخصة ✅ ", "success");
    (دالة غير متزامنة () {
        حاول {
            إذا (item &&array.isArray(عنصر.صور)) { ل (const img للعنصر.images) { إذا (isIdbRef(img)) { try { waitit idbDelete(idbKeyFromRef(img)); } catch(e){} } }
            إذا (العنصر & & العنصر.id) { try { waitit dbDelete("clearances"، العنصر.id); }catch(e){} }
        } catch (e) { console.warn(e); }
    })();
}

/* ====== رخص الطوارئ ====== */
دالة غير متزامنة حفظ الطوارئ() {
    إذا (نافذة._savingEmergency) إرجاع;
    window._savingEmergency = true;
    try {
        const permit = val("emergencyPermit").trim();
        const contractor = val("emergencyContractor").trim();
        const owner = val("emergencyOwner").trim();
        const labReceive = val("labReceiveDate");
        const start = val("workStartDate");
        const end = val("workEndDate");
        const location = val("emergencyLocation").trim();
        let missing = [];
        if (!permit) missing.push("رقم التصريح");
        if (!contractor) missing.push("اسم المقاول");
        if (!owner) missing.push("الجهة المالكة");
        if (missing.length > 0) { alert("يرجى تعبئة:\n" + missing.join("\n")); return; }

        const imagesEl = document.getElementById("emergencyImages");
        // نسخ المراجع إلى مصفوفة عادية قبل أي مسح - حتى لا تضيع الملفات
        const filesList = imagesEl ? imagesEl.files : [];
        const files = [];
        for (let i = 0; i < filesList.length; i++) files.push(filesList[i]);
        const hasNewFiles = files.length > 0;
        setSaveBusy(true);
        const localImages = hasNewFiles ? await readImagesFast(files) : [];
        const data = { permit, contractor, owner, labReceive, start, end, location, images: localImages };
        let oldId = null, oldImages = [];

        if (editingEmergency >= 0) {
            const old = emergencies[editingEmergency] || {};
            oldId = old.id || null; oldImages = old.images || [];
            if (localImages.length === 0) data.images = oldImages;
            data.id = oldId;
 الطوارئ[تحرير_الطوارئ] = بيانات;
 التحرير الطوارئ = -1;
        } else { حالات الطوارئ.push(data); }

        جرب { localStorage.setItem("حالات الطوارئ"، JSON.stringify (حالات الطوارئ)); } catch(e){}
        clearEmergency(); renderEmergencies(); تحديث لوحة التحكم();
        showToast("جارٍ الحفظ على السحابة... ⏳ ", "نجاح");

        (دالة غير متزامنة () {
            حاول {
                إذا كان (hasNewFiles) { data.images = انتظار uploadImagesInBackground(files, localImages); }
                دع cloudOk = خطأ;
                إذا (oldId) {
                    const ok = waitit dbUpdate("emergency situations", oldId, emergencyToRow(data));
                    إذا (ok) cloudOk = true;
                    else { const ins = waitit dbInsert("emergency cases", emergencyToRow(data)); إذا (INS & INS.ID) { DATA.id = ins.id; cloudOk = true; } }
                } غير {
                    const ins = waitit dbInsert("حالات الطوارئ"، emergencyToRow(data));
                    إذا (INS & INS.ID) { DATA.id = ins.id; cloudOk = true; }
                }
                جرب { localStorage.setItem("حالات الطوارئ"، JSON.stringify (حالات الطوارئ)); } catch(e){}
                عرضحالات الطوارئ();
                إذا (cloudOk) showToast("تم الحفظ على السحابة ☁️✅ ", "success");
                else showToast("تم الحفظ محلياً"⚠️, "تحذير");
            } catch (e) { console.error(e); showToast("فشل الرفع ❌ ", "error"); }
        })();
    } catch (خطأ) { console.خطأ (خطأ); showToast("خطأ: " + خطأ.رسالة، "خطأ"); }
    وأخيرا { setSaveBusy(false)؛ نافذة._savingEmergency = خطأ; }
}
الدالة clearEmergency() {
    ["تصريح الطوارئ"، "مقاول الطوارئ"، "مالك الطوارئ"، "تاريخ استلام المختبر"، "تاريخ بدء العمل"، "تاريخ نهاية العمل"، "موقع الطوارئ"]. forEach(دالة (id) { setVal(id, ""); });
    const images = document. getElementById("emergencyImages"); إذا (صور) صور. القيمة = "";
 التحرير الطوارئ = -1;
}
عرض الدالة Emergencies(data) {
 البيانات = البيانات || الطوارئ؛
    const tbody = ensureTableHeaders("emergencyTable", ["رقم التصريح", "اسم المقاول", "الجهة المالكة", "تاريخ الاستلام", "بداية العمل", "انتهاء العمل", "الموقع", "الصور", "الإجراءات"]);
    إذا (!tbody) أعدت;
    إذا (data.الطول === 0) { tbody.innerHTML = '<tr><td colspan="9">لا توجد رخص طوارئ</td></tr>'; عودة; }
    let html = "";
    data.forEach(function (item) {
        const idx = emergencies.indexOf(item);
        let imagesHTML = "";
        if (item.images && item.images.length > 0) { item.images.forEach(function (img) { imagesHTML += imageThumb(img, "صورة"); }); }
        else imagesHTML = "<span>لا توجد صور</span>";
        html += '<tr><td>' + (item.permit || "") + '</td><td>' + (item.contractor || "") + '</td><td>' + (item.owner || "") + '</td><td>' + (item.labReceive || "") + '</td><td>' + (item.start || "") + '</td><td>' + (item.end || "") + '</td><td>' + (item.location || "") + '</td><td>' + imagesHTML + '</td><td><button class="edit" onclick="editEmergency(' + idx + ')">تعديل</button> <button class="delete" onclick="deleteEmergency(' + idx + ')">حذف</button></td></tr>';
    });
 تبودي. innerHTML = html;
    setTimeout(دالة () { try { resolveIdbImages(); } الصيد (ه) {} }، 50);
}
بحث الدالة الطوارئ() {
    const input = المستند. getElementById("emergencySearch");
    const result = document. getElementById("emergencySearchResult");
    إذا كان (!input || !result) يعاد;
    قيمة const = المدخلات. قيمة. trim(). toLowerCase();
    إذا (!value) { result.innerHTML = '<div class="search-error">اكتب رقم رخصة الطوارئ</div>'; renderEmergencies(); عودة; }
    نتائج const = حالات الطوارئ. filter(دالة (عنصر) { إرجاع String(item.تصريح || ""). toLowerCase(). يشمل (قيمة)؛ });
    إذا (النتائج.الطول === 0) { النتيجة.innerHTML = '<div class="search-error">لم يتم العثور</div>'; renderEmergencies([]); عودة; }
 النتيجة. innerHTML = '<div class="search-success">تم العثور على ' + results. الطول + '</div>';
    renderEmergencies(results);
}
الدالة clearEmergencySearch() {
    const input = المستند. getElementById("emergencySearch"); const result = document. getElementById("emergencySearchResult");
    إذا كان (input) input. القيمة = ""; إذا كانت (النتيجة) نتيجة. innerHTML = ""; عرضحالات الطوارئ();
}
دالة editEmergency(index) {
    const item = حالات الطوارئ [index]; إذا كان (!item) يعود;
    setVal("تصريح الطوارئ"، العنصر.تصريح); setVal("مقاول الطوارئ"، العنصر.مقاول);
    setVal("troublencyOwner"، عنصر.المالك); setVal("labReceiveDate"، عنصر.لاب استلام);
    setVal("workStartDate"، عنصر.بداية); setVal("workEndDate"، عنصر.النهاية);
    setVal("موقع الطوارئ"، العنصر.الموقع);
 editingEmergency = index; showPage("حالة طارئة");
 نافذة. scrollTo({ top: 0, السلوك: "smooth" });
}
دالة async deleteEmergency(index) {
    إذا (!confirm("هل تريد حذف رخصة الطوارئ؟")) عودة;
    const item = حالات الطوارئ [index];
 الطوارئ. الوصلا(الفهرس، 1);
    جرب { localStorage.setItem("حالات الطوارئ"، JSON.stringify (حالات الطوارئ)); } catch(e){}
    renderEmergencies(); تحديث لوحة التحكم();
    showToast("تم الحذف ✅ ", "success");
    (دالة غير متزامنة () {
        حاول {
            إذا (item &&array.isArray(عنصر.صور)) { ل (const img للعنصر.images) { إذا (isIdbRef(img)) { try { waitit idbDelete(idbKeyFromRef(img)); } catch(e){} } }
            if (item && item.id) { try { await dbDelete("emergencies", item.id); } catch(e){} }
        } catch (e) {}
    })();
}

/* ====== الملاحظات ====== */
function setNoteType(type) {
    const noteType = document.getElementById("noteType");
    if (noteType) noteType.value = type;
 وثيقة. querySelectorAll(".note-types button"). forEach(دالة (b) { b.classList.إزالة("نشط")); });
 وثيقة. querySelectorAll(".note-types button"). forEach(دالة (b) { إذا (b.textContent.trim() === type) b.classList. add("نشط"); });
}
دالة غير متزامنة حفظ Note() {
    إذا (نافذة._savingNote) العودة;
 نافذة. _savingNote = صحيح;
    حاول {
        const date = val("noteDate");
        const permit = val("notePermit"). الترطيب();
        المقاول التابع = القيمة ("المقاول الملاحظ"). الترطيب();
        const owner = val("noteOwner"). الترطيب();
        const reason = val("noteReason"). الترطيب();
        const action = val("noteAction"). الترطيب();
        const type = val("noteType") || "مشاريع الأمانة";
        let missing = [];
        إذا كان (!date) مفقودا. push("تاريخ الملاحظة");
        إذا كان (!التصريح) مفقودا. push("رقم التصريح");
        إذا كان (!المقاول) مفقودا. push("اسم المقاول");
        إذا كان (!المالك) مفقودا. الدفع ("الجهة المالكة"));
        إذا كان (!السبب) مفقودا. push("أسباب الرفض");
        إذا كان (!action) مفقودا. push("الإجراء المتخذ");
        إذا (مفقود.الطول > 0) { alert("يرجى تعبئة:\n" + مفقود.انضمام("\n")); عودة; }

        let oldNote = null;
        إذا (تحريرملاحظة >= 0) قديمملاحظة = ملاحظات[تحريرملاحظة] || فارغ;
        التقاط المراجع إلى File قبل أي مسح - حتى لا تضيع الملفات
        const قبل El = document. getElementById("beforeImage");
        const afterEl = document. getElementById("afterImage");
        const beforeFile = (قبل El & قبل El.الملفات &&BEFOREEl. الملفات. الطول > 0) ؟ قبل إل. ملفات[0] : null;
        const afterFile = (afterEl و & afterEl.الملفات وبعد El. الملفات. الطول > 0) ؟ بعد إل. ملفات[0] : null;
        setSaveBusy(true);
        const [beforeLocal, afterLocal] = انتظار وعد. all([readImageFast(beforeFile), readImageFast(afterFile)]);
        const قبل الصورة = قبل المحلية || (أولدنوت؟ أولدنوت. قبل || "" : "");
        const afterImage = afterLocal || (أولدنوت؟ أولدنوت. بعد || "" : "");
        cont complete = afterImage !== "";
        const data = { النوع، التاريخ، التصريح، المقاول، المالك، السبب، الإجراء، قبل: قبل الصورة، بعد: بعد الصورة، مكتمل };
        let oldId = null;
        إذا (تحريرملاحظة >= 0) {
            القائل القديم = ملاحظات[تحريرملاحظة] || {};
 oldId = قديم. id || null; البيانات. id = oldId;
 ملاحظات[تحريرملاحظة] = بيانات؛ تحرير ملاحظة = -1;
        } else { notes.push(data); }

        جرب { localStorage.setItem("notes"، JSON.stringify (notes)); } catch(e){}
        clearNote(); renderNotes(); تحديث لوحة التحكم();
        showToast("جارٍ الحفظ على السحابة... ⏳ ", "نجاح");

        (دالة غير متزامنة () {
            حاول {
                const [قبل السحابة، بعد السحابة] = انتظار الوعد. الكل([
 قبل الملف ؟ uploadSingleImageFast(beforeFile) : وعد. resolve(""),
 afterFile ؟ uploadSingleImageFast(afterFile) : وعد. حل("")
                ]);
                إذا (beforeFile) { إذا (قبل السحابة) data.قبل = قبل سحابة؛ else { const r = await storeImageInIdb(beforeLocal); data.قبل = r || قبل Local؛ } }
                إذا (afterFile) { إذا (afterCloud) data.after = afterCloud; else { const r = await storeImageInIdb(afterLocal); data.بعد = r || afterLocal؛ } }
                دع cloudOk = خطأ;
                إذا (oldId) {
                    const ok = waitit dbUpdate("notes", oldId, noteToRow(data));
                    إذا (ok) cloudOk = true;
                    else { const ins = waitit dbInsert("notes", noteToRow(data)); إذا (INS & INS.ID) { DATA.id = ins.id; cloudOk = true; } }
                } غير {
                    const ins = waitit dbInsert("notes", noteToRow(data));
                    إذا (INS & INS.ID) { DATA.id = ins.id; cloudOk = true; }
                }
                جرب { localStorage.setItem("notes"، JSON.stringify (notes)); } catch(e){}
                renderNotes();
                إذا (cloudOk) showToast("تم الحفظ على السحابة ☁️✅ ", "success");
                else showToast("تم الحفظ محلياً"⚠️, "تحذير");
            } catch (e) { console.error(e); showToast("فشل الرفع ❌ ", "error"); }
        })();
    } catch (خطأ) { console.خطأ (خطأ); showToast("خطأ: " + خطأ.رسالة، "خطأ"); }
    وأخيرا { setSaveBusy(false)؛ نافذة._savingNote = خطأ; }
}
الدالة clearNote() {
    ["noteDate"، "notePermit"، "noteContractor"، "noteOwner"، "noteReason"]. forEach(دالة (id) { setVal(id, ""); });
    const before = document. getElementById("قبل الصورة"); const after = document. getElementById("afterImage");
    إذا (قبل) قبل. القيمة = ""; إذا (بعد) بعد ذلك. القيمة = "";
    setVal("noteAction"، DEFAULT_ACTION_TEXT); setVal("noteType", "مشاريع الأمانة");
 وثيقة. querySelectorAll(".note-types button"). forEach(دالة (b) { b.classList.إزالة("نشط")); });
 تحرير ملاحظة = -1;
}
أيام الدالة Passed(date) {
    إذا (!date) أعد 0;
    const today = new date(); اليوم. الساعات المحددة(0، 0، 0، 0);
    const d = تاريخ جديد (تاريخ)؛ d.set Hours(0، 0، 0، 0);
    أعد الرياضيات. الأرضية((اليوم - D) / (1000 * 60 * 60 * 24));
}
الدالة isLate(note) { إذا (ملاحظة.مكتمل) إرجاع خاطئ؛ أيام الإرجاع تم تمريرها (ملاحظة.التاريخ) >= 5; }
عرض الدالةملاحظات () {
    const tbody = document. getElementById("notesTable");
    إذا (!tbody) أعدت;
    إذا (!notes || notes).الطول === 0) { tbody.innerHTML = '<tr><td colspan="10">لا توجد ملاحظات</td></tr>'; عودة; }
    التصنيفات = ["مشاريع الأمانة"، "المياه الوطنية"، "الكهرباء"، "الاتصالات"، "مشاريع خاصة"];
    دع HTML = "";
 الفئات. forEach(دالة (فئة) {
        cont catNotes = notes. filter(دالة (عنصر) { return (عنصر.اكتب || "مشاريع الأمانة") === الفئة؛ });
        إذا (catNotes.الطول === 0) العودة;
 html += '<tr class="note-category-row"><td colspan="10" style="font-weight:bold; محاذاة النص: صحيح; الحشوة: 12 بكسل; الخلفية: #eaf3ee; اللون: #1d4d3d; الحافة السفلية: 2 بكسل #1d4d3d صلب؛ حجم الخط: 15px;" > 📁 ' + فئة + '</td></tr>';
 ملاحظات القط. forEach(دالة (عنصر) {
            const index = الملاحظات. indexOf(بند);
            const late = isLate(item);
            let status = item. هل تم الانتهاء منه؟ '<span class="status-done"> ✅ تم التعديل</span>' : (متأخر ؟ '<span class="status-open"> 🔴 متأخرة</span>' : '<span class="status-follow">قيد المتابعة</span>');
            let imagesHTML = "<span>لا توجد صور</span>";
            إذا (العنصر.قبل || العنصر. بعد) {
 صورHTML = "";
                إذا (العنصر.before) imagesHTML += '<div style="display:inline-block; محاذاة النص: الوسط; الهامش: 2px;" ><small>قبل</small><br>' + imageThumb(item.قبل ذلك، "صورة") + '</div>';
                إذا (العنصر.after) imagesHTML += '<div style="display:inline-block; محاذاة النص: الوسط; الهامش: 2px;" ><small>بعد</small><br>' + imageThumb(item.بعد، "صورة") + '</div>';
            }
 HTML += '<tr' + (متأخر؟ 'style="background:#fff0f0;"' : "") + '><td>' + (عنصر.تاريخ || """) + '</td><td>' + (عنصر.اكتب || "مشاريع الأمانة") + '</td><td>' + (عنصر.تصريح || """) + '</td><td>' + (بند.مقاول || """) + '</td><td>' + (عنصر.المالك || """) + '</td><td>' + (بند.السبب || """) + '</td><td>' + (عنصر.الإجراء || """) + '</td><td>' + الحالة + '</td><td>' + imagesHTML + '</td><td><button class="edit" onclick="editNote(' + index + ')">تعديل</button> <button class="delete" onclick="deleteNote(' + index + ')">حذف</button></td></tr>';
        });
    });
 تبودي. innerHTML = html;
    setTimeout(دالة () { try { resolveIdbImages(); } الصيد (ه) {} }، 50);
}
دالة editnote (index) {
    const item = notes[index]; إذا كان (!item) يعود;
    setVal("noteType"، عنصر.اكتب || "مشاريع الأمانة");
    setVal("noteDate"، عنصر.التاريخ); setVal("notePermit"، العنصر.تصريح);
    setVal("مقاول note"), عنصر.مقاول); setVal("noteOwner"، عنصر.المالك);
    setVal("noteReason"، عنصر.السبب); setVal("noteAction"), عنصر.الإجراء || DEFAULT_ACTION_TEXT);
 editingnote = فهرس; نوع setNoteType(item.اكتب || "مشاريع الأمانة");
    showPage("notes"); نافذة. scrollTo({ top: 0, السلوك: "smooth" });
}
دالة غير متزامنة حذف ملاحظة(فهرس) {
    إذا (!confirm("هل تريد حذف الملاحظة؟")) عودة;
    const item = notes[index];
 ملاحظات. الوصلا(الفهرس، 1);
    جرب { localStorage.setItem("notes"، JSON.stringify (notes)); } catch(e){}
    renderNotes(); تحديث لوحة التحكم();
    showToast("تم الحذف ✅ ", "success");
    (دالة غير متزامنة () {
        حاول {
            إذا (العنصر) {
                إذا (isIdbRef(item.before)) { try { waitit idbDelete(idbKeyFromRef(item.قبل)); }catch(e){} }
                إذا (isIdbRef(item.بعد)) { try { waitit idbDelete(idbKeyFromRef(item.بعد)); }catch(e){} }
            }
            إذا (العنصر & & العنصر.id) { try { waitit dbDelete("notes"، العنصر.id); }catch(e){} }
        } الصيد (ه) {}
    })();
}

/* ====== التنبيهات ولوحة المتابعة ====== */
تحديث الدالةتنبيهات () {
    Cont late = notes. filter(دالة (n) { return isLate(n); });
    const lateCounter = document. getElementById("lateNotesCount");
    const completedCounter = document. getElementById("completedNotesCount");
    const alertsBox = document. getElementById("alerts");
    إذا (عداد متأخر) عداد متأخر. innerText = متأخر. الطول;
    إذا كان (completedCounter) completedCounter. innerText = notes. filter(دالة (n) { تعيد n.completed; }). الطول;
    إذا عاد (!alertsBox);
    إذا (متأخر.الطول === 0) { alertsBox.innerHTML = "لا توجد ملاحظات متأخرة حالياً"; عودة; }
 alertsbox. innerHTML = "";
 متأخر. forEach(دالة (ملاحظة) {
        const days = daysMissed (ملاحظة.التاريخ); const index = الملاحظات. indexOf(ملاحظة)؛
 alertsbox. innerHTML += '<div class="alert-item"><strong> 🔴 ملاحظة تجاوزت 5 أيام</strong><br><br>تاريخ: ' + note. التاريخ + '<br>رقم التصريح: ' + ملاحظة. permit + '<br>المقاول: ' + ملاحظة. المقاول + '<br>التصنيف: ' + (ملاحظة.اكتب || "مشاريع الأمانة") + '<br>السبب: ' + ملاحظة. السبب + '<br>مضى: <strong>' + days + ' أيام</strong><br><br><button class="edit" onclick="editNote(' + index + ')">فتح الملاحظة</button></div>';
    });
}
تحديث الدالةلوحة() {
    const c = وثيقة. getElementById("clearanceCount");
    const e = وثيقة. getElementById("emergencyCount");
    إذا (ج) c.innerText = التصاريحات. الطول;
    إذا (ه) e.innerText = حالات الطوارئ. الطول;
    تحديث التنبيهات();
}

/* ====== ربط الأزرار تلقائياً ====== */
وظيفة autoWireButtons() {
    التوصيل إلى صفحة الأسلاك = [
        { pageId: "clearance", حفظ: حفظClearance, مسح: clearClearance, searchsearchClearance, resetSearch: clearClearanceSearch },
        { pageId: "emergency ngercy", حفظ: حفظ Emergency, clear: clearEmergency, search: searchEmergency, resetSearch: clearEmergencySearch },
        { pageId: "notes"، حفظ: حفظ ملاحظة، مسح: clearNote، البحث: null، إعادة التعيينالبحث: null }
    ];
 أسلاك الصفحة. forEach(دالة (w) {
        const page = document. getElementById(w.pageId);
        إذا (!page) أعد;
 الصفحة. querySelectorAll("button, input[type='button'], input[type='submit']"). forEach(دالة (btn) {
            إذا (بحسب التاريخgetAttribute("onclick") || بالمناسبة. مجموعة البيانات. autowireed) عودة;
            النص التابع = ((بالتميز.innerText || بالمناسبة. القيمة || """) + ""). الترطيب();
            إذا (نص.indexOf("حفظ") !== -1) {
 بالمناسبة. مجموعة البيانات. autoWired = "1"; بالمناسبة. مجموعة البيانات. wiredSave = "1";
 بالمناسبة. addEventListener("نقرة"), دالة (حدث) { حدث.preventDefault(); w.save(); });
            } else if (نص.indexOf("مسح") !== -1 || رسالة نصية. indexOf("تفريغ") !== -1 || رسالة نصية. indexOf("جديد") !== -1) {
 بالمناسبة. مجموعة البيانات. autoWired = "1";
 بالمناسبة. addEventListener("نقرة"), دالة (حدث) { حدث.preventDefault(); w.clear(); });
            } else if (نص.indexOf("بحث") !== -1 && w.search) {
 بالمناسبة. مجموعة البيانات. autoWired = "1";
 بالمناسبة. addEventListener("نقرة"), دالة (حدث) { حدث.preventDefault(); w.search(); });
            } else if ((نص.indexOf("الكل") !== -1 || رسالة نصية. indexOf("إلغاء") !== -1) && w.resetSearch) {
 بالمناسبة. مجموعة البيانات. autoWired = "1";
 بالمناسبة. addEventListener("نقرة"), دالة (حدث) { حدث.preventDefault(); w.resetSearch(); });
            }
        });
    });
}
دالة addExportButtons() {
    const configs = [
        { pageId: "clearance"، الأزرار: [{ text: " 📥 Excel", handler: function () { exportClearancesToExcel(); } }, { text: " 📄 PDF", handler: function () { exportClearancesToPDF(this); } }] },
        { pageId: "emergency"، الأزرار: [{ text: " 📥 Excel", handler: function () { exportEmergenciesToExcel(); } }, { text: " 📄 PDF", handler: function () { exportEmergenciesToPDF(this); } }] },
        { pageId: "notes", buttons: [{ text: " 📥 Excel", handler: function () { exportNotesToExcel(); } }, { text: " 📄 PDF", handler: function () { exportNotesToPDF(this); } }] }
    ];
 التكوينات. forEach(دالة (cfg) {
        const page = document. getElementById(cfg.pageId); إذا (!page) أعد;
        ليكن موجودا = خطأ;
 الصفحة. querySelectorAll("button"). forEach(دالة (btn) {
            محتوى المؤتمر = (بالتميز.getAttribute("onclick") || """) + (على المناسبة. محتوى نصي || "");
            إذا (محتوى.indexOf("export") !== -1 || راض. indexOf("تصدير") !== -1) موجود = true;
        });
        إذا (موجود) أعد;
        const bar = document. createElement("div");
 بار. أسلوب. cssText = "display:flex; الفجوة: 8 بكسل؛ لف مرن: لف؛ الهامش: 10px 0; الحشوة: 10 بكسل; خلفية: #f4f7f5; نصف قطر الحدود: 10px;";
 cfg. أزرار. forEach(دالة (b) {
            const btn = وثيقة. createElement("button");
 بالمناسبة. النوع = "زر"; بالمناسبة. innerText = b.text;
 بالمناسبة. أسلوب. cssText = "خلفية:#173f32; اللون: #fff; الحدود: لا شيء؛ الحشوة: 9 بكسل 18 بكسل; نصف قطر الحدود: 8 بكسل; المؤشر: المؤشر؛ حجم الخط: 14 بكسل; font-family:inherit; الحد الأدنى للارتفاع: 44 بكسل؛;
 بالمناسبة. addEventListener("click", b.handler);
 بار. appendChild (btn);
        });
 الصفحة. insertBefore(شريط، صفحة).الطفل الأول);
    });
}

/* ====== تصدير Excel/PDF (بدائل محلية) ====== */
نافذة. XLSX = {
    المنفعات: {
        json_to_sheet: دالة (d) { إرجاع d || []; },
        book_new: دالة () { إرجاع { Sheets: {}, SheetNames: [], _data: [] }; },
        book_append_sheet: دالة (wb, ws, n) { wb.الأوراق[n] = ws; WB. SheetNames. push(n)؛ WB. _data = ws; }
    },
    writeFile: دالة (wb, fn) {
        var csv = '\uFEFF';
        إذا (WB._data & wb. _data. الطول) {
            مفاتيح var = الكائن. مفاتيح (WB._data[0]);
 مفاتيح CSV += join(',') + '\n';
 WB. _data. forEach(دالة (r) { csv += مفاتيح.map(دالة (k) { إرجاع '"' + String(r[k] || ''). replace(/"/g, '""') + '"''; }). join(',') + '\n'; });
        }
        var blob = الكتلة الجديدة ([csv], { النوع: 'text/csv; charset=utf-8;' });
        var url = URL. createObjectURL(blob);
        var a = مستند. createElement('a');
 a.href = الرابط; a.download = fn.replace('.xlsx', '.csv');
 وثيقة. الجسد. الملحق طفل(a)؛ a.click(); وثيقة. الجسد. removeChild(a);
    }
};
نافذة. html2pdf = دالة () { إرجاع { مجموعة: دالة () { إرجاع هذا; }، من: دالة () { إرجاع هذا; }، حفظ: دالة () { إرجاع وعد.حل(); } }; };
دالة تصدير تاريخ() {
    var d = تاريخ جديد ();
    إرجاع d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)). slice(-2) + "-" + ("0" + d.getDate()). شريحة (-2);
}
 دالة noteStatusText(item) { إذا (item.مكتمل) إرجاع "تم التعديل"; إذا (isLate(item)) تعيد "متأخرة"; إرجاع "قيد المتابعة"; }
دالة loadImageAsDataUrl(url) {
    إرجاع دالة جديدة Promise((resolve) {
        حاول {
            const img = صورة جديدة(); img. crossOrigin = "مجهول";
 img. التحميل = الدالة () {
                حاول {
                    const canvas = المستند. createElement("canvas");
                    const maxDim = 900;
                    مقياس الكونست = الرياضيات. min(1، maxDim / Math.ماكس (الصورة.العرض، الصورة. الطول الطبيعي));
 قماش. العرض = الرياضيات. دائري (صورة مصغرة.naturalWidth * scale);
 قماش. الطول = الرياضيات. دائري (صورة مصغرة.naturalHeight * scale);
                    const ctx = القماش. getContext("2d");
 CTX. fillStyle = "#ffffff"; CTX. fillRect(0, 0, canvas.العرض، القماش. الارتفاع);
 CTX. drawImage(img، 0، 0، قماش.العرض، القماش. الارتفاع);
                    ريزليف(كانفاس.toDataURL("image/jpeg", 0.85));
                } catch (e) { resolve(""); }
            };
 img. onerror = دالة () { حل(""); };
 img. src = الرابط;
        } catch (e) { resolve(""); }
    });
}
دالة async resolveImageForExport(مرجع) {
    حاول {
        إذا (!ref) عود "";
        إذا (isIdbRef(ref)) يعود في انتظار idbGet(idbKeyFromRef(ref)) || "";
        إذا (ref.indexOf("data:") === 0) إرجاع ref;
        try { const res = انتظار الجلب (ref); إذا (res.ok) { const blob = انتظار res.blob(); const dataUrl = await blobToDataUrl(blob); إذا كانت (dataUrl) تعيد dataUrl; } } catch (e) {}
        return waitit loadImageAsDataUrl(ref);
    } catch (e) { return ""; }
}
دالة async resolveExportItems(items) {
    const out = [];
    ل (const عنصر العناصر) {
        const copy = كائن. assign({}، العنصر);
        إذا (مصفوفة.isArray(copy.images)) { const imgs = []; ل (كما في صورة copy.images) imgs. push(انتظار resolveImageForExport(img)); copy.images = imgs; }
        إذا (copy.before) copy.before = انتظار resolveImageForExport(copy.before);
        إذا (copy.after) copy.after = انتظار resolveImageForExport(copy.after);
 اخرج. push(copy);
    }
    العودة إلى الخارج؛
}
var PDF_TH = "الحشوة:8px; الحدود: 1px صلب #999; خلفية: #173f32; اللون: #fff; حجم الخط: 12 بكسل; محاذاة النص: الوسط؛";
var PDF_TD = "الحشوة:6px 8px;border:1px صلب #999; حجم الخط: 12px;";
var PDF_TD_CENTER = "الحشوة:6px 8px;border:1px solid #999; حجم الخط: 12 بكسل; محاذاة النص: الوسط؛";
الوظيفة pdfReportHeader(عنوان، معلومات) {
    إرجاع '<div dir="rtl" style="font-family:Arial,sans-serif;" ><div style="text-align:center; الحافة السفلية: 3 بكسل #173f32 صلب؛ الحشوة القاعية: 8 بكسل; الهامش السفلي: 12px;" ><نمط h2="color:#173f32; الهامش: 0;" >نظام مختبر جودة المشاريع</h2><h3 style="color:#333; الهامش: 8 بكسل 0 4 بكسل؛" >' + العنوان + '</h3><p style="color:#666; الهامش: 0; حجم الخط: 12px;" >' + معلومات + ' | ' + exportDate() + '</p></div>';
}
نافذة. generatePDFFromHTML = دالة (المحتوى، اسم الملف، الاتجاه، btn) {
    إذا (btn) { btn.معطل = صحيح؛ بالمناسبة. setAttribute("data-old-text"، btn.innerText); بالمناسبة. innerText = "جاري..."; }
    حاول {
        var printArea = المستند. getElementById("printArea");
        إذا (!printArea) { printArea = document.createElement("div"); منطقة الطباعة. id = "printArea"; وثيقة. الجسد. appendChild (منطقة الطباعة)؛ }
 منطقة الطباعة. innerHTML = المحتوى;
        var st = وثيقة. getElementById("printStyle");
        إذا (!st) { st = وثيقة.createElement("style"); st.id = "printStyle"; وثيقة. الرأس. appendChild(st)؛ }
 st.innerHTML = "@media print{body *{visibility:hidden !important;}#printArea,#printArea *{الظهور: مرئي !مهم؛}#printArea{position:absolute; يسار: 0; الأعلى: 0; العرض: 100٪; الحشوة: 15 بكسل; الخلفية: #fff;}table{width:100٪ !مهم; border-collapse:collapse;}tr{فاصل صفحة-داخل:تجنب;}thead{display:table-header-group;}@page{الهامش: 1 سم؛ الحجم: A4 " + (الاتجاه === "المشهد الطبيعي" ؟ "landscape" : "portrait") + ";}}@media الشاشة{#printArea{display:none;}}";
        var imgs = منطقة الطباعة (printArea). querySelectorAll("img");
        var promises = مصفوفة. من (imgs). map(دالة (img) {
            إذا (الصورة.complete و & img. NaturalWidth > 0) إرجاع وعد. حل();
            إرجاع Promise(دالة جديدة (الحل) { img.التحميل = العزيمة; img. onerror = الحل؛ setTimeout(resolve, 8000); });
        });
        أعدك. الجميع (الوعود). ثم(دالة () {
            setTimeout(دالة () {
                جرب { window.print(); } catch (e) { console.error(e); }
                إذا (btn) { btn.معطل = خاطئ; بالمناسبة. innerText = btn. getAttribute("data-old-script"); }
 }، 300);
        });
    } catch (e) { console.error(e); إذا (btn) { btn.معطل = خاطئ; بالمناسبة. innerText = btn. getAttribute("data-old-script"); } }
};
دالة downloadExcel(rows, sheetName, cols, filename) {
    var ws = XLSX. الخدمات. json_to_sheet(صفوف)؛ ws["!cols"] = cols;
    var wb = XLSX. الخدمات. book_new(); XLSX. الخدمات. book_append_sheet(wb, ws, sheetName);
    إذا (!wb.Workbook) wb. المصنف = {}; إذا (!wb.كتاب العمل. الإطلالات) WB. كتاب العمل. المشاهدات = []; WB. كتاب العمل. المشاهد. push({ RTL: true });
    XLSX. writeFile(wb، اسم الملف);
}
تصدير الدالةClearancesToExcel () {
    إذا (التصاريح.الطول === 0) { alert("لا توجد رخص"); عودة; }
    downloadExcel (التصاريح).map(دالة (item, i) { إرجاع { "م": i + 1, "رقم التصريح": item.تصريح || ""، "اسم المقاول": العنصر. مقاول || ""، "الجهة المالكة": العنصر. المالك || ""، "الموقع": عنصر. الموقع || """, "عدد الصور": (العنصر.صور || []). الطول }; }), "رخص الإخلاء", [{ wch: 5 }, { wch: 18 }, { wch: 28 }, { wch: 28 }, { wch: 32 }, { wch: 10 }  ], "رخص_الإخلاء_" + exportDate() + ".xlsx");
}
async function exportClearancesToPDF(btn) {
    if (clearances.length === 0) { alert("لا توجد رخص"); return; }
    var data = await resolveExportItems(clearances); var rows = "";
    data.forEach(function (item, i) {
        var imagesHTML = "";
        (item.images || []).forEach(function (img) { if (img) imagesHTML += '<img src="' + img + '" style="width:60px;height:60px;object-fit:cover;border-radius:4px;margin:2px;">'; });
        if (!imagesHTML) imagesHTML = '<span style="color:#999;font-size:11px;">لا توجد صور</span>';
        rows += '<tr><td style="' + PDF_TD_CENTER + '">' + (i + 1) + '</td><td style="' + PDF_TD + '">' + (item.permit || "") + '</td><td style="' + PDF_TD + '">' + (item.contractor || "") + '</td><td style="' + PDF_TD + '">' + (item.owner || "") + '</td><td style="' + PDF_TD + '">' + (item.location || "") + '</td><td style="' + PDF_TD + '">' + imagesHTML + '</td></tr>';
    });
    window.generatePDFFromHTML(pdfReportHeader("تقرير رخص الإخلاء", "إجمالي: " + clearances.length) + '<table style="width:100%;border-collapse:collapse;"><thead><tr><th style="' + PDF_TH + '">م</th><th style="' + PDF_TH + '">رقم التصريح</th><th style="' + PDF_TH + '">اسم المقاول</th><th style="' + PDF_TH + '">الجهة المالكة</th><th style="' + PDF_TH + '">الموقع</th><th style="' + PDF_TH + '">الصور</th></tr></thead><tbody>' + rows + '</tbody></table></div>', "رخص_الإخلاء_" + exportDate() + ".pdf", "landscape", btn);
}
function exportEmergenciesToExcel() {
    if (emergencies.length === 0) { alert("لا توجد رخص"); return; }
    downloadExcel (حالات الطوارئ.map(دالة (item, i) { إرجاع { "م": i + 1, "رقم التصريح": item.تصريح || ""، "اسم المقاول": العنصر. مقاول || ""، "الجهة المالكة": العنصر. المالك || ""، "تاريخ الاستلام": عنصر. لاب استلام || ""، "بداية العمل": العنصر. ابدأ || ""، "انتهاء العمل": العنصر. النهاية || ""، "الموقع": عنصر. الموقع || """, "عدد الصور": (العنصر.صور || []). الطول }; })، "رخص الطوارئ", [{ wch: 5 }, { wch: 18 }, { wch: 25 }, { wch: 25 }, { wch: 20 }, { wch: 20 }, { wch: 20 }, { wch: 30 }, { wch: 10 }], "رخص_الطوارئ_" + exportDate() + ".xlsx");
}
تصدير دالة غير متزامنة EmergenciesToPDF(btn) {
    إذا (حالات الطوارئ.الطول === 0) { alert("لا توجد رخص"); عودة; }
    var data = انتظار resolveExportItems(حالات الطوارئ); صفوف var = "";
 البيانات. forEach(دالة (عنصر، i) {
        صور varHTML = "";
 (البند. صور || []). forEach(دالة (img) { إذا (img) imagesHTML += '<img src="' + img + '" style="width:60px; الارتفاع: 60 بكسل; ملاءمة للجسم: تغطية; نصف قطر الحدود: 4px; الهامش: 2px;" >'; });
        إذا (!imagesHTML) imagesHTML = '<span style="color:#999; حجم الخط: 11px;" >لا توجد صور</span>';
 الصفوف += '<tr><td style="' + PDF_TD_CENTER + '">' + (i + 1) + '</td><td style="' + PDF_TD + '">' + (عنصر.تصريح || """) + '</td><td style="' + PDF_TD + '">' + (عنصر.مقاول || """) + '</td><td style="' + PDF_TD + '">' + (عنصر.المالك || """) + '</td><td style="' + PDF_TD_CENTER + '">' + (عنصر.لاب استلام || """) + '</td><td style="' + PDF_TD_CENTER + '">' + (عنصر.ابدأ || """) + '</td><td style="' + PDF_TD_CENTER + '">' + (عنصر.النهاية || """) + '</td><td style="' + PDF_TD + '">' + (عنصر.الموقع || """) + '</td><td style="' + PDF_TD + '">' + imagesHTML + '</td></tr>';
    });
 نافذة. generate PDFFromHTML(pdfReportHeader("تقرير رخص الطوارئ", "إجمالي: " + حالات الطوارئ.الطول) + '<نمط الجدول="العرض:100٪; border-collapse:collapse;" ><thead><tr><th style="' + PDF_TH + '">م</th><th style="' + PDF_TH + '">رقم التصريح</th><th style="' + PDF_TH + '">اسم المقاول</th><th style="' + PDF_TH + '">الجهة المالكة</th><th style="' + PDF_TH + '">الاستلام</th><th style="' + PDF_TH + '">البداية</th><th style="' + PDF_TH + '">النهاية</th><th style="' + PDF_TH + '">الموقع</th><th style="' + PDF_TH + '">الصور</th></tr></thead><tbody>' + صفوف + '</tbody></table></div>', "رخص_الطوارئ_" + exportDate() + ".pdf",  "منظر طبيعي"، بالمناسبة);
}
function exportNotesToExcel() {
    if (notes.length === 0) { alert("لا توجد ملاحظات"); return; }
    downloadExcel(notes.map(function (item, i) { return { "م": i + 1, "التصنيف": item.type || "مشاريع الأمانة", "التاريخ": item.date || "", "رقم التصريح": item.permit || "", "اسم المقاول": item.contractor || "", "الجهة المالكة": item.owner || "", "أسباب الرفض": item.reason || "", "الإجراء المتخذ": item.action || "", "الحالة": noteStatusText(item) }; }), "الملاحظات", [{ wch: 5 }, { wch: 16 }, { wch: 14 }, { wch: 18 }, { wch: 25 }, { wch: 25 }, { wch: 30 }, { wch: 30 }, { wch: 14 }], "الملاحظات_" + exportDate() + ".xlsx");
}
async function exportNotesToPDF(btn) {
    if (notes.length === 0) { alert("لا توجد ملاحظات"); return; }
    var lateCount = 0; notes.forEach(function (item) { if (isLate(item)) lateCount++; });
    var data = await resolveExportItems(notes); var rows = "";
    data.forEach(function (item, i) {
        var imagesHTML = "";
        if (item.before) imagesHTML += '<div style="text-align:center;"><small>قبل</small><br><img src="' + item.before + '" style="width:60px;height:60px;object-fit:cover;border-radius:4px;margin:2px;"></div>';
        if (item.after) imagesHTML += '<div style="text-align:center;"><small>بعد</small><br><img src="' + item.after + '" style="width:60px;height:60px;object-fit:cover;border-radius:4px;margin:2px;"></div>';
        if (!imagesHTML) imagesHTML = '<span style="color:#999;font-size:11px;">لا توجد صور</span>';
        rows += '<tr><td style="' + PDF_TD_CENTER + '">' + (i + 1) + '</td><td style="' + PDF_TD + '">' + (item.type || "مشاريع الأمانة") + '</td><td style="' + PDF_TD_CENTER + '">' + (item.date || "") + '</td><td style="' + PDF_TD + '">' + (item.permit || "") + '</td><td style="' + PDF_TD + '">' + (item.contractor || "") + '</td><td style="' + PDF_TD + '">' + (item.owner || "") + '</td><td style="' + PDF_TD + '">' + (item.reason || "") + '</td><td style="' + PDF_TD + '">' + (item.action || "") + '</td><td style="' + PDF_TD_CENTER + '">' + noteStatusText(item) + '</td><td style="' + PDF_TD + '">' + imagesHTML + '</td></tr>';
    });
    window.generatePDFFromHTML(pdfReportHeader("تقرير الملاحظات", "إجمالي: " + notes.length + " | المتأخرة: " + lateCount) + '<table style="width:100%;border-collapse:collapse;"><thead><tr><th style="' + PDF_TH + '">م</th><th style="' + PDF_TH + '">التصنيف</th><th style="' + PDF_TH + '">التاريخ</th><th style="' + PDF_TH + '">رقم التصريح</th><th style="' + PDF_TH + '">اسم المقاول</th><th style="' + PDF_TH + '">الجهة المالكة</th><th style="' + PDF_TH + '">أسباب الرفض</th><th style="' + PDF_TH + '">الإجراء المتخذ</th><th style="' + PDF_TH + '">الحالة</th><th style="' + PDF_TH + '">الصور</th></tr></thead><tbody>' + rows + '</tbody></table></div>', "الملاحظات_" + exportDate() + ".pdf", "landscape", btn);
}

/* ====== نظام دخول الموظفين ====== */
function createLoginScreen() {
    const old = document.getElementById("loginScreen"); if (old) old.remove();
    const screen = document. createElement("div");
 الشاشة. id = "loginScreen";
 الشاشة. أسلوب. cssText = "position:fixed; الإدخال 0; مؤشر z:999999; خلفية: تدرج خطي (135 درجة، #173f32، #0d241c); العرض: مرن؛ justify-content:center; محاذاة-العناصر: المركز; font-family:inherit; الاتجاه: RTL; الحشو: 20 بكسل؛";
 الشاشة. innerHTML = '<div style="background:#fff; نصف قطر الحدود: 14 بكسل؛ الحشوة: 28px 22px; العرض: 100٪; أقصى عرض: 380 بكسل؛ ظل: 0 15 بكسل 40 بكسل RGB (0,0,0,.4);" ><div style="text-align:center; الهامش السفلي: 20px;" ><نمط h2="color:#173f32; الهامش: 0 0 6px; حجم الخط: 20 بكسل؛" >نظام مختبر جودة المشاريع</h2><p style="color:#666; حجم الخط: 14 بكسل; الهامش: 0 0 20px;" >أدخل اسمك للمتابعة</p></div><label style="display:block; حجم الخط: 13 بكسل; اللون: #333; الهامش السفلي: 6 بكسل; وزن الخط: عريض؛" >الاسم الكامل</label><input type="text" id="loginName" نائب ="اكتب اسمك هنا" style="width:100٪; الحشوة: 14 بكسل; الحواف: 2 بكسل #ddd صلبة؛ نصف قطر الحد: 8 بكسل؛ حجم الخط: 16 بكسل; font-family:inherit; حجم الصندوق: صندوق-حدود؛ الهامش السفلي: 14 بكسل; الحد الأدنى للارتفاع: 48px;" ><نمط التسمية="display:block; حجم الخط: 13 بكسل; اللون: #333; الهامش السفلي: 6 بكسل; وزن الخط: عريض؛" >كلمة المرور</label><input type="password" id="loginPassword" نائب ="كلمة مرور المختبر" style="width:100٪; الحشوة: 14 بكسل; الحواف: 2 بكسل #ddd صلبة؛ نصف قطر الحد: 8 بكسل؛ حجم الخط: 16 بكسل; font-family:inherit; حجم الصندوق: صندوق-حدود؛ الهامش السفلي: 14 بكسل; الحد الأدنى للارتفاع: 48px;" ><div id="loginError" style="color:#c0392b; حجم الخط: 13 بكسل; محاذاة النص: الوسط; الهامش السفلي: 12 بكسل; display:none;" ></div><button onclick="doLogin()" style="width:100٪; خلفية: #173f32; اللون: #fff; الحدود: لا شيء؛ الحشوة: 14 بكسل; نصف قطر الحدود: 8 بكسل; حجم الخط: 16 بكسل; المؤشر: المؤشر؛ font-family:inherit; الحد الأدنى للارتفاع: 48px;" >دخول</button></div>';
 وثيقة. الجسد. appendChild (الشاشة)؛
 وثيقة. getElementById("loginPassword"). addEventListener("keydown", الدالة (e) { إذا (e.key === "Enter") doLogin(); });
    document.getElementById("loginName").addEventListener("keydown", function (e) { if (e.key === "Enter") document.getElementById("loginPassword").focus(); });
}
function doLogin() {
    const name = document.getElementById("loginName").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorEl = document.getElementById("loginError");
    if (!name) { errorEl.textContent = "يرجى كتابة اسمك أولاً"; errorEl.style.display = "block"; return; }
    if (password !== LAB_LOGIN_PASSWORD) { errorEl.textContent = "كلمة المرور غير صحيحة"; errorEl.style.display = "block"; return; }
    currentUserName = name; localStorage.setItem("labUserName", name);
    const screen = document.getElementById("loginScreen"); if (screen) screen.remove();
    showUserBadge();
}
function showUserBadge() {
    const old = document.getElementById("userBadge"); if (old) old.remove();
    const badge = document.createElement("div");
    badge.id = "userBadge";
    badge.style.cssText = "position:fixed;top:8px;left:8px;z-index:99998;background:#173f32;color:#fff;padding:8px 12px;border-radius:20px;font-size:12px;font-family:inherit;display:flex;align-items:center;gap:8px;direction:rtl;box-shadow:0 2px 8px rgba(0,0,0,.3);max-width:200px;";
    badge.innerHTML = '<span>👤 ' + currentUserName + '</span><button onclick="doLogout()" style="background:#c0392b;color:#fff;border:none;padding:4px 10px;border-radius:12px;cursor:pointer;font-size:11px;font-family:inherit;min-height:28px;">خروج</button>';
    document.body.appendChild(badge);
}
function doLogout() {
    if (!confirm("هل تريد تسجيل الخروج؟")) return;
    localStorage.removeItem("labUserName"); currentUserName = "";
    const badge = document.getElementById("userBadge"); if (badge) badge.remove();
    createLoginScreen();
}

/* ====== الإكمال التلقائي للأسماء ====== */
(function () {
    let activeList = null, activeInput = null;
    const AUTOCOMPLETE_FIELDS = [
        { id: "clearanceContractor", source: "contractor" }, { id: "clearanceOwner", source: "owner" }, { id: "clearanceLocation", source: "location" },
        { id: "emergencyContractor", source: "contractor" }, { id: "emergencyOwner", source: "owner" }, { id: "emergencyLocation", source: "location" },
        { id: "noteContractor", source: "contractor" }, { id: "noteOwner", source: "owner" }
    ];
    function collectSuggestions(source) {
        const values = new Set();
 التصاريح. forEach(دالة (عنصر) { إذا (المصدر === "المقاول" && item.المقاول) القيم. add(item.مقاول); إذا (المصدر === "المالك" && item.قيم المالك). add(item.المالك); إذا (المصدر === "الموقع" && العنصر.الموقع) القيم. add(item.الموقع); });
 الطوارئ. forEach(دالة (عنصر) { إذا (المصدر === "المقاول" && item.المقاول) القيم. add(item.مقاول); إذا (المصدر === "المالك" && item.قيم المالك). add(item.المالك); إذا (المصدر === "الموقع" && العنصر.الموقع) القيم. add(item.الموقع); });
 ملاحظات. forEach(دالة (عنصر) { إذا (المصدر === "المقاول" && item.المقاول) القيم. add(item.مقاول); إذا (المصدر === "المالك" && item.قيم المالك). add(item.المالك); });
        مصفوفة الإرجاع. from(values). ترتيب();
    }
     دالة مطابقة(قيمة، مكتوبة) { try { تعيد String(value).toLowerCase(). indexOf(String(typed).toLowerCase()) !== -1; } catch (e) { return false; } }
    function closeList() { إذا (activeList) { activeList.remove(); activeList = null; activeInput = null; } }
    دالة applyChoice(inputEl, value) { inputEl.القيمة = القيمة؛ closeList(); inputEl. focus(); جرب { inputEl.dispatchEvent(حدث جديد("input", { bubbles: true })); } catch (e) {} }
    الدالة createDropdown(inputEl, items) {
        closeList(); إذا (!items || items.الطول === 0) العودة;
        const list = document. createElement("div");
 قائمة. أسلوب. cssText = "position:absolute; مؤشر z:100000; خلفية: #fff; حدود: 2 بكسل #173f32 صلب; نصف قطر الحدود: 8 بكسل; أقصى ارتفاع: 220 بكسل؛ overflow-y:auto; ظل: 0 8px 25px rgba (0,0,0,.25); الاتجاه: RTL; font-family:inherit;";
 العناصر. forEach(دالة (عنصر) {
            const option = document. createElement("div");
 خيار. textContent = عنصر;
 خيار. أسلوب. cssText = "الحشو: 10 بكسل 14 بكسل; المؤشر: المؤشر؛ حجم الخط: 14 بكسل; الحافة السفلية: 1 بكسل #eee صلب; المستخدم-يختار:لا شيء؛";
 خيار. addEventListener("mouseenter"، الدالة () { خيار.أسلوب. خلفية = "#e8f2ee"; });
 خيار. addEventListener("mouseleave"), دالة () { خيار.أسلوب. خلفية = "#fff"; });
 خيار. addEventListener("mousedown"، الدالة (e) { e.preventDefault(); applyChoice(inputEl، عنصر); });
 قائمة. appendChild (خيار);
        });
        document.body.appendChild(list);
        const rect = inputEl.getBoundingClientRect();
        list.style.top = (rect.bottom + (window.pageYOffset || 0) + 4) + "px";
        list.style.left = (rect.left + (window.pageXOffset || 0)) + "px";
        list.style.width = Math.max(rect.width, 220) + "px";
        activeList = list; activeInput = inputEl;
    }
    function setupField(config) {
        const inputEl = document.getElementById(config.id); if (!inputEl) return;
        let debounceTimer = null;
        inputEl.addEventListener("keydown", function (e) {
            if (!activeList || activeInput !== inputEl) return;
            const options = activeList.querySelectorAll("div"); let current = -1;
            options.forEach(function (opt, i) { if (opt.style.background === "rgb(232, 242, 238)") current = i; });
            if (e.key === "ArrowDown") { e.preventDefault(); const next = (current + 1) % options.length; options.forEach(function (o) { o.style.background = "#fff"; }); if (options[next]) { options[next].style.background = "#e8f2ee"; options[next].scrollIntoView({ block: "nearest" }); } }
            else if (e.key === "ArrowUp") { e.preventDefault(); const prev = (current - 1 + options.length) % options.length; options.forEach(function (o) { o.style.background = "#fff"; }); if (options[prev]) { options[prev].style.background = "#e8f2ee"; options[prev].scrollIntoView({ block: "nearest" }); } }
            else إذا (e.key === "Enter") { إذا (current >= 0 && options[current]) { e.preventDefault(); applyChoice(inputEl، options[current].محتوى النص); } }
            else إذا (e.key === "الهروب") { closeList(); }
        });
 inputEl. addEventListener("input"، دالة () {
            clearTimeout (debounceTimer)؛
 debounceTimer = setTimeout(دالة () {
                const typed = inputEl. قيمة. الترطيب();
                إذا (مكتوب.length === 0) { closeList(); عودة; }
                createDropdown(inputEl, collectSuggestions(config.المصدر). filter(دالة (v) { إرجاع matches(v, typed); }). شريحة (0, 15)));
 }، 120);
        });
 inputEl. addEventListener("blur"), دالة () { setTimeout(function () { إذا (activeInput === inputEl) closeList(); }, 300); });
    }
 وثيقة. addEventListener("mousedown"، الدالة (e) { إذا (activeList && !activeList.contains(e.target) && e.target !== activeInput) closeList(); });
 وثيقة. addEventListener("DOMContentLoaded"، الدالة () { AUTOCOMPLETE_FIELDS.forEach(function (config) { setupField(config); }); });
})();

/* ====== صفحة تصنيف المقاولين ====== */
var barChartInstance = null، pieChartInstance = null;
الدالة goToPerformance() {
    صفحات var = المستند. querySelectorAll('.page');
    ل (var i = 0؛ i < الصفحات.الطول؛ صفحات i++) [i]. classList. إزالة ('نشط');
    var perfPage = document. getElementById('performance');
    إذا (perfPage) { perfPage.classList. add('نشط'); perfPage. أسلوب. display = 'block'; }
    renderPerformanceData();
}
عرض الدالةPerformanceData () {
    var tbody = document. getElementById("performanceTableBody"); إذا (!tbody) أعدت;
    إذا (نوع المخطط === 'غير معرف' || نوع التصفيات === 'غير معرف') { setTimeout(renderPerformanceData, 1000); عودة; }
    var contractorStats = {};
 التصاريح. التصادم (حالات الطوارئ). forEach(دالة (p) { var name = (p.contractor || "غير معروف"). trim(); إذا (name) { if (!contractorStats[name]) contractorStats[name] = { permits: 0, notes: 0 }; contractorStats[name].تصاريح++; } });
 ملاحظات. forEach(دالة (n) { var name = (n.contractor || "غير معروف"). trim(); إذا (name) { if (!contractorStats[name]) contractorStats[name] = { permits: 0, notes: 0 }; contractorStats[name].ملاحظات++; } });
    var labels = Object.keys(contractorStats);
    if (labels.length === 0) { tbody.innerHTML = '<tr><td colspan="5">لا توجد بيانات</td></tr>'; return; }
    var tableRows = ''، chartLabels = []، chartPermits = []، chartNotes = []، classCounts = { A: 0, B: 0, C: 0, D: 0 };
 الملصقات. forEach(دالة (c) {
        var data = contractorStats[c]; نسبة VAR = البيانات. تصاريح > 0؟ (بيانات. ملاحظات / بيانات. التصاريح) * 100 : 0;
        تصنيف var = ''، classColor = '';
        إذا (النسبة === 0) { التصنيف = ' 🟢 A'; الفئة اللون = 'الخلفية:#dcefe4; اللون: #24704d;'; الفئة تحتسب. أ++; }
        وإلا إذا (النسبة <= 30) { التصنيف = ' 🔵 B'; classColor = 'background:#e8eee9; اللون: #5d7066;'; الفئة تحتسب. ب++; }
        وإلا إذا (النسبة <= 60) { التصنيف = ' 🟡 C'; classColor = 'background:#fff8e1; اللون: #8a6d3b;'; الفئة تحتسب. ج++; }
        else { classification = ' 🔴 D'; classColor = 'background:#f7dddd; اللون: #a33f3f;'; الفئة تحتسب. د++; }
 chartLabels. push(c); تصاريح الرسم التخطيطي. push(data.التصاريح); ملاحظات الخرائط. push(data.ملاحظات);
 tableRows += '<tr><td style="font-weight:bold;" >' + c + '</td><td style="text-align:center;" >' + بيانات. يسمح + '</td><td style="text-align:center;" >' + بيانات. ملاحظات + '</td><td style="text-align:center; وزن الخط: عريض؛" نسبة >' +. toFixed(1) + '٪</td><td style="text-align:center; وزن الخط: عريض; الحشوة: 8 بكسل; نصف قطر الحدود: 8px;' + classColor + '">' + التصنيف + '</td></tr>';
    });
 تبودي. innerHTML = tableRows;
    var barCtx = مستند. getElementById('مخطط الشريط المتعاقد');
    إذا (barCtx) { إذا (barChartInstance) barChartInstance.destroy(); barChartInstance = مخطط جديد(barCtx, { type: 'bar', data: { labels: chartLabels, datasets: [{ label: 'التصاريح', data: chartPermissions, backgroundColor: '#245c49' }, { label: 'الملاحظات', data: chartNotes, backgroundColor: '#b3402a' }] }, خيارات: { استجابة: صحيحة، الرسوم المتحركة (animation): false، المقاييس: { y: { beginAtZero: true } }، الإضافات: { الإضافة: { التسميات: { font: { size: 11 } } } } } }); }
    var pieCtx = وثيقة. getElementById('classificationPieChart');
    إذا (pieCtx) { إذا (pieChartInstance) pieChartInstance.destroy(); pieChartInstance = مخطط جديد(pieCtx, { النوع: 'دونات', البيانات: { التسميات: ['A ممتاز', 'B جيد', 'C متوسط', 'D خطر'], مجموعات البيانات: [{ data: [classCounts.A، الفئة تحتسب. B، classCounts. C، classCounts. D]، الخلفية اللون: ['#24704d'، '#5d7066'، '#8a6d3b'، '#a33f3f'] }] }، الخيارات: { المتجاوب: صحيح، الرسوم المتحركة (false)، الإضافات: { الإضافة: { الموقع: 'الأسفل'، التسميات: { الخط: { الحجم: 11 } } } } } }); }
}
setTimeout(renderPerformanceData, 3000);
function getPerformanceDataArray() {
    if (typeof clearances === 'undefined') return []; var stats = {};
    clearances.concat(emergencies || []).forEach(function (p) { var n = (p.contractor || "غير معروف").trim(); if (n) { if (!stats[n]) stats[n] = { permits: 0, notes: 0 }; stats[n].permits++; } });
    notes.forEach(function (n) { var name = (n.contractor || "غير معروف").trim(); if (name) { if (!stats[name]) stats[name] = { permits: 0, notes: 0 }; stats[name].notes++; } });
    var arr = [], i = 1;
    Object.keys(stats).forEach(function (name) { var d = stats[name]; var r = d.permits > 0 ? (d.notes / d.permits) * 100 : 0; arr.push({ "م": i++, "اسم المقاول": name, "التصاريح": d.permits, "الملاحظات": d.notes, "نسبة الأخطاء (%)": r.toFixed(1), "التصنيف": r === 0 ? 'ممتاز (A)' : r <= 30 ? 'جيد (B)' : r <= 60 ? 'متوسط (C)' : 'خطر عالي (D)' }); });
    return arr;
}
function exportPerformanceToExcel() {
    if (typeof XLSX === 'undefined') return alert("جاري تحميل مكتبة Excel...");
    var data = getPerformanceDataArray(); if (data.length === 0) return alert("لا توجد بيانات");
    var ws = XLSX.utils.json_to_sheet(data); ws["!cols"] = [{ wch: 5 }, { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];
    var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "المقاولين");
    if (!wb.Workbook) wb.Workbook = {}; if (!wb.Workbook.Views) wb.Workbook.Views = []; wb.Workbook.Views.push({ RTL: true }); XLSX.writeFile(wb, "تصنيف_المقاولين.xlsx");
}
function exportPerformanceToPDF() { window.print(); }

/* ====== لوحة القيادة التنفيذية ====== */
var analyticsCharts = {};
function renderAnalyticsPage() {
    if (typeof clearances === 'undefined' || typeof Chart === 'undefined') return;
    var currentYear = new Date().getFullYear();
    var yearSpan = document.getElementById('analyticsCurrentYear'); if (yearSpan) yearSpan.innerText = "(" + currentYear + ")";
    var qHeaders = المستند. querySelectorAll('.annual-q-header');
    إذا (qHeaders.الطول === 4) { qHeaders[0].innerText = "ربع 1" + currentYear; qHeaders[1]. innerText = "ربع 2" + currentYear; qHeaders[2]. innerText = "ربع 3" + currentYear; qHeaders[3]. innerText = "ربع 4" + currentYear; }
    var totalPermits = التصاريح. الطول + الطوارئ. الطول؛ var totalNotes = notes. الطول؛ var today = تاريخ جديد(). toISOString(). split('T')[0];
    var activePermits = حالات الطوارئ. filter(دالة (e) { return (e.start && e.end &&e.start <= اليوم && e.end >= اليوم); }). الطول;
    var completedNotes = notes. filter(دالة (n) { تعيد n.completed; }). الطول;
    var allLateNotes = notes. filter(دالة (n) { var d = (نوع الأيام Passed === 'الدالة') ؟ الأيام التي مررت (تاريخ رقم): 0; إرجاع !n.completed && d >= 5; });
    var criticalNotes = notes. filter(دالة (n) { var d = (نوع الأيام Passed === 'الدالة') ؟ الأيام التي مررت (تاريخ رقم): 0; إرجاع !n.completed && d > 10; });
    var متأخر التصاريح = حالات الطوارئ. filter(دالة (e) { إرجاع e.end && e.end < today; }). الطول;
    var closure Rate = totalNotes > 0 ؟ الرياضيات. الجولة((مكتملةالملاحظات / الإجمالي) * 100) : 0;
    var errorRate = totalPermits > 0 ؟ الرياضيات. الجولة ((الإجماليالملاحظات / الإجمالي) * 100) : 0;
 وثيقة. getElementById('kpiTotalPermits'). innerText = totalPermits; وثيقة. getElementById('kpiActivePermits'). innerText = activePermits; وثيقة. getElementById('kpiTotalNotes'). innerText = totalNotes;
    document.getElementById('kpiClosureRate').innerText = closureRate + '%'; document.getElementById('kpiErrorRate').innerText = errorRate + '%'; document.getElementById('kpiLateNotes').innerText = allLateNotes.length;
    document.getElementById('kpiCriticalNotes').innerText = criticalNotes.length; document.getElementById('kpiOverduePermits').innerText = overduePermits; document.getElementById('gaugeValue').innerText = closureRate + '%';
    var emergTable = document.getElementById('emergencyNotesTable');
    if (allLateNotes.length === 0) { emergTable.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#24704d;font-weight:bold;padding:15px;">لا توجد ملاحظات طارئة ✅</td></tr>'; }
    else {
        allLateNotes.sort(function (a, b) { return daysPassed(b.date) - daysPassed(a.date); }); var rows = "";
 allLateNotes. forEach(دالة (n) {
            var days = (نوع الأيام Passed === 'الوظيفة') ؟ الأيام المضى (تاريخ المرقم): 0;
            حالة VAR = أيام > 10 ؟ '<span style="color:#5e0d0d; وزن الخط: عريض؛" >حرجة جداً</span>' : '<span style="color:#b3402a;" >متأخرة</span>';
 الصفوف += '<tr style="background:#fff0f0;" ><td>' + (تاريخ غير مسجل || """) + '</td><td>' + (n.permission || """) + '</td><td>' + (n.مقاول || """) + '</td><td>' + (n.type || """) + '</td><td>' + (n.reason || """) + '</td><td style="font-weight:bold; اللون: #b3402a;" >' + أيام + '</td><td>' + الحالة + '</td></tr>';
        });
 emergtable. innerHTML = صفوف;
    }
    var ctx1 = المستند. getElementById('complianceGaugeChart');
    إذا (ctx1) { حاول { إذا (analyticsCharts.مقياس القياس) analyticsCharts. عداد. destroy(); } catch (e) {} analyticsCharts. gauge = مخطط جديد(ctx1, { نوع: 'دونات', datasets: {{ datasets: [{ data: [closureRate, 100 - closureRate], backgroundColor: ['#24704d', '#e0ebe5'], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, الرسوم المتحركة: خاطئة، قص: '75٪'، المحيط: 180، التدوير: -90، الإضافات: { الإضافات: { العرض: خطأ }، تلميح: { مفعل: خطأ } } } }); }
    var ctx2 = المستند. getElementById('workDistributionChart');
    إذا (ctx2) { حاول { إذا (analyticsCharts.القطبي) analyticsCharts. قطبي. destroy(); } catch (e) {} analyticsCharts. polar = مخطط جديد (ctx2, { النوع: 'polarArea', البيانات: { labels: ['رخص الإخلاء', 'رخص الطوارئ', 'الملاحظات'], مجموعات البيانات: [{ data: [المساحات الخارجية.الطول، الطوارئ. الطول، الملاحظات. الطول]، الخلفية اللون: ['rgba(36,92,73,0.7)', 'rgba(57,116,93,0.7)', 'rgba(192,57,43,0.7)'] }] }, الخيارات: { respond: true, maintainAspectRatio: false, animation: false, الإضافات: { الإضافات: { الموقع: 'الأسفل', التسميات: { font: { الحجم: 11 } } } } } }); }
    var ctx3 = المستند. getElementById('notesByEntityChart');
    إذا (ctx3) { حاول { إذا (analyticsPictures.المخططات المكدسة) analytics. مكدس. destroy(); } catch (e) {} var entityStats = {};
 ملاحظات. forEach(دالة (n) { نوع var  = n.type || "غير مصنف"; إذا (!entityStats[type]) entityStats[type] = { completed: 0, late: 0 }; إذا (n.completed) entityStats[type]. مكتمل++; else entityStats[type]. متأخر++; });
 تحليلات مخططات. مكدس = مخطط جديد(ctx3, { النوع: 'شريط', البيانات: { التسميات: كائن.keys(entityStats)، مجموعات البيانات: [{ label: 'تم تعديلها', data: Object.values(entityStats). map(دالة (e) { إرجاع e.completed; })، backgroundColor: '#24704d' }، { label: 'متأخرة'، data: Object.values(entityStats). map(دالة (e) { return e.late; }), backgroundColor: '#b3402a' }] }، options: { responsive: true, maintainAspectRatio: false, animation: false, scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }، الإضافات: { الإضافة: { الموقع: 'الأسفل'، التسميات: { الخط: { الحجم: 11 } } } } } });
    }
    var q1 = { التصريح: 0، الطوارئ: 0، الملاحظات: 0 }, q2 = { التصريح: 0، الطوارئ: 0، الملاحظات: 0 }, q3 = { التصريح: 0، الطوارئ: 0، الملاحظات: 0 }, q4 = { التصريح: 0، الطوارئ: 0، الملاحظات: 0 }, total Annual = { التصريح: 0، الطوارئ: 0، الملاحظات: 0 };
    الدالة getQuarter(dateStr) { إذا (!dateStr) تعيد -1; var d = تاريخ جديد(dateStr); إذا كانت (isNaN(d.getTime())) تعيد -1; إذا (d.getFullYear() !== currentYear) أعاد -1; var m = d.getMonth(); إذا كانت (m <= 2) تعيد 1؛ إذا (m <= 5) أعاد 2; إذا كانت (m <= 8) تعيد 3؛ إرجاع 4; }
 التصاريح. forEach(دالة (c) { var q = getQuarter(c.date || c.labReceive); إذا (q !== -1) { totalAnnual.المساحة ++; إذا كان (q === 1) q1. المساحة ++; وإلا إذا (q === 2) q2. المساحة ++; وإلا إذا (q === 3) q3. المساحة ++; وأخرى س4. التخليص++; } });
 الطوارئ. forEach(دالة (e) { var q = getQuarter(e.labReceive || e.start); إذا (q !== -1) { totalAnnual.طوارئ++; إذا كان (q === 1) q1. طوارئ++; وإلا إذا (q === 2) q2. طوارئ++; وإلا إذا (q === 3) q3. طوارئ++; وأخرى س4. حالة طوارئ++; } });
 ملاحظات. forEach(دالة (n) { var q = getQuarter(n.date); إذا (q !== -1) { totalAnnual.notes++; إذا كان (q === 1) q1. notes++; وإلا إذا (q === 2) q2. notes++; وإلا إذا (q === 3) q3. notes++; وأخرى س4. ملاحظات++; } });
    var annualTable = المستند. getElementById('annualStatsTable');
    إذا (anualTable) {
 anualTable. innerHTML = '<tr><td style="padding:8px; الحدود: 1 بكسل #e0ebe5 صلب; وزن الخط: عريض؛" >رخص الإخلاء</td><td style="padding:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q1. المساحة + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q2. المسافة + '</td><td style="الحشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q3. المسافة + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q4. المسافة + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب; وزن الخط: عريض; اللون: #245c49;" >' + totalAnnual. المسافة + '</td></tr><tr><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب; وزن الخط: عريض؛" >رخص الطوارئ</td><td style="الحشرة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q1. الطوارئ + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q2. طوارئ + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q3. الطوارئ + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q4. طوارئ + '</td><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب; وزن الخط: عريض; اللون: #245c49;" >' + totalAnnual. طوارئ + '</td></tr><tr><td style="حشوة:8px; الحدود: 1 بكسل #e0ebe5 صلب; وزن الخط: عريض؛" >الملاحظات</td><td style="padding:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q1. ملاحظات + '</td><td style="حشرة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q2. ملاحظات + '</td><td style="حشرة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q3. ملاحظات + '</td><td style="حشرة:8px; الحدود: 1 بكسل #e0ebe5 صلب ;" >' + q4. ملاحظات + '</td><td style="حشرة:8px; الحدود: 1 بكسل #e0ebe5 صلب; وزن الخط: عريض; اللون: #245c49;" >' + totalAnnual. ملاحظات + '</td></tr>';
    }
}
setTimeout(function () { إذا (نوع renderAnalyticsPage === 'دالة') renderAnalyticsPage(); }, 2000);
 دالة تصدير التحليلات إلى إكسل() {
    إذا (نوع XLSX === 'غير معرف') إرجاع تنبيه("جاري تحميل مكتبة Excel...");
    var lateNotes = notes. filter(function (n) { return !n.completed && typeofisLate === 'function' && isLate(n); });
    var ws1 = XLSX. الخدمات. json_to_sheet([{ "المؤشر": "رخص الإخلاء", "العدد": التصاريح.الطول }, { "المؤشر": "رخص الطوارئ", "العدد": حالات الطوارئ.الطول }, { "المؤشر": "إجمالي الملاحظات", "العدد": نوتات.الطول }, { "المؤشر": "ملاحظات طارئة", "العدد": متأخر في الملاحظات.الطول }]); ws1["!cols"] = [{ wch: 20 }, { wch: 10 }];
    var wb = XLSX. الخدمات. book_new(); XLSX. الخدمات. book_append_sheet(wb, ws1, "المؤشرات");
    إذا (lateNotes.الطول > 0) { var ws2 = XLSX.الخدمات. json_to_sheet(ملاحظات متأخرة).map(دالة (n, i) { return { "م": i + 1, "التاريخ": n.date || ""، "رقم التصريح": n.permit || ""، "المقاول": n.المقاول || ""، "الجهة": n.type || ""، "سبب الرفض": n.reason || "", "مضى": daysPassed(n.date) }; })); WS2["!cols"] = [{ wch: 5 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 30 }, { wch: 10 }]; XLSX. الخدمات. book_append_sheet(wb, ws2, "الطارئة"); }
    إذا (!wb.Workbook) wb. المصنف = {}; إذا (!wb.كتاب العمل. الإطلالات) WB. كتاب العمل. المشاهدات = []; WB. كتاب العمل. المشاهد. push({ RTL: true }); XLSX. writeFile(wb, "تقرير_المؤشرات.xlsx");
}
دالة تصدير AnalyticsToPDF() { نافذة.طباعة(); }

/* ====== تشغيل أزرار التنقل (للجوال) ====== */
(الوظيفة () {
    "استخدم صارم";
    إعداد الدالةNavClicks () {
        أزرار var = المستند. querySelectorAll("button, a");
        ل (var i = 0؛ i < الأزرار.الطول؛ i++) {
            (دالة (BTN) {
                إذا (بحسب التاريخمجموعة البيانات. navFixed) عودة;
                VAR OC = BTN. getAttribute("onclick") || "";
                var match = oc.match(/showPage\s*\(\s*['"]([^'"]+)['"]\s*\)/);
                إذا (مطابق) {
                    btn.dataset.navFixed = "1";
                    var pageName = match[1];
                    btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); showPage(pageName); });
                }
            })(buttons[i]);
        }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupNavClicks);
    else setupNavClicks();
    setTimeout(setupNavClicks، 1000);
    setTimeout(setupNavClicks، 3000);
})();

/* ====== CSS احتياطي لإظهار الصفحات ====== */
حاول {
    var styleEl = document. createElement("style");
 styleEl. innerHTML = ".page{display:none !important;}. page.active{display:block !important;}";
 وثيقة. الرأس. appendChild(styleEl)؛
} الصيد (ه) {}

/* ====== التشغيل عند فتح الصفحة ====== */
وثيقة. addEventListener("DOMContentLoaded"، دالة () {
    /* فحص الاتصال بالسحابة فوراً */
    checkCloudHealth();
    /* إعادة الفحص كل 60 ثانية */
    setInterval(checkCloudHealth, 60000);

    const clearanceSearch = document. getElementById("clearanceSearch");
    إذا كان (clearanceSearch) clearanceSearch. addEventListener("keydown"، دالة (event) { إذا (event.مفتاح === "إدخال") searchClearance(); });
    const emergencySearch = document. getElementById("emergencySearch");
    إذا كان (البحث الطارئ) emergencySearch. addEventListener("keydown"، دالة (event) { إذا (event.مفتاح === "إدخال") searchEmergency(); });
    const actionEl = document. getElementById("noteAction");
    إذا (actionEl و & !actionEl.قيمة. trim()) actionEl. القيمة = DEFAULT_ACTION_TEXT;

    أزرار السلك التلقائي();
    إضافة أزرار التصدير();

    renderClearances();
    عرضحالات الطوارئ();
    renderNotes();
    تحديث لوحة التحكم();

    setNoteType("مشاريع الأمانة");

    إذا (!document.querySelector(".page.active")) {
        const firstPage = document. querySelector(".page");
        إذا (firstPage) { firstPage.classList. add("نشط"); الصفحة الأولى. أسلوب. display = "block"; }
    }

    /* تسلسل التحميل:
       1) نقل الصور القديمة إلى IndexedDB
       2) مزامنة البيانات من السحابة
       3) معالجة أي Base64 قادم من السحابة */
    ترحيل صورة أولي()
 . ثن(دالة () { إرجاع syncFromCloud(); })
 . ثن(دالة () { تعيد initialImageMigration(); })
 . ثن(دالة () { renderClearances(); renderEmergencies(); renderNotes(); تحديث لوحة التحكم(); })
 . catch(دالة (e) { وحدة تحكمwarn("خطأ في المزامنة:", e); });

    /* تسجيل دخول الموظفين */
    إذا (currentUserName) يظهر UserBadge();
    else إنشاء LoginScreen();
});

setInterval(updateAlerts، 60 * 60 * 1000);

/* ====== استدعاء فوري عند تحميل script.js (بدون انتظار DOMContentLoaded) ====== */
/* هذا يضمن عمل شارة الاتصال والتنقل على الجوال فوراً */
حاول {
    /* 1. اعرض شارة "جاري الاتصال" فوراً */
    showCloudStatus("checking", " ⏳ جاري الاتصال بالسحابة...");

    /* 2. فحص الاتصال فوراً */
    checkCloudHealth();

    /* 3. فحص صحة المفتاح فوراً (يكتشف انتهاء/تغيير المفتاح) */
    التحقق من SupabaseKey();

    /* 4. إعادة فحص كل 30 ثانية */
    setInterval(checkCloudHealth, 30000);

    /* 5. إعادة فحص المفتاح كل ساعة */
    setInterval(validateSupabaseKey, 3600000);

    /* 6. لو body جاهز، اظهر الصفحة الأولى */
    إذا (وثيقة.الجسم) {
        إذا (!document.querySelector('.page.active')) {
            var firstPage = المستند. querySelector('.page');
            إذا (firstPage) { firstPage.classList. add('نشط'); الصفحة الأولى. أسلوب. display = 'block'; }
        }
    } غير {
        /* لو body ليس جاهزاً، انتظري قليلاً */
        setTimeout(دالة () {
            إذا (!document.querySelector('.page.active')) {
                var firstPage = المستند. querySelector('.page');
                إذا (firstPage) { firstPage.classList. add('نشط'); الصفحة الأولى. أسلوب. display = 'block'; }
            }
 }، 100);
    }

 كونسول. log(" ✅ تم تحميل نظام مختبر جودة المشاريع بنجاح");
} الصيد (ه) {
 كونسول. error("خطأ في التحميل المبكر:", e);
}


/* =========================================================
   نظام المزامنة التلقائية المحسّن - الإصدار v=560
   - مزامنة كل 30 ثانية
   - مزامنة عند العودة للتطبيق (visibilitychange + focus)
   - مزامنة بعد كل عملية حفظ
   - مؤشر مرئي للمزامنة
   - حماية من التداخل المتزامن
   ========================================================= */

ليكن _autoSyncActive = خطأ;
ليكن _lastSyncTime = 0;
ليكن _syncCount = 0;
const AUTO_SYNC_INTERVAL_MS = 30000; /* كل 30 ثانية */

/* دالة المزامنة الذكية */
دالة async autoSyncNow(reason) {
    /* حماية: لا تسمح بمزامنتين متزامنتين */
    إذا (_autoSyncActive) { return false; }
    /* حماية: لا تزامن أكثر من مرة كل 5 ثوان */
    إذا (التاريخ.now() - _lastSyncTime < 5000) { return false; }

 _autoSyncActive = صحيح;
    showSyncIndicator(صحيح، سبب || "مزامنة تلقائية");

    حاول {
        /* استدعاء المزامنة الأصلية (تدمج البيانات بدون حذف) */
        انتظار syncFromCloud();

        /* تحديث العرض بعد المزامنة */
        حاول {
            renderClearances();
            عرضحالات الطوارئ();
            renderNotes();
            تحديث لوحة التحكم();
        } catch (renderErr) { console.warn("خطأ في إعادة العرض:", renderErr); }

 _lastSyncTime = التاريخ. الآن();
        _syncCount++;
        إرجاع صحيح;
    } الصيد (ه) {
 كونسول. warn("خطأ في المزامنة التلقائية:", e);
        إرجاع خطأ;
    } أخيرا {
 _autoSyncActive = خطأ;
        setTimeout(دالة () { showSyncIndicator(false); }, 800);
    }
}

/* مؤشر المزامنة المرئي (صغير في الزاوية) */
الدالة showSyncIndicator(عرض، نص) {
    حاول {
        مؤشر var = المستند. getElementById("sync-indicator");
        إذا (!indicator) {
 مؤشر = مستند. createElement("div");
 مؤشر. id = "مؤشر التزامن";
 مؤشر. أسلوب. cssText = "position:fixed; الأسفل: 10 بكسل; اليسار: 10 بكسل؛ مؤشر z:999999; الخلفية: RGBA(36، 92، 73، 0.92); اللون: #fff; الحشوة: 6 بكسل 14 بكسل; نصف قطر الحدود: 20 بكسل؛ حجم الخط: 12 بكسل; font-family:inherit; ظل الصندوق: 0 3px 12px rgba (0,0,0,0.25); الانتقال: شفافية 0.3 ثانية تسهل، تحويل .3 ثانية سهلة; الشفافية:0; transform:translateY(8px); أحداث المؤشر: لا شيء؛ الاتجاه: RTL;";
 وثيقة. الجسد. appendChild (مؤشر);
        }
        إذا (يعرض) {
 مؤشر. محتوى نص = " 🔄 " + (نص || "جاري المزامنة...");
 مؤشر. أسلوب. العتامة = "1";
 مؤشر. أسلوب. transform = "translateY(0)";
        } غير {
 مؤشر. أسلوب. العتامة = "0";
 مؤشر. أسلوب. transform = "translateY(8px)";
        }
    } catch (e) { /* تجاهل */ }
}

/* تشغيل نظام المزامنة التلقائية */
دالة startAutoSync() {
    إذا (نافذة._autoSyncStarted) { العودة; }
 نافذة. _autoSyncStarted = صحيح;

    /* 1) مزامنة أولية بعد 2 ثانية من فتح التطبيق */
    setTimeout(دالة () { autoSyncNow("مزامنة أولية"); }، 2000);

    /* 2) مزامنة دورية كل 30 ثانية */
    setInterval(function () { autoSyncNow("مزامنة دورية"); }, AUTO_SYNC_INTERVAL_MS);

    /* 3) مزامنة عند رجوع المستخدم للتطبيق (الجوال: عند فتح التطبيق) */
 وثيقة. addEventListener("visibilitychange"، دالة () {
        إذا (وثيقة.visibilityState === "مرئي") {
            autoSyncNow("عودة للتطبيق");
        }
    });

    /* 4) مزامنة عند استعادة التركيز (كمبيوتر: عند النقر على النافذة) */
 نافذة. addEventListener("focus"، دالة () {
        autoSyncNow("استعادة التركيز");
    });

    /* 5) عند إعادة الاتصال بالإنترنت بعد انقطاع */
 نافذة. addEventListener("online")، دالة () {
        autoSyncNow("عودة الاتصال");
        showCloudStatus("online", " ☁️ متصل - جاري المزامنة");
    });

 كونسول. log(" ✅ نظام المزامنة التلقائية يعمل (كل " + (AUTO_SYNC_INTERVAL_MS / 1000) + " ثانية)");
}

/* مزامنة يدوية (زر التحديث) */
نافذة. forceSyncNow = دالة غير متزامنة () {
    _lastSyncTime = 0; /* إلغاء قيد الـ 5 ثوان */
    var ok = انتظار autoSyncNow("مزامنة يدوية");
    إذا (حسنا) {
        showToast("تمت المزامنة بنجاح ✅", "success");
    } غير {
        showToast("تعذرت المزامنة، حاولي لاحقاً ⚠️ "، "تحذير");
    }
    إرجاع بشكل جيد؛
};

/* ربط المزامنة بعمليات الحفظ: بعد كل حفظ، أطلقي مزامنة بعد 3 ثوان */
(الوظيفة () {
    var originalSaveClearance = نافذة. تصريح حفظ;
    var originalSaveEmergency = نافذة. حفظ الطوارئ;
    var originalSaveNote = نافذة. حفظملاحظة;

    إذا (نوع الحفظ الأصلي === "الدالة") {
 نافذة. saveClearance = دالة async () {
            result var = انتظار الحفظ الأصلي لحفظ التصحيب. تطبيق (هذا، الحجج);
            setTimeout(function () { autoSyncNow("بعد الحفظ"); }, 3000);
            نتيجة الإرجاع؛
        };
    }
    إذا (نوع أصلSaveEmergency === "دالة") {
 نافذة. saveEmergency = دالة غير متزامنة () {
            var result = انتظار الأصل SaveEmergency. تطبيق (هذا، الحجج);
            setTimeout(function () { autoSyncNow("بعد الحفظ"); }, 3000);
            نتيجة الإرجاع؛
        };
    }
    إذا (نوع أصلSaveNote === "دالة") {
 نافذة. saveNote = دالة غير متزامنة () {
            var result = انتظار الحفظ الأصلي. تطبيق (هذا، الحجج);
            setTimeout(function () { autoSyncNow("بعد الحفظ"); }, 3000);
            نتيجة الإرجاع؛
        };
    }
})();

/* بدء نظام المزامنة عند جاهزية الصفحة */
إذا (وثيقة.readyState === "جار التحميل") {
 وثيقة. addEventListener("DOMContentLoaded"، startAutoSync);
} غير {
    بدء المزامنة التلقائية();
}

/* =========================================================
   تم إصلاح جميع مشاكل الحفظ والرفع + المزامنة التلقائية
   الإصدار v=560
   ========================================================= */
