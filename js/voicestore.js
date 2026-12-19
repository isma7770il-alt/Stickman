/* حفظ ملف الصوت المرفوع في ذاكرة المتصفح (IndexedDB) ليبقى جاهزاً في كل زيارة.
   نحفظ البيانات كـ ArrayBuffer وليس Blob: أكثر أماناً على نسخ Safari القديمة في الآيباد.
   كل شيء يبقى داخل الجهاز، ولا يُرسل أي شيء إلى الإنترنت. */
(() => {
  const KS = (window.KS = window.KS || {});
  const DB_NAME = 'khattout-studio';
  const STORE = 'voice';
  const KEY = 'current';
  const OPEN_TIMEOUT = 5000; // بعض نسخ Safari تعلق عند أول فتح: لا ننتظر للأبد

  let dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      let idb = null;
      try {
        idb = window.indexedDB;
      } catch (e) { /* محظور (مثلاً في بعض أوضاع التصفح الخاص) */ }
      if (!idb) return reject(new Error('indexedDB unavailable'));
      const timer = setTimeout(() => reject(new Error('indexedDB open timeout')), OPEN_TIMEOUT);
      let req;
      try {
        req = idb.open(DB_NAME, 1);
      } catch (e) {
        clearTimeout(timer);
        return reject(e);
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        clearTimeout(timer);
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbp = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        clearTimeout(timer);
        reject(req.error || new Error('indexedDB open failed'));
      };
    });
    // إذا فشل الفتح نسمح بمحاولة جديدة لاحقاً
    dbp.catch(() => {
      dbp = null;
    });
    return dbp;
  }

  function run(mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      let t;
      try {
        t = db.transaction(STORE, mode);
      } catch (e) {
        dbp = null; // الاتصال أُغلق: نعيد فتحه في المرة القادمة
        return reject(e);
      }
      let result;
      const req = fn(t.objectStore(STORE));
      req.onsuccess = () => {
        result = req.result;
      };
      t.oncomplete = () => resolve(result);
      t.onerror = () => reject(t.error || req.error || new Error('indexedDB error'));
      t.onabort = () => reject(t.error || new Error('indexedDB abort'));
    }));
  }

  // نطلب من المتصفح ألا يمسح الذاكرة عند امتلاء الجهاز (إن كان يدعم ذلك)
  function askPersist() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        const p = navigator.storage.persist();
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* غير مدعوم */ }
  }

  /** rec = { name, type, size, data: ArrayBuffer, savedAt } */
  function save(rec) {
    return run('readwrite', (st) => st.put(rec, KEY)).then(() => {
      askPersist();
    });
  }

  function load() {
    return run('readonly', (st) => st.get(KEY)).then((r) => (r && r.data && r.data.byteLength ? r : null));
  }

  function clear() {
    return run('readwrite', (st) => st.delete(KEY));
  }

  KS.voiceStore = { save, load, clear };
})();
