// ===== חישוב קלוריות (הערכה) =====
// קובץ נפרד: לא משנה את app.js. נטען אחרי app.js.
(function () {
  var CUSTOM_KEY = 'my_recipes_custom_kcal';
  var ML = { 'כף': 15, 'כפות': 15, 'כפית': 5, 'כפיות': 5, 'כוס': 240, 'כוסות': 240 };

  // [שמות נרדפים, קק"ל ל-100 גרם, צפיפות גרם/מ"ל (null = לא ידוע), גרם ליחידה (null = לא ידוע), לקטוז: 1 = כן, 2 = מעט]
  var T = [
    [['קמח','קמח לבן','קמח רגיל','קמח חיטה','קמח לכל מטרה'],364,0.55,null,0],
    [['קמח מלא','קמח כוסמין','קמח כוסמין מלא'],340,0.55,null,0],
    [['קמח שקדים'],600,0.4,null,0],
    [['קורנפלור','עמילן תירס','עמילן','עמילן תפוחי אדמה'],381,0.6,null,0],
    [['סוכר','סוכר לבן'],387,0.85,null,0],
    [['סוכר חום','סוכר דמררה'],380,0.8,null,0],
    [['אבקת סוכר'],389,0.5,null,0],
    [['דבש'],304,1.4,null,0],
    [['סילאן','סירופ תמרים'],290,1.4,null,0],
    [['סירופ מייפל','מייפל'],260,1.33,null,0],
    [['שמן','שמן קנולה','שמן צמחי','שמן חמניות','שמן זית','שמן סויה'],884,0.91,null,0],
    [['שמן קוקוס'],862,0.91,null,0],
    [['חמאה'],717,0.95,null,2],
    [['מרגרינה'],717,0.95,null,0],
    [['ביצה','ביצים','ביצה גדולה','ביצים גדולות'],143,null,50,0],
    [['חלמון','חלמונים'],322,null,17,0],
    [['חלבון','חלבונים','חלבון ביצה'],52,null,33,0],
    [['חלב','חלב 3%','חלב בקר'],61,1.03,null,1],
    [['חלב שקדים','משקה שקדים'],17,1.0,null,0],
    [['חלב סויה','משקה סויה'],45,1.0,null,0],
    [['חלב שיבולת שועל','משקה שיבולת שועל'],45,1.0,null,0],
    [['חלב קוקוס','קרם קוקוס'],197,0.97,null,0],
    [['שמנת','שמנת מתוקה','שמנת לבישול','שמנת להקצפה'],340,1.0,null,1],
    [['שמנת חמוצה'],193,1.0,null,1],
    [['יוגורט','יוגורט טבעי'],61,1.03,null,1],
    [['יוגורט יווני'],97,1.05,null,1],
    [['גבינה לבנה','גבינה לבנה 5%'],105,1.03,null,1],
    [['קוטג','קוטג׳','קוטג\''],98,1.0,null,1],
    [['גבינת שמנת'],342,1.0,null,1],
    [['ריקוטה'],174,1.0,null,1],
    [['מסקרפונה'],429,1.0,null,1],
    [['גבינה צהובה','גבינת עמק','גבינה קשה','גבינת גאודה','צ\'דר','צדר'],350,0.45,null,2],
    [['מוצרלה'],280,0.5,null,2],
    [['פרמזן','גבינת פרמזן','פרמזן מגורד'],431,0.4,null,2],
    [['גבינה בולגרית','בולגרית','פטה','גבינת פטה'],264,0.9,null,1],
    [['חלומי','גבינת חלומי'],321,null,null,2],
    [['אורז','אורז לבן','אורז בסמטי','אורז יסמין'],365,0.8,null,0],
    [['אורז מלא'],362,0.8,null,0],
    [['פסטה','ספגטי','פנה','פוסילי','אטריות','מקרוני','לזניה','לזניה יבשה'],371,0.4,null,0],
    [['קוסקוס'],376,0.75,null,0],
    [['בורגול','פתיתים'],342,0.7,null,0],
    [['קינואה'],368,0.75,null,0],
    [['שיבולת שועל','קוואקר','שיבולת שועל גרוסה'],389,0.37,null,0],
    [['פירורי לחם','פירורי פנקו','פנקו'],395,0.45,null,0],
    [['לחם','לחם פרוס','פרוסת לחם'],265,null,30,0],
    [['פיתה'],275,null,70,0],
    [['טורטייה','לאפה'],310,null,60,0],
    [['עדשים','עדשים כתומות','עדשים ירוקות','עדשים שחורות'],353,0.8,null,0],
    [['חומוס יבש','גרגרי חומוס יבשים'],364,0.8,null,0],
    [['גרגרי חומוס','חומוס מבושל','חומוס שימורים','גרגרי חומוס מבושלים'],164,0.9,null,0],
    [['שעועית','שעועית לבנה','שעועית אדומה','שעועית שחורה'],127,0.85,null,0],
    [['תירס','גרעיני תירס'],86,0.75,null,0],
    [['אפונה'],81,0.75,null,0],
    [['תפוח אדמה','תפוחי אדמה','תפו"א','תפוא'],77,null,170,0],
    [['בטטה','בטטות'],86,null,200,0],
    [['בצל','בצלים','בצל יבש'],40,null,110,0],
    [['בצל ירוק','בצלצל'],32,null,15,0],
    [['שום','שן שום','שיני שום'],149,0.6,4,0],
    [['גזר','גזרים'],41,null,70,0],
    [['עגבנייה','עגבניות','עגבניה','עגבנייה שרי','עגבניות שרי'],18,null,120,0],
    [['מלפפון','מלפפונים'],15,null,100,0],
    [['פלפל','פלפל אדום','פלפל צהוב','פלפל ירוק','פלפלים'],31,null,150,0],
    [['חציל','חצילים'],25,null,300,0],
    [['קישוא','קישואים'],17,null,200,0],
    [['ברוקולי'],34,null,null,0],
    [['כרובית'],25,null,null,0],
    [['פטריות','פטריות שמפיניון','שמפיניון'],22,null,null,0],
    [['תרד'],23,null,null,0],
    [['חסה'],15,null,null,0],
    [['כרוב','כרוב לבן','כרוב סגול'],25,null,null,0],
    [['דלעת'],26,null,null,0],
    [['סלק'],43,null,null,0],
    [['אבוקדו'],160,null,200,0],
    [['לימון','לימונים'],29,null,60,0],
    [['מיץ לימון'],22,1.03,null,0],
    [['תפוח','תפוחים','תפוח עץ'],52,null,180,0],
    [['בננה','בננות'],89,null,120,0],
    [['תפוז','תפוזים'],47,null,150,0],
    [['מיץ תפוזים','מיץ תפוז'],45,1.04,null,0],
    [['אוכמניות','פטל','תות','תותים','תות שדה'],45,null,null,0],
    [['צימוקים'],299,0.65,null,0],
    [['תמרים','תמר'],277,null,8,0],
    [['שקדים','שקד'],579,0.6,null,0],
    [['אגוזי מלך','אגוז מלך'],654,0.45,null,0],
    [['בוטנים','בוטן'],567,0.65,null,0],
    [['פיסטוק'],560,0.6,null,0],
    [['קשיו'],553,0.6,null,0],
    [['שומשום'],573,0.6,null,0],
    [['זרעי צ\'יה','צ\'יה'],486,0.65,null,0],
    [['זרעי פשתן','פשתן'],534,0.6,null,0],
    [['קוקוס','קוקוס טחון','שבבי קוקוס'],660,0.4,null,0],
    [['טחינה','טחינה גולמית'],595,1.0,null,0],
    [['חמאת בוטנים'],588,1.1,null,0],
    [['שוקולד מריר','שוקולד','שוקולד מריר מגורד'],546,null,null,0],
    [['שוקולד חלב'],535,null,null,1],
    [['צ\'יפס שוקולד','שוקולד צ\'יפס','שבבי שוקולד'],520,0.7,null,2],
    [['אבקת קקאו','קקאו'],228,0.4,null,0],
    [['אבקת אפייה'],53,0.9,null,0],
    [['שמרים','שמרים יבשים','שמרים טריים'],325,0.6,null,0],
    [['תמצית וניל','וניל','סוכר וניל'],288,1.0,null,0],
    [['מיונז'],680,0.95,null,0],
    [['קטשופ'],100,1.1,null,0],
    [['חרדל'],66,1.05,null,0],
    [['רוטב סויה','סויה'],53,1.15,null,0],
    [['רסק עגבניות'],82,1.1,null,0],
    [['עגבניות מרוסקות','עגבניות מגורדות','עגבניות קלופות','רוטב עגבניות'],32,1.05,null,0],
    [['חומץ','חומץ בלסמי','חומץ תפוחים'],20,1.0,null,0],
    [['יין','יין אדום','יין לבן'],83,0.99,null,0],
    [['עוף','חזה עוף','חזה עוף טרי'],120,null,null,0],
    [['שוק עוף','שוקיים','פרגית','כרעיים','עוף שלם'],170,null,null,0],
    [['בשר טחון','בשר בקר טחון','בקר טחון','בשר בקר','בשר','סטייק','אנטריקוט'],250,null,null,0],
    [['סלמון','פילה סלמון'],208,null,null,0],
    [['טונה','טונה בשימורים'],116,null,null,0],
    [['דג','פילה דג','דג לבן','דניס','בורי'],110,null,null,0],
    [['שרימפס','שרימפסים'],99,null,null,0],
    [['טופו'],76,null,null,0],
    [['מים'],0,1.0,null,0],
    [['מלח','מלח ים','מלח גס'],0,1.2,null,0],
    [['סודה לשתייה','סודה לשתיה','בייקינג סודה'],0,1.0,null,0],
    [['פלפל שחור','פלפל שחור גרוס'],251,0.5,null,0],
    [['פפריקה','פפריקה מתוקה','פפריקה חריפה'],282,0.5,null,0],
    [['כמון'],375,0.5,null,0],
    [['כורכום'],312,0.6,null,0],
    [['קינמון'],247,0.55,null,0],
    [['אורגנו','בזיליקום','תימין','רוזמרין','עשבי תיבול'],270,0.2,null,0],
    [['פטרוזיליה','כוסברה','שמיר','נענע','עירית'],36,0.2,null,0]
  ];

  function norm(s) {
    return String(s || '').replace(/[\u0591-\u05C7]/g, '').replace(/["'\u05F3\u05F4\u2019\u201D\u201C`]/g, '').replace(/[()\[\],.]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function esc(s) { return (typeof escapeHtml === 'function') ? escapeHtml(s) : String(s); }
  function esc2(s) { return String(s).replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'); }

  var INDEX = [];
  T.forEach(function (row) {
    row[0].forEach(function (a) {
      var n = norm(a);
      if (n) INDEX.push({ alias: n, row: row, re: new RegExp('(^|\\s)[והבלכמש]?' + esc2(n) + '(?=\\s|$)') });
    });
  });
  INDEX.sort(function (a, b) { return b.alias.length - a.alias.length; });

  function loadCustom() { try { return JSON.parse(localStorage.getItem(CUSTOM_KEY) || '{}'); } catch (e) { return {}; } }
  function saveCustom(c) { localStorage.setItem(CUSTOM_KEY, JSON.stringify(c)); }

  function lookup(name, custom) {
    var n = norm(name);
    if (custom && custom[n]) return { kcal100: custom[n].kcal, d: 1, u: null, lac: 0, custom: true, perUnit: !!custom[n].perUnit, key: n };
    for (var i = 0; i < INDEX.length; i++) {
      if (INDEX[i].re.test(n)) { var r = INDEX[i].row; return { kcal100: r[1], d: r[2], u: r[3], lac: r[4], key: n }; }
    }
    return null;
  }

  var UNITLIKE = { '': 1, 'יחידות': 1, 'יחידה': 1, 'יח': 1, 'שן': 1, 'שיני': 1, 'פרוסה': 1, 'פרוסות': 1 };
  var TINY = { 'קורט': 1, 'מעט': 1, 'לפי הטעם': 1, 'צמצום': 1 };

  // ברירות מחדל כשחסרה כמות או שהיחידה לא ברורה.
  // u = גרם ליחידה אחת; ps = גרם למנה (כשאין כמות); t = גרם כולל (כשאין כמות)
  // [תבנית שם, {u, ps, t}]
  var DEF = [
    [/מיץ לימון/, { u: 30, t: 15 }],
    [/שמן|חמאה|מרגרינה/, { u: 14, t: 14 }],
    [/שום/, { u: 5, t: 10 }],
    [/בצל ירוק|בצלצל/, { u: 15, t: 30 }],
    [/פלפל שחור|פפריקה|כמון|כורכום|קינמון|אורגנו|בזיליקום|תימין|רוזמרין|עשבי תיבול|אבקת אפייה|סודה/, { u: 2, t: 2 }],
    [/פטרוזיליה|כוסברה|שמיר|נענע|עירית/, { u: 10, t: 10 }],
    [/^מלח|מלח /, { u: 0, t: 0 }],
    [/^מים/, { u: 0, t: 0 }],
    [/פסטה|ספגטי|פנה|פוסילי|אטריות|מקרוני|לזניה|אורז|קוסקוס|בורגול|פתיתים|קינואה/, { ps: 85 }],
    [/סלמון|דג|דניס|בורי|טונה|שרימפס|עוף|חזה|שוק|פרגית|בשר|בקר|סטייק|אנטריקוט|טופו/, { u: 180, ps: 150 }],
    [/פטה|בולגרית|גבינ|מוצרלה|חלומי|צדר|צ.דר|פרמזן|ריקוטה/, { u: 100, t: 50 }],
    [/שוקולד/, { u: 100, t: 40 }],
    [/ברוקולי|כרובית|פטריות|שמפיניון|תרד|חסה|כרוב|דלעת|סלק|קישוא|חציל|גזר|פלפל|עגבני|מלפפון|בצל/, { u: 150, t: 150 }],
    [/תותים|תות|אוכמניות|פטל/, { u: 100, t: 100 }],
    [/קמח|סוכר|עמילן|קורנפלור|שקדים|אגוז|בוטנים|טחינה|דבש|מייפל|סילאן|פירורי|שיבולת/, { u: 30, t: 30 }]
  ];
  var FALLBACK = { u: 50, t: 30 };

  function defFor(name) {
    var n = norm(name);
    for (var i = 0; i < DEF.length; i++) if (DEF[i][0].test(n)) return DEF[i][1];
    return FALLBACK;
  }

  function toGrams(amount, unit, info) {
    var a = Number(amount) || 0;
    var u = norm(unit);
    if (u === 'גרם' || u === 'ג' || u === 'גר') return a;
    if (u === 'קג' || u === 'קילוגרם') return a * 1000;
    var ml = null;
    if (u === 'מל') ml = a;
    else if (u === 'ליטר' || u === 'ל') ml = a * 1000;
    else if (ML[u]) ml = a * ML[u];
    if (ml !== null) return info.d ? ml * info.d : null;
    if (UNITLIKE[u]) return info.u ? a * info.u : null;
    return null;
  }

  function estimate(recipe) {
    var custom = loadCustom();
    var fix = recipe.kcalFix || {};
    var servingsAssumed = !(Number(recipe.servings) > 0);
    var servings = servingsAssumed ? 4 : Number(recipe.servings);
    var res = { total: 0, items: [], assumed: [], unknown: [], lactose: [], lowLactose: [], count: 0, servings: servings, servingsAssumed: servingsAssumed };
    (recipe.ingredients || []).forEach(function (ing) {
      res.count++;
      var amount = Number(ing.amount) || 0;
      var info = lookup(ing.name, custom);
      if (!info) { res.unknown.push(ing.name); return; }
      if (info.lac === 1) res.lactose.push(ing.name);
      if (info.lac === 2) res.lowLactose.push(ing.name);
      var key = norm(ing.name);
      var u = norm(ing.unit);
      var kcal = null, note = '';
      if (info.custom && info.perUnit && amount > 0) {
        kcal = amount * info.kcal100;
      } else if (amount > 0 && !TINY[u]) {
        var g = toGrams(amount, ing.unit, info);
        if (g !== null) { kcal = g * info.kcal100 / 100; }
        else {
          var d = defFor(ing.name), gg;
          if (d.ps && UNITLIKE[u]) gg = d.ps * servings;
          else gg = (d.u !== undefined ? d.u : FALLBACK.u) * amount;
          kcal = gg * info.kcal100 / 100;
          note = 'הנחה: ' + Math.round(gg) + ' גרם';
        }
      } else {
        var d2 = defFor(ing.name), g2;
        if (d2.ps) g2 = d2.ps * servings;
        else g2 = d2.t !== undefined ? d2.t : FALLBACK.t;
        kcal = g2 * info.kcal100 / 100;
        note = g2 === 0 ? 'ללא קלוריות' : 'הנחה: ' + Math.round(g2) + ' גרם';
      }
      var assumed = !!note;
      if (fix[key] >= 0 && fix[key] !== undefined && fix[key] !== null) { kcal = Number(fix[key]); note = 'תוקן ידנית'; assumed = true; }
      res.total += kcal;
      res.items.push({ name: ing.name, key: key, kcal: kcal, assumed: assumed, note: note });
      if (assumed) res.assumed.push({ name: ing.name, key: key, kcal: kcal, note: note });
    });
    return res;
  }

  function fmt(n) { return Math.round(n).toLocaleString('he-IL'); }

  function buildHtml(recipe, r) {
    var override = Number(recipe.kcalOverride) || 0;
    var total = override > 0 ? override : r.total;
    var perServing = r.servings > 0 ? total / r.servings : 0;
    var h = '<div class="cal-box" style="margin:14px 0;padding:14px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;">';
    h += '<h3 class="recipe-section-title" style="margin-top:0">🔥 קלוריות</h3>';
    if (total > 0) {
      h += '<div style="text-align:center;line-height:1.3">';
      h += '<div style="font-size:2.2em;font-weight:800;color:#c2410c">≈ ' + fmt(perServing) + '</div>';
      h += '<div style="font-size:1.05em">קק״ל <strong>למנה</strong> (' + (r.servings % 1 ? r.servings : fmt(r.servings)) + ' מנות)</div>';
      h += '<div style="font-size:1.05em;margin-top:4px">סה״כ במתכון: <strong>≈ ' + fmt(total) + ' קק״ל</strong></div>';
      h += '</div>';
    } else {
      h += '<div>אין מספיק מצרכים מוכרים לחישוב.</div>';
    }
    var nA = r.assumed.length;
    h += '<div style="font-size:.85em;color:#7c2d12;margin-top:8px;text-align:center">' + (override > 0 ? 'הוזן ידנית. ' : 'הערכה אוטומטית. ') +
      (nA ? 'כולל ' + nA + ' מצרכים בכמות מוערכת.' : '') + (r.servingsAssumed ? ' מספר המנות לא צוין, חושב לפי 4.' : '') + '</div>';

    if (r.lactose.length || r.lowLactose.length) {
      h += '<div style="margin-top:10px;font-size:.9em">';
      if (r.lactose.length) h += '🥛 <strong>מכיל לקטוז:</strong> ' + r.lactose.map(esc).join(', ') + '<br>';
      if (r.lowLactose.length) h += '🧀 מעט לקטוז (חמאה/גבינה קשה): ' + r.lowLactose.map(esc).join(', ');
      h += '</div>';
    }

    h += '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:600">איך חושב? (אופציונלי: תיקון)</summary>';
    h += '<div style="font-size:.85em;color:#7c2d12;margin:6px 0">טבלת ערכים ממוצעים, מצרכים לפני בישול. אין צורך למלא כלום. אפשר לתקן מצרך או להזין סה״כ ידני.</div>';
    if (nA) {
      h += '<div style="font-size:.9em"><strong>מצרכים בכמות מוערכת:</strong>';
      r.assumed.forEach(function (a, i) {
        h += '<div style="display:flex;gap:6px;align-items:center;margin-top:6px"><span style="flex:1">' + esc(a.name) + ' <em>(' + esc(a.note) + ', ≈ ' + fmt(a.kcal) + ')</em></span>' +
          '<input type="text" inputmode="decimal" dir="ltr" class="cal-fix" data-key="' + esc(a.key) + '" placeholder="קק״ל" style="width:80px" /></div>';
      });
      h += '</div>';
    }
    if (r.items.length) {
      h += '<ul style="margin:8px 0;padding-inline-start:18px;font-size:.9em">';
      r.items.slice().sort(function (a, b) { return b.kcal - a.kcal; }).forEach(function (it) {
        h += '<li>' + esc(it.name) + ': ≈ ' + fmt(it.kcal) + '</li>';
      });
      h += '</ul>';
    }
    if (r.unknown.length) h += '<div style="font-size:.85em;color:#7c2d12">לא זוהו (לא נספרו): ' + r.unknown.map(esc).join(', ') + '</div>';
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:end">';
    h += '<label style="flex:1;min-width:90px;font-size:.9em">מספר מנות<input type="text" inputmode="decimal" id="cal-servings" dir="ltr" value="' + (Number(recipe.servings) || '') + '" style="width:100%" /></label>';
    h += '<label style="flex:1;min-width:140px;font-size:.9em">סה״כ קק״ל ידני<input type="text" inputmode="decimal" id="cal-override" dir="ltr" value="' + (override || '') + '" placeholder="מחליף את החישוב" style="width:100%" /></label>';
    h += '<button type="button" id="cal-save" class="btn-primary-sm">שמירה</button></div>';
    h += '</details></div>';
    return h;
  }

  function attach(recipeId) {
    var recipe = recipes.find(function (r) { return r.id === recipeId; });
    var body = document.getElementById('modal-body');
    if (!recipe || !body || body.querySelector('.cal-box')) return;
    var list = body.querySelector('.steps-list') || body.querySelector('.ingredients-list');
    if (!list) return;
    var r = estimate(recipe);
    list.insertAdjacentHTML('afterend', buildHtml(recipe, r));

    document.getElementById('cal-save').addEventListener('click', function () {
      var s = parseFloat(document.getElementById('cal-servings').value.replace(',', '.'));
      var o = parseFloat(document.getElementById('cal-override').value.replace(',', '.'));
      recipe.servings = s > 0 ? s : 0;
      recipe.kcalOverride = o > 0 ? o : 0;
      var fix = recipe.kcalFix || {};
      body.querySelectorAll('.cal-fix').forEach(function (inp) {
        var v = parseFloat(inp.value.replace(',', '.'));
        if (inp.value.trim() !== '' && v >= 0) fix[inp.dataset.key] = v;
      });
      recipe.kcalFix = fix;
      saveAllData();
      openRecipeModal(recipeId);
    });
  }

  // עטיפה של פתיחת המתכון: מוסיף את אזור הקלוריות אחרי המצרכים
  if (typeof openRecipeModal === 'function') {
    var orig = openRecipeModal;
    openRecipeModal = function (id) {
      orig(id);
      try { attach(id); } catch (e) { console.error('calories', e); }
    };
  }

  if (typeof module !== 'undefined') module.exports = { estimate: estimate, lookup: lookup, norm: norm };
})();
