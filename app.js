// מפתחות אחסון מקומי
const STORAGE_KEYS = {
  API_KEY: 'my_recipes_gemini_key',
  RECIPES: 'my_recipes_list',
  SHOPPING: 'my_recipes_shopping'
};

// מצב האפליקציה
let recipes = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || '[]');
let shoppingState = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOPPING) || '{"recipeIds": [], "checked": {}}');
let selectedImageBase64 = null;
let selectedImageMime = null;
let activeModalRecipeId = null;

// אתחול
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initSettings();
  initAddRecipe();
  initModal();
  initShopping();
  renderRecipesList();
  renderShoppingList();
});

// ================= ניווט =================
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(btn => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.target, btn.dataset.title);
    });
  });
}

function switchTab(targetId, titleText) {
  document.querySelectorAll('.nav-item').forEach(b => {
    b.classList.toggle('active', b.dataset.target === targetId);
  });
  document.querySelectorAll('.view').forEach(v => {
    v.classList.toggle('active', v.id === targetId);
  });
  if (titleText) {
    document.getElementById('header-title').textContent = titleText;
  }
}

// ================= הגדרות וגיבוי =================
function initSettings() {
  const apiKeyInput = document.getElementById('api-key-input');
  const statusEl = document.getElementById('api-key-status');
  const savedKey = localStorage.getItem(STORAGE_KEYS.API_KEY);

  if (savedKey) {
    apiKeyInput.value = savedKey;
    statusEl.textContent = '✓ מפתח API שמור במכשיר';
  }

  document.getElementById('save-api-key-btn').addEventListener('click', () => {
    const val = apiKeyInput.value.trim();
    if (!val) {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
      statusEl.textContent = 'המפתח הוסר.';
      return;
    }
    localStorage.setItem(STORAGE_KEYS.API_KEY, val);
    statusEl.textContent = '✓ המפתח נשמר בהצלחה!';
  });

  // ייצוא JSON
  document.getElementById('export-btn').addEventListener('click', () => {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      recipes,
      shoppingState
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `recipes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // ייבוא JSON
  document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!Array.isArray(data.recipes)) throw new Error('קובץ לא תקין');
        recipes = data.recipes;
        if (data.shoppingState) shoppingState = data.shoppingState;
        saveAllData();
        renderRecipesList();
        renderShoppingList();
        alert(`יובאו בהצלחה ${recipes.length} מתכונים!`);
      } catch (err) {
        alert('שגיאה בקריאת קובץ הגיבוי. ודאי שמדובר בקובץ JSON שיוצא מהאפליקציה.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });
}

function saveAllData() {
  localStorage.setItem(STORAGE_KEYS.RECIPES, JSON.stringify(recipes));
  localStorage.setItem(STORAGE_KEYS.SHOPPING, JSON.stringify(shoppingState));
}

// ================= הוספת מתכון + Gemini API =================
function initAddRecipe() {
  const imageInput = document.getElementById('recipe-image');
  const previewContainer = document.getElementById('image-preview-container');
  const previewImg = document.getElementById('image-preview');
  const labelText = document.getElementById('image-label-text');

  imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      selectedImageBase64 = dataUrl.split(',')[1];
      selectedImageMime = file.type || 'image/jpeg';
      previewImg.src = dataUrl;
      previewContainer.classList.remove('hidden');
      labelText.textContent = '✓ תמונה נבחרה (לחצי להחלפה)';
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('remove-image-btn').addEventListener('click', clearImageSelection);
  document.getElementById('extract-btn').addEventListener('click', handleExtractRecipe);
}

function clearImageSelection() {
  selectedImageBase64 = null;
  selectedImageMime = null;
  document.getElementById('recipe-image').value = '';
  document.getElementById('image-preview-container').classList.add('hidden');
  document.getElementById('image-label-text').textContent = '📷 בחרי תמונה או צילום מסך';
}

function showAddAlert(message, type = 'error') {
  const alertEl = document.getElementById('add-alert');
  alertEl.textContent = message;
  alertEl.className = `alert ${type}`;
  alertEl.classList.remove('hidden');
}

function hideAddAlert() {
  document.getElementById('add-alert').classList.add('hidden');
}

async function handleExtractRecipe() {
  hideAddAlert();
  const apiKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
  if (!apiKey) {
    showAddAlert('חסר מפתח Gemini API. עברי ללשונית "הגדרות" והזיני מפתח קודם.', 'error');
    return;
  }

  const url = document.getElementById('recipe-url').value.trim();
  const text = document.getElementById('recipe-text').value.trim();

  if (!url && !text && !selectedImageBase64) {
    showAddAlert('הדביקי קישור, טקסט של מתכון או בחרי צילום מסך.', 'error');
    return;
  }

  // בדיקה מוקדמת אם הוזן רק קישור לאינסטגרם/טיקטוק בלי טקסט או תמונה
  const isSocialUrl = /instagram\.com|tiktok\.com|vm\.tiktok\.com/i.test(url);
  if (isSocialUrl && !text && !selectedImageBase64) {
    showAddAlert(
      'קישורים מאינסטגרם וטיקטוק חסומים לרוב לגישה אוטומטית. הדביקי בבקשה את טקסט הפוסט בתיבת הטקסט למעלה או העלי צילום מסך של המתכון, ונמשיך משם!',
      'warning'
    );
    return;
  }

  setLoading(true, url ? 'קוראת את הקישור ומחלצת מתכון...' : 'מחלצת מתכון בעזרת Gemini...');

  try {
    const recipeData = await callGeminiExtract({
      apiKey,
      url,
      text,
      imageBase64: selectedImageBase64,
      imageMime: selectedImageMime
    });

    if (recipeData.blocked) {
      showAddAlert(
        recipeData.reason || 'לא הצלחתי לגשת לתוכן הקישור (ייתכן שהאתר חוסם גישה אוטומטית). הדביקי בבקשה את טקסט הפוסט או העלי צילום מסך.',
        'warning'
      );
      return;
    }

    const newRecipe = {
      id: 'rec_' + Date.now(),
      title: recipeData.title || 'מתכון ללא שם',
      sourceUrl: url || '',
      ingredients: Array.isArray(recipeData.ingredients) ? recipeData.ingredients : [],
      steps: Array.isArray(recipeData.steps) ? recipeData.steps : [],
      createdAt: new Date().toISOString()
    };

    recipes.unshift(newRecipe);
    saveAllData();

    // ניקוי טופס ומעבר למתכון
    document.getElementById('recipe-url').value = '';
    document.getElementById('recipe-text').value = '';
    clearImageSelection();

    renderRecipesList();
    switchTab('view-recipes', 'המתכונים שלי');
    openRecipeModal(newRecipe.id);

  } catch (err) {
    console.error(err);
    showAddAlert('שגיאה בחילוץ המתכון: ' + err.message, 'error');
  } finally {
    setLoading(false);
  }
}

async function callGeminiExtract({ apiKey, url, text, imageBase64, imageMime }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemPrompt = `אתה עוזר קולינרי מומחה. תפקידך לחלץ מתכון מהקלט שסופק (קישור אינטרנט, טקסט חופשי או תמונה/צילום מסך) ולהחזיר אך ורק אובייקט JSON תקין בעברית, ללא טקסט מקדים וללא בלוקים של markdown.

כללים קריטיים:
1. אם סופק קישור לאתר ואינך מצליח לגשת לתוכן שלו או שהתוכן חסום/ריק (למשל אינסטגרם, טיקטוק או חומת תשלום) ולא סופק טקסט או תמונה חלופיים, החזר:
{"blocked": true, "reason": "הקישור חסום לגישה אוטומטית. אנא הדביקי את טקסט הפוסט או העלי צילום מסך."}
2. תרגם את כל המתכון לעברית טבעית וברורה.
3. המר את כל הכמויות ליחידות מטריות תקניות בעברית בלבד מתוך הרשימה: "גרם", "ק\\"ג", "מ\\"ל", "ליטר", "כפות", "כפיות", "יחידות" (או מחרוזת ריקה "" לדברים כמו "קורט מלח" או "לפי הטעם"). לדוגמה: 1 cup קמח -> 140 גרם; 1 cup נוזלים -> 240 מ"ל; 1 oz -> 28 גרם; 1 lb -> 450 גרם.
4. שמור על שמות מצרכים נקיים ואחידים (למשל "חמאה", "קמח לבן", "סוכר") כדי שניתן יהיה לאחד אותם ברשימת קניות.

מבנה ה-JSON הנדרש:
{
  "blocked": false,
  "title": "שם המתכון בעברית",
  "ingredients": [
    { "name": "שם המצרך הנקי", "amount": 250, "unit": "גרם", "notes": "הערה אופציונלית כמו מומסת או קצוץ" }
  ],
  "steps": [
    "שלב הכנה ראשון מפורט",
    "שלב הכנה שני מפורט"
  ]
}`;

  const parts = [];
  let userInstruction = 'חלץ את המתכון מהמקורות הבאים:\n';
  if (url) userInstruction += `קישור למתכון: ${url}\n`;
  if (text) userInstruction += `טקסט מצורף:\n${text}\n`;
  if (imageBase64) userInstruction += `מצורפת תמונה / צילום מסך של המתכון.\n`;

  parts.push({ text: userInstruction });

  if (imageBase64) {
    parts.push({
      inline_data: {
        mime_type: imageMime,
        data: imageBase64
      }
    });
  }

  const body = {
    system_instruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.1
    }
  };

  // הפעלת URL Context Tool של Gemini כאשר יש קישור
  if (url) {
    body.tools = [{ url_context: {} }];
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error?.message || `HTTP ${response.status}`);
  }

  const data = await response.json();
  const candidate = data.candidates?.[0];
  const rawText = candidate?.content?.parts?.map(p => p.text || '').join('') || '';

  // ניקוי סימני Markdown אם המודל הוסיף אותם
  const cleanedJson = rawText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();

  try {
    return JSON.parse(cleanedJson);
  } catch (e) {
    // אם המודל החזיר הסבר טקסטואלי שהוא לא מצליח לקרוא את הקישור
    if (url && !text && !imageBase64) {
      return {
        blocked: true,
        reason: 'לא הצלחתי לקרוא את תוכן הקישור. הדביקי בבקשה את טקסט הפוסט או העלי צילום מסך.'
      };
    }
    throw new Error('התשובה מ-Gemini לא הייתה במבנה תקין. נסי שוב.');
  }
}

function setLoading(isLoading, text = '') {
  const loader = document.getElementById('loader');
  if (text) document.getElementById('loader-text').textContent = text;
  loader.classList.toggle('hidden', !isLoading);
}

// ================= מסך מתכונים ומודאל =================
document.getElementById('search-input').addEventListener('input', (e) => {
  renderRecipesList(e.target.value);
});

function renderRecipesList(query = '') {
  const listEl = document.getElementById('recipes-list');
  const emptyEl = document.getElementById('empty-recipes');
  const q = query.trim().toLowerCase();

  const filtered = recipes.filter(r => {
    if (!q) return true;
    const inTitle = r.title.toLowerCase().includes(q);
    const inIng = r.ingredients.some(i => i.name.toLowerCase().includes(q));
    return inTitle || inIng;
  });

  listEl.innerHTML = '';
  if (filtered.length === 0) {
    emptyEl.classList.remove('hidden');
    return;
  }
  emptyEl.classList.add('hidden');

  filtered.forEach(recipe => {
    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.innerHTML = `
      <div class="recipe-card-title">${escapeHtml(recipe.title)}</div>
      <div class="recipe-card-meta">
        <span>🥗 ${recipe.ingredients.length} מצרכים</span>
        <span>📝 ${recipe.steps.length} שלבים</span>
      </div>
    `;
    card.addEventListener('click', () => openRecipeModal(recipe.id));
    listEl.appendChild(card);
  });
}

function initModal() {
  document.getElementById('close-modal-btn').addEventListener('click', closeRecipeModal);
  document.getElementById('modal-backdrop').addEventListener('click', closeRecipeModal);

  document.getElementById('modal-delete-btn').addEventListener('click', () => {
    if (!activeModalRecipeId) return;
    if (!confirm('למחוק את המתכון לצמיתות?')) return;
    recipes = recipes.filter(r => r.id !== activeModalRecipeId);
    shoppingState.recipeIds = shoppingState.recipeIds.filter(id => id !== activeModalRecipeId);
    saveAllData();
    renderRecipesList(document.getElementById('search-input').value);
    renderShoppingList();
    closeRecipeModal();
  });

  document.getElementById('modal-add-shopping-btn').addEventListener('click', () => {
    if (!activeModalRecipeId) return;
    if (!shoppingState.recipeIds.includes(activeModalRecipeId)) {
      shoppingState.recipeIds.push(activeModalRecipeId);
      saveAllData();
      renderShoppingList();
    }
    const btn = document.getElementById('modal-add-shopping-btn');
    btn.textContent = '✓ נוסף לרשימה!';
    setTimeout(() => {
      btn.textContent = '🛒 הוסף לרשימת קניות';
    }, 1500);
  });
}

function openRecipeModal(recipeId) {
  const recipe = recipes.find(r => r.id === recipeId);
  if (!recipe) return;
  activeModalRecipeId = recipeId;

  const isInShopping = shoppingState.recipeIds.includes(recipeId);
  document.getElementById('modal-add-shopping-btn').textContent = isInShopping
    ? '✓ ברשימת הקניות'
    : '🛒 הוסף לרשימת קניות';

  const ingredientsHtml = recipe.ingredients.map(ing => {
    const qtyStr = formatQuantity(ing.amount, ing.unit);
    const notesStr = ing.notes ? ` (${escapeHtml(ing.notes)})` : '';
    return `
      <li>
        <span>${escapeHtml(ing.name)}${notesStr}</span>
        <strong>${escapeHtml(qtyStr)}</strong>
      </li>
    `;
  }).join('');

  const stepsHtml = recipe.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('');

  const sourceLinkHtml = recipe.sourceUrl
    ? `<a href="${escapeHtml(recipe.sourceUrl)}" target="_blank" rel="noopener" class="modal-source">🔗 למקור המתכון</a>`
    : '';

  document.getElementById('modal-body').innerHTML = `
    <h2 class="modal-recipe-title">${escapeHtml(recipe.title)}</h2>
    ${sourceLinkHtml}
    <h3 class="recipe-section-title">מצרכים</h3>
    <ul class="ingredients-list">${ingredientsHtml}</ul>
    <h3 class="recipe-section-title">אופן ההכנה</h3>
    <ol class="steps-list">${stepsHtml}</ol>
  `;

  document.getElementById('recipe-modal').classList.remove('hidden');
}

function closeRecipeModal() {
  document.getElementById('recipe-modal').classList.add('hidden');
  activeModalRecipeId = null;
}

// ================= רשימת קניות מאוחדת =================
function initShopping() {
  document.getElementById('clear-shopping-btn').addEventListener('click', () => {
    if (shoppingState.recipeIds.length === 0) return;
    if (!confirm('לנקות את כל רשימת הקניות?')) return;
    shoppingState = { recipeIds: [], checked: {} };
    saveAllData();
    renderShoppingList();
  });
}

// נרמול יחידות תואמות לבסיס אחיד (גרם / מ"ל) לצורך סכימה
function normalizeIngredient(ing) {
  const cleanName = ing.name.trim().replace(/\s+/g, ' ');
  const amount = Number(ing.amount) || 0;
  const rawUnit = (ing.unit || '').trim();

  // משקל -> גרם
  if (rawUnit === 'ק"ג' || rawUnit === 'קג' || rawUnit === 'קילוגרם') {
    return { key: `${cleanName}|weight`, name: cleanName, type: 'weight', baseAmount: amount * 1000 };
  }
  if (rawUnit === 'גרם' || rawUnit === "ג'" || rawUnit === 'ג') {
    return { key: `${cleanName}|weight`, name: cleanName, type: 'weight', baseAmount: amount };
  }

  // נפח -> מ"ל
  if (rawUnit === 'ליטר' || rawUnit === "ל'") {
    return { key: `${cleanName}|volume`, name: cleanName, type: 'volume', baseAmount: amount * 1000 };
  }
  if (rawUnit === 'מ"ל' || rawUnit === 'מל') {
    return { key: `${cleanName}|volume`, name: cleanName, type: 'volume', baseAmount: amount };
  }

  // שאר היחידות (כפות, כפיות, יחידות וכו')
  return { key: `${cleanName}|${rawUnit}`, name: cleanName, type: 'other', unit: rawUnit, baseAmount: amount };
}

function formatAggregatedItem(item) {
  if (item.type === 'weight') {
    if (item.baseAmount >= 1000) {
      return `${roundNum(item.baseAmount / 1000)} ק"ג`;
    }
    return `${roundNum(item.baseAmount)} גרם`;
  }
  if (item.type === 'volume') {
    if (item.baseAmount >= 1000) {
      return `${roundNum(item.baseAmount / 1000)} ליטר`;
    }
    return `${roundNum(item.baseAmount)} מ"ל`;
  }
  return formatQuantity(item.baseAmount, item.unit);
}

