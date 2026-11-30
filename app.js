// מפתחות אחסון מקומי
const STORAGE_KEYS = {
  API_KEY: 'my_recipes_gemini_key',
  RECIPES: 'my_recipes_list',
  SHOPPING: 'my_recipes_shopping',
  CATEGORIES: 'my_recipes_categories'
};

// מצב האפליקציה
let recipes = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECIPES) || '[]');
let shoppingState = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOPPING) || '{"recipeIds": [], "checked": {}}');
let selectedImages = []; // { base64, mime, dataUrl }
let activeModalRecipeId = null;
let categories = JSON.parse(localStorage.getItem(STORAGE_KEYS.CATEGORIES) || '["בוקר","צהריים","ערב","נשנושים","קינוחים","Thanksgiving"]');
let activeCategory = ''; // ריק = הכל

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
      categories,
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
        if (Array.isArray(data.categories)) categories = data.categories;
        activeCategory = '';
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
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

// ================= הוספת מתכון + Gemini API =================
function initAddRecipe() {
  const imageInput = document.getElementById('recipe-image');

  imageInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    Promise.all(files.map(readImageFile)).then(list => {
      selectedImages = selectedImages.concat(list);
      renderImagePreviews();
    });
    e.target.value = '';
  });

  document.getElementById('remove-image-btn').addEventListener('click', clearImageSelection);
  document.getElementById('extract-btn').addEventListener('click', handleExtractRecipe);
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      resolve({
        base64: dataUrl.split(',')[1],
        mime: file.type || 'image/jpeg',
        dataUrl
      });
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function renderImagePreviews() {
  const container = document.getElementById('image-preview-container');
  const list = document.getElementById('image-previews');
  const labelText = document.getElementById('image-label-text');
  list.innerHTML = '';
  if (selectedImages.length === 0) {
    container.classList.add('hidden');
    labelText.textContent = '📷 בחרי תמונה או כמה צילומי מסך';
    return;
  }
  selectedImages.forEach((img, idx) => {
    const item = document.createElement('div');
    item.className = 'thumb';
    item.innerHTML = `<img src="${img.dataUrl}" alt="תמונה ${idx + 1}" /><button type="button" class="thumb-remove" title="הסרה">✕</button>`;
    item.querySelector('button').addEventListener('click', () => {
      selectedImages.splice(idx, 1);
      renderImagePreviews();
    });
    list.appendChild(item);
  });
  container.classList.remove('hidden');
  labelText.textContent = `✓ ${selectedImages.length} תמונות נבחרו (לחצי להוספה)`;
}