function formatQuantity(amount, unit) {
  const num = Number(amount);
  if (!num && !unit) return '';
  if (!num) return unit;
  return `${roundNum(num)} ${unit || ''}`.trim();
}

function roundNum(n) {
  return Math.round(n * 100) / 100;
}

function renderShoppingList() {
  const listEl = document.getElementById('shopping-list');
  const emptyEl = document.getElementById('empty-shopping');
  const countEl = document.getElementById('shopping-recipes-count');
  const badgeEl = document.getElementById('shopping-badge');

  // סינון מתכונים שעדיין קיימים
  const activeRecipes = shoppingState.recipeIds
    .map(id => recipes.find(r => r.id === id))
    .filter(Boolean);

  countEl.textContent = `${activeRecipes.length} מתכונים ברשימה`;

  const aggregatedMap = new Map();

  activeRecipes.forEach(recipe => {
    recipe.ingredients.forEach(ing => {
      const norm = normalizeIngredient(ing);
      if (aggregatedMap.has(norm.key)) {
        aggregatedMap.get(norm.key).baseAmount += norm.baseAmount;
      } else {
        aggregatedMap.set(norm.key, { ...norm });
      }
    });
  });

  const items = Array.from(aggregatedMap.values());
  listEl.innerHTML = '';

  if (items.length === 0) {
    listEl.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    badgeEl.classList.add('hidden');
    return;
  }

  listEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');

  const uncheckedCount = items.filter(i => !shoppingState.checked[i.key]).length;
  badgeEl.textContent = uncheckedCount;
  badgeEl.classList.toggle('hidden', uncheckedCount === 0);

  items.forEach(item => {
    const isChecked = !!shoppingState.checked[item.key];
    const row = document.createElement('label');
    row.className = `shopping-item ${isChecked ? 'checked' : ''}`;
    const amountDisplay = formatAggregatedItem(item);

    row.innerHTML = `
      <input type="checkbox" ${isChecked ? 'checked' : ''} />
      <span class="item-text">${escapeHtml(item.name)}</span>
      <span class="item-amount">${escapeHtml(amountDisplay)}</span>
    `;

    row.querySelector('input').addEventListener('change', (e) => {
      shoppingState.checked[item.key] = e.target.checked;
      saveAllData();
      renderShoppingList();
    });

    listEl.appendChild(row);
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