function clearImageSelection() {
  selectedImages = [];
  document.getElementById('recipe-image').value = '';
  renderImagePreviews();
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

  if (!url && !text && selectedImages.length === 0) {
    showAddAlert('הדביקי קישור, טקסט של מתכון או בחרי צילום מסך.', 'error');
    return;
  }

  // בדיקה מוקדמת אם הוזן רק קישור לאינסטגרם/טיקטוק בלי טקסט או תמונה
  const isSocialUrl = /instagram\.com|tiktok\.com|vm\.tiktok\.com/i.test(url);
  if (isSocialUrl && !text && selectedImages.length === 0) {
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
      images: selectedImages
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
      categories: getCheckedCategories('recipe-category'),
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

async function callGeminiExtract({ apiKey, url, text, images = [] }) {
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
  if (images.length === 1) userInstruction += `מצורפת תמונה / צילום מסך של המתכון.\n`;
  if (images.length > 1) userInstruction += `מצורפות ${images.length} תמונות / צילומי מסך שכולם חלקים מאותו מתכון. אחד אותם למתכון אחד.\n`;

  parts.push({ text: userInstruction });

  images.forEach(img => {
    parts.push({
      inline_data: {
        mime_type: img.mime,
        data: img.base64
      }
    });
  });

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
    if (url && !text && images.length === 0) {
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

  renderCategoryUI();
  const filtered = recipes.filter(r => {
    if (activeCategory && !(r.categories || []).includes(activeCategory)) return false;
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
        ${(recipe.categories || []).length ? `<span>🏷️ ${recipe.categories.map(escapeHtml).join(', ')}</span>` : ''}
      </div>
    `;
    card.addEventListener('click', () => openRecipeModal(recipe.id));
    listEl.appendChild(card);
  });
}

// ================= קטגוריות =================
function categoryChecksHtml(selected) {
  return categories.map(c =>
    `<label class="cat-check"><input type="checkbox" value="${escapeHtml(c)}"${(selected || []).includes(c) ? ' checked' : ''} /> ${escapeHtml(c)}</label>`
  ).join('');
}

function getCheckedCategories(containerId) {
  return Array.from(document.querySelectorAll(`#${containerId} input:checked`)).map(i => i.value);
}

function renderCategoryUI() {
  if (activeCategory && !categories.includes(activeCategory)) activeCategory = '';
  const bar = document.getElementById('category-bar');
  bar.innerHTML = '';
  const addChip = (label, cls, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    bar.appendChild(b);
  };
  const rerender = () => renderRecipesList(document.getElementById('search-input').value);
  addChip('הכל', activeCategory === '' ? 'active' : '', () => { activeCategory = ''; rerender(); });
  categories.forEach(c => addChip(c, activeCategory === c ? 'active' : '', () => { activeCategory = c; rerender(); }));
  addChip('➕ קטגוריה', 'chip-add', () => {
    const name = (prompt('שם הקטגוריה החדשה:') || '').trim();
    if (!name) return;
    if (categories.includes(name)) { alert('קטגוריה בשם הזה כבר קיימת.'); return; }
    categories.push(name);
    saveAllData();
    rerender();
  });
  if (activeCategory) {
    addChip('✏️ שינוי שם', 'chip-add', () => {
      const name = (prompt('שם חדש לקטגוריה:', activeCategory) || '').trim();
      if (!name || name === activeCategory) return;
      if (categories.includes(name)) { alert('קטגוריה בשם הזה כבר קיימת.'); return; }
      const old = activeCategory;
      categories = categories.map(c => c === old ? name : c);
      recipes.forEach(r => { if (r.categories) r.categories = r.categories.map(c => c === old ? name : c); });
      activeCategory = name;
      saveAllData();
      rerender();
    });
    addChip('🗑️ מחיקה', 'chip-add', () => {
      if (!confirm(`למחוק את הקטגוריה "${activeCategory}"? המתכונים לא יימחקו, הם יחזרו ללא קטגוריה.`)) return;
      const old = activeCategory;
      categories = categories.filter(c => c !== old);
      recipes.forEach(r => { if (r.categories) r.categories = r.categories.filter(c => c !== old); });
      activeCategory = '';
      saveAllData();
      rerender();
    });
  }
  const sel = document.getElementById('recipe-category');
  sel.innerHTML = categoryChecksHtml(getCheckedCategories('recipe-category'));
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

  document.getElementById('modal-edit-btn').addEventListener('click', () => {
    if (activeModalRecipeId) openEditForm(activeModalRecipeId);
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
  document.getElementById('modal-header-actions').classList.remove('hidden');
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

// ================= עריכת מתכון =================
function ingredientRowHtml(ing) {
  return `
    <div class="edit-ing-row">
      <input type="text" class="ei-name" placeholder="מצרך" value="${escapeHtml(ing.name)}" />
      <input type="text" inputmode="decimal" class="ei-amount" placeholder="כמות" dir="ltr" value="${escapeHtml(ing.amount === 0 || ing.amount ? ing.amount : '')}" />
      <input type="text" class="ei-unit" placeholder="יחידה" value="${escapeHtml(ing.unit)}" />
      <input type="text" class="ei-notes" placeholder="הערה" value="${escapeHtml(ing.notes)}" />
      <button type="button" class="btn-icon-danger ei-del" title="מחיקה">✕</button>
    </div>`;
}

function stepRowHtml(step) {
  return `
    <div class="edit-step-row">
      <textarea class="es-text" rows="3">${escapeHtml(step)}</textarea>
      <button type="button" class="btn-icon-danger es-del" title="מחיקה">✕</button>
    </div>`;
}

function openEditForm(recipeId) {
  const recipe = recipes.find(r => r.id === recipeId);
  if (!recipe) return;

  document.getElementById('modal-header-actions').classList.add('hidden');
  const body = document.getElementById('modal-body');
  body.innerHTML = `
    <div class="edit-top-bar">
      <h2 class="modal-recipe-title">עריכת מתכון</h2>
      <button type="button" id="edit-save-top" class="btn-primary">שמירה</button>
    </div>
    <div class="form-group">
      <label for="edit-title">שם המתכון</label>
      <input type="text" id="edit-title" value="${escapeHtml(recipe.title)}" />
    </div>
    <div class="form-group">
      <label for="edit-source">קישור למקור (אופציונלי)</label>
      <input type="url" id="edit-source" dir="ltr" value="${escapeHtml(recipe.sourceUrl)}" />
    </div>
    <div class="form-group">
      <label>קטגוריות</label>
      <div id="edit-category" class="cat-checks">${categoryChecksHtml(recipe.categories)}</div>
    </div>
    <h3 class="recipe-section-title">מצרכים</h3>
    <div id="edit-ingredients">${recipe.ingredients.map(ingredientRowHtml).join('')}</div>
    <button type="button" id="edit-add-ing" class="btn-secondary">➕ הוספת מצרך</button>
    <h3 class="recipe-section-title">אופן ההכנה</h3>
    <div id="edit-steps">${recipe.steps.map(stepRowHtml).join('')}</div>
    <button type="button" id="edit-add-step" class="btn-secondary">➕ הוספת שלב</button>
    <div id="edit-alert" class="alert error hidden"></div>
    <div class="edit-actions">
      <button type="button" id="edit-save" class="btn-primary">שמירה</button>
      <button type="button" id="edit-cancel" class="btn-secondary">ביטול</button>
    </div>
  `;
  body.scrollTop = 0;

  const ingBox = document.getElementById('edit-ingredients');
  const stepBox = document.getElementById('edit-steps');

  // מחיקת שורה (האזנה אחת על המכל)
  body.addEventListener('click', (e) => {
    const del = e.target.closest('.ei-del, .es-del');
    if (del) del.parentElement.remove();
  });

  document.getElementById('edit-add-ing').addEventListener('click', () => {
    ingBox.insertAdjacentHTML('beforeend', ingredientRowHtml({ name: '', amount: '', unit: '', notes: '' }));
  });
  document.getElementById('edit-add-step').addEventListener('click', () => {
    stepBox.insertAdjacentHTML('beforeend', stepRowHtml(''));
  });
  document.getElementById('edit-cancel').addEventListener('click', () => openRecipeModal(recipeId));
  document.getElementById('edit-save').addEventListener('click', () => saveEditedRecipe(recipeId));
  document.getElementById('edit-save-top').addEventListener('click', () => saveEditedRecipe(recipeId));
}

function saveEditedRecipe(recipeId) {
  const recipe = recipes.find(r => r.id === recipeId);
  if (!recipe) return;

  const title = document.getElementById('edit-title').value.trim();
  if (!title) {
    const al = document.getElementById('edit-alert');
    al.textContent = 'חסר שם למתכון.';
    al.classList.remove('hidden');
    return;
  }

  const ingredients = Array.from(document.querySelectorAll('#edit-ingredients .edit-ing-row'))
    .map(row => {
      const rawAmount = row.querySelector('.ei-amount').value.trim().replace(',', '.');
      const num = parseFloat(rawAmount);
      return {
        name: row.querySelector('.ei-name').value.trim(),
        amount: isNaN(num) ? 0 : num,
        unit: row.querySelector('.ei-unit').value.trim(),
        notes: row.querySelector('.ei-notes').value.trim()
      };
    })
    .filter(i => i.name);

  const steps = Array.from(document.querySelectorAll('#edit-steps .es-text'))
    .map(t => t.value.trim())
    .filter(Boolean);

  recipe.title = title;
  recipe.sourceUrl = document.getElementById('edit-source').value.trim();
  recipe.categories = getCheckedCategories('edit-category');
  recipe.ingredients = ingredients;
  recipe.steps = steps;

  saveAllData();
  renderRecipesList(document.getElementById('search-input').value);
  renderShoppingList();
  openRecipeModal(recipeId);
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


