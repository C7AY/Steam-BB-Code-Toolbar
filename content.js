const STEAM_COMMENT_MAX_BYTES = 999; // Безопасный потолок (до 1000 байт на сервере)
const AUTOSAVE_INTERVAL_MS = 60 * 1000; // Автосохранение каждую минуту
const AUTOSAVE_TTL_MS = 24 * 60 * 60 * 1000; // Хранить автосохранения 24 часа
const DRAFT_STORAGE_PREFIX = 'steam_bb_draft_v1::';

const ICONS = {
  quote: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 3.5h11v7.5H6l-3.5 2.5V3.5z"/></svg>',
  spoiler: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4z"/><path d="M3 13L13 3"/></svg>',
  code: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 4.5L2 8l3.5 3.5"/><path d="M10.5 4.5L14 8l-3.5 3.5"/><path d="M9 3.5L7 12.5"/></svg>',
  url: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.8 9.2a3 3 0 0 0 4.2 0l2-2a3 3 0 0 0-4.2-4.2l-1 1"/><path d="M9.2 6.8a3 3 0 0 0-4.2 0l-2 2a3 3 0 0 0 4.2 4.2l1-1"/></svg>',
  list: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="3" cy="4.5" r="0.8" fill="currentColor"/><circle cx="3" cy="8" r="0.8" fill="currentColor"/><circle cx="3" cy="11.5" r="0.8" fill="currentColor"/><path d="M6 4.5h7.5M6 8h7.5M6 11.5h7.5"/></svg>',
  olist: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2.2 4.2L3 3.5v3M2.2 6.5h1.6M2.2 9.5h1.5l-1.5 2h1.6"/><path d="M6.5 4.8h7M6.5 8h7M6.5 11.2h7"/></svg>',
  table: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.2" y="3" width="11.6" height="10" rx="1"/><path d="M2.2 6.5h11.6M2.2 9.8h11.6M8 3v10"/></svg>',
  hr: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2.5 8h11"/></svg>',
  undo: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 4.5L2.5 7.5l3 3"/><path d="M2.8 7.5H10a3.5 3.5 0 1 1 0 7H8"/></svg>',
  save: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M3 2.5h8l2.5 2.5v8.5h-11v-11z"/><path d="M5 2.5v3.5h5V2.5"/><path d="M5 13.5V9h6v4.5"/></svg>',
  load: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M2 4.5h4.5l1.3 1.5H14v7.5H2v-9z"/></svg>',
  preview: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M1.8 8s2.3-4.2 6.2-4.2S14.2 8 14.2 8s-2.3 4.2-6.2 4.2S1.8 8 1.8 8z"/><circle cx="8" cy="8" r="1.8"/></svg>',
  edit: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M11.2 2.8l2 2L5.5 12.5H3.5v-2l7.7-7.7z"/></svg>',
  trash: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5h10"/><path d="M6 4.5V3h4v1.5"/><path d="M4.5 4.5l.6 8.2a1 1 0 0 0 1 .8h3.8a1 1 0 0 0 1-.8l.6-8.2"/></svg>'
};

// Подсчёт байтов UTF-8 для комментариев Steam (commentthread_entry)
function getSteamCommentMetrics(rawText) {
  const trimmed = rawText.trim();
  const usedBytes = new TextEncoder().encode(trimmed).length;
  const remainingBytes = STEAM_COMMENT_MAX_BYTES - usedBytes;

  return {
    usedBytes,
    remainingBytes,
    isValid: remainingBytes >= 0,
    leftEnglish: Math.max(0, remainingBytes),
    leftRussian: Math.max(0, Math.floor(remainingBytes / 2))
  };
}

// Определение типа ограничения для конкретного textarea
function getFieldLimitInfo(textarea) {
  const isCommentBox = Boolean(
    textarea.closest('.commentthread_entry') ||
    textarea.classList.contains('commentthread_textarea')
  );

  if (isCommentBox) {
    const metrics = getSteamCommentMetrics(textarea.value);
    let statusClass = '';
    if (!metrics.isValid) {
      statusClass = 'is-error';
    } else if (metrics.remainingBytes <= 80) {
      statusClass = 'is-warn';
    }

    const text = metrics.isValid
      ? `Осталось: ~${metrics.leftRussian} рус. / ${metrics.leftEnglish} англ. (${metrics.usedBytes} / ${STEAM_COMMENT_MAX_BYTES} байт)`
      : `Превышен лимит на ${Math.abs(metrics.remainingBytes)} байт (${metrics.usedBytes} / ${STEAM_COMMENT_MAX_BYTES} байт)`;

    return { text, statusClass };
  }

  const maxLengthAttr = textarea.getAttribute('maxlength');
  const maxChars = maxLengthAttr ? parseInt(maxLengthAttr, 10) : 0;

  if (Number.isFinite(maxChars) && maxChars > 0) {
    const usedChars = textarea.value.length;
    const remainingChars = maxChars - usedChars;
    let statusClass = '';
    if (remainingChars < 0) {
      statusClass = 'is-error';
    } else if (remainingChars <= Math.min(250, Math.floor(maxChars * 0.1))) {
      statusClass = 'is-warn';
    }

    const text = remainingChars >= 0
      ? `Осталось: ${remainingChars} симв. (${usedChars} / ${maxChars})`
      : `Превышен лимит на ${Math.abs(remainingChars)} симв. (${usedChars} / ${maxChars})`;

    return { text, statusClass };
  }

  return {
    text: `Символов: ${textarea.value.length}`,
    statusClass: ''
  };
}

// Экранирование HTML для безопасного предпросмотра
function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Нормализация URL из [url=...]
function normalizeSteamUrl(rawUrl) {
  const cleanUrl = rawUrl.trim();
  if (/^(javascript|data|vbscript):/i.test(cleanUrl)) {
    return null;
  }
  if (/^https?:\/\//i.test(cleanUrl)) {
    return cleanUrl;
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}(?:[/:?#].*)?$/i.test(cleanUrl)) {
    return `https://${cleanUrl}`;
  }
  return null;
}

// Преобразование BB-кодов Steam в HTML согласно справке форматирования
function parseBBCodeToHtml(rawText) {
  if (!rawText || !rawText.trim()) {
    return '<div class="steam-bb-preview-empty">Предпросмотр пуст — введите текст или добавьте BB-коды.</div>';
  }

  let html = escapeHtml(rawText);

  const noparseBlocks = [];
  html = html.replace(/\[noparse\]([\s\S]*?)\[\/noparse\]/gi, (_, content) => {
    const index = noparseBlocks.length;
    noparseBlocks.push(content.replace(/\n/g, '<br>'));
    return `@@STEAM_NOPARSE_${index}@@`;
  });

  const codeBlocks = [];
  html = html.replace(/\[code\]([\s\S]*?)\[\/code\]/gi, (_, content) => {
    const index = codeBlocks.length;
    codeBlocks.push(`<div class="steam-bb-code">${content.replace(/^\n+|\n+$/g, '')}</div>`);
    return `@@STEAM_CODE_${index}@@`;
  });

  html = html.replace(/\[h1\]([\s\S]*?)\[\/h1\]/gi, '<div class="steam-bb-h1">$1</div>');
  html = html.replace(/\[h2\]([\s\S]*?)\[\/h2\]/gi, '<div class="steam-bb-h2">$1</div>');
  html = html.replace(/\[h3\]([\s\S]*?)\[\/h3\]/gi, '<div class="steam-bb-h3">$1</div>');

  html = html.replace(/\[b\]([\s\S]*?)\[\/b\]/gi, '<b>$1</b>');
  html = html.replace(/\[i\]([\s\S]*?)\[\/i\]/gi, '<i>$1</i>');
  html = html.replace(/\[u\]([\s\S]*?)\[\/u\]/gi, '<u>$1</u>');
  html = html.replace(/\[strike\]([\s\S]*?)\[\/strike\]/gi, '<span class="steam-bb-strike">$1</span>');
  html = html.replace(/\[hr\]\s*\[\/hr\]|\[hr\]/gi, '<hr class="steam-bb-hr">');

  html = html.replace(
    /\[spoiler\]([\s\S]*?)\[\/spoiler\]/gi,
    '<span class="steam-bb-spoiler" title="Наведите или нажмите, чтобы показать спойлер"><span>$1</span></span>'
  );

  html = html.replace(/\[quote=([^\]]+)\]([\s\S]*?)\[\/quote\]/gi, (_, author, content) => {
    return `<blockquote class="steam-bb-quote"><div class="steam-bb-quote-author">Автор комментария: <b>${author}</b></div>${content.trim()}</blockquote>`;
  });
  html = html.replace(/\[quote\]([\s\S]*?)\[\/quote\]/gi, (_, content) => {
    return `<blockquote class="steam-bb-quote">${content.trim()}</blockquote>`;
  });

  html = html.replace(/\[url=([^\]]+)\]([\s\S]*?)\[\/url\]/gi, (_, rawUrl, label) => {
    const safeUrl = normalizeSteamUrl(rawUrl);
    if (!safeUrl) return `${label} (${rawUrl})`;
    return `<a class="steam-bb-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  html = html.replace(/\[url\]([\s\S]*?)\[\/url\]/gi, (_, rawUrl) => {
    const safeUrl = normalizeSteamUrl(rawUrl);
    if (!safeUrl) return rawUrl;
    return `<a class="steam-bb-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${rawUrl}</a>`;
  });

  const formatList = (tagName, cls, content) => {
    const items = content
      .split(/\[\*\]/i)
      .map(item => item.trim())
      .filter(Boolean)
      .map(item => `<li>${item}</li>`)
      .join('');
    return items ? `<${tagName} class="${cls}">${items}</${tagName}>` : '';
  };

  html = html.replace(/\[list\]([\s\S]*?)\[\/list\]/gi, (_, content) => formatList('ul', 'steam-bb-ul', content));
  html = html.replace(/\[olist\]([\s\S]*?)\[\/olist\]/gi, (_, content) => formatList('ol', 'steam-bb-ol', content));

  html = html.replace(/\[table(?:\s+([^\]]*))?\]([\s\S]*?)\[\/table\]/gi, (_, attrs = '', tableContent) => {
    const classes = ['steam-bb-table'];
    if (/noborder\s*=\s*1/i.test(attrs)) classes.push('noborder');
    if (/equalcells\s*=\s*1/i.test(attrs)) classes.push('equalcells');

    const cleaned = tableContent
      .replace(/\[tr\]\s*/gi, '<div class="steam-bb-table-tr">')
      .replace(/\s*\[\/tr\]/gi, '</div>')
      .replace(/\[th\]\s*/gi, '<div class="steam-bb-table-th">')
      .replace(/\s*\[\/th\]/gi, '</div>')
      .replace(/\[td\]\s*/gi, '<div class="steam-bb-table-td">')
      .replace(/\s*\[\/td\]/gi, '</div>')
      .replace(/\n/g, '');

    return `<div class="${classes.join(' ')}">${cleaned}</div>`;
  });

  html = html.replace(/\n/g, '<br>');
  html = html.replace(
    /(<br>)*(<\/?(?:div|ul|ol|li|blockquote|hr)(?:\s+[^>]*)?>)(<br>)*/gi,
    '$2'
  );

  codeBlocks.forEach((block, index) => {
    html = html.replace(`@@STEAM_CODE_${index}@@`, block);
  });
  noparseBlocks.forEach((block, index) => {
    html = html.replace(`@@STEAM_NOPARSE_${index}@@`, block);
  });

  return html;
}

// Безопасная установка значения для обычных форм и React-полей Steam
function setTextareaValue(textarea, value) {
  const descriptor = Object.getOwnPropertyDescriptor(
    window.HTMLTextAreaElement.prototype,
    'value'
  );
  if (descriptor && descriptor.set) {
    descriptor.set.call(textarea, value);
  } else {
    textarea.value = value;
  }
}

// Хранилище черновиков
function getDraftKey(textarea, index) {
  const fieldId =
    textarea.id ||
    textarea.closest('.commentthread_entry')?.id ||
    textarea.name ||
    `field_${index}`;
  return `${DRAFT_STORAGE_PREFIX}${location.pathname}::${fieldId}`;
}

function readDraftRecord(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    const now = Date.now();
    let changed = false;

    if (data.auto && now - data.auto.updatedAt > AUTOSAVE_TTL_MS) {
      delete data.auto;
      changed = true;
    }

    if (!data.auto && !data.manual) {
      localStorage.removeItem(key);
      return null;
    }

    if (changed) {
      localStorage.setItem(key, JSON.stringify(data));
    }
    return data;
  } catch {
    return null;
  }
}

function writeDraftSlot(key, slotType, text, label) {
  try {
    const existing = readDraftRecord(key) || {};
    existing[slotType] = {
      text,
      updatedAt: Date.now(),
      path: location.pathname,
      label
    };
    localStorage.setItem(key, JSON.stringify(existing));
    return existing[slotType];
  } catch {
    return null;
  }
}

function deleteDraftSlot(key, slotType) {
  try {
    const existing = readDraftRecord(key);
    if (!existing) return;
    if (slotType === 'all') {
      localStorage.removeItem(key);
      return;
    }
    delete existing[slotType];
    if (!existing.auto && !existing.manual) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(existing));
    }
  } catch {
    // Игнорируем
  }
}

function deleteAllDrafts() {
  try {
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(DRAFT_STORAGE_PREFIX)) {
        toRemove.push(key);
      }
    }
    toRemove.forEach(key => localStorage.removeItem(key));
  } catch {
    // Игнорируем
  }
}

function cleanupExpiredAutosaves() {
  try {
    const now = Date.now();
    const keysToCheck = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(DRAFT_STORAGE_PREFIX)) {
        keysToCheck.push(key);
      }
    }
    keysToCheck.forEach(key => {
      const rec = readDraftRecord(key);
      if (rec && rec.auto && now - rec.auto.updatedAt > AUTOSAVE_TTL_MS) {
        delete rec.auto;
        if (!rec.manual) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, JSON.stringify(rec));
        }
      }
    });
  } catch {
    // Игнорируем
  }
}

function getOtherDrafts(currentKey) {
  const results = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(DRAFT_STORAGE_PREFIX) || key === currentKey) continue;
      const rec = readDraftRecord(key);
      if (!rec) continue;
      if (rec.manual?.text) {
        results.push({ key, slotType: 'manual', data: rec.manual });
      }
      if (rec.auto?.text) {
        results.push({ key, slotType: 'auto', data: rec.auto });
      }
    }
    results.sort((a, b) => b.data.updatedAt - a.data.updatedAt);
  } catch {
    // Игнорируем
  }
  return results.slice(0, 6);
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatSnippet(text) {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > 42 ? `${flat.slice(0, 42)}…` : flat;
}

function createActionButtonContent(iconHtml, labelText) {
  return `<span class="bb-btn-svg">${iconHtml}</span><span>${labelText}</span>`;
}

// Создаём панель инструментов, предпросмотр и статус-бар
function createEditorControls(targetTextarea, draftKey) {
  const toolbar = document.createElement('div');
  toolbar.className = 'steam-bb-toolbar';

  const formatGroup = document.createElement('div');
  formatGroup.className = 'steam-bb-group steam-bb-group-format';

  const actionGroup = document.createElement('div');
  actionGroup.className = 'steam-bb-group steam-bb-group-actions';

  const actionLeft = document.createElement('div');
  actionLeft.className = 'steam-bb-actions-left';

  const actionRight = document.createElement('div');
  actionRight.className = 'steam-bb-actions-right';

  const previewBox = document.createElement('div');
  previewBox.className = 'steam-bb-preview steam-bb-hidden';

  previewBox.addEventListener('click', (e) => {
    const spoiler = e.target.closest('.steam-bb-spoiler');
    if (spoiler) {
      spoiler.classList.toggle('revealed');
    }
  });

  const statusBar = document.createElement('div');
  statusBar.className = 'steam-bb-statusbar';

  const counterEl = document.createElement('span');
  counterEl.className = 'steam-bb-counter';

  const draftStatusEl = document.createElement('span');
  draftStatusEl.className = 'steam-bb-draft-status';

  statusBar.appendChild(counterEl);
  statusBar.appendChild(draftStatusEl);

  const undoStack = [];
  let isPreviewMode = false;
  let lastAutoSavedText = targetTextarea.value;
  let loadMenu = null;

  const bbCodes = [
    { labelHtml: '<b>B</b>', title: 'Жирный', tag: 'b' },
    { labelHtml: '<i>I</i>', title: 'Курсив', tag: 'i' },
    { labelHtml: '<u>U</u>', title: 'Подчеркнутый', tag: 'u' },
    { labelHtml: '<span class="bb-sym-strike">S</span>', title: 'Зачеркнутый', tag: 'strike' },
    { dividerBefore: true, labelHtml: 'H1', title: 'Заголовок 1', tag: 'h1' },
    { labelHtml: 'H2', title: 'Заголовок 2', tag: 'h2' },
    { labelHtml: 'H3', title: 'Заголовок 3', tag: 'h3' },
    { dividerBefore: true, icon: ICONS.quote, title: 'Цитата', tag: 'quote', withAuthor: true },
    { icon: ICONS.spoiler, title: 'Спойлер', tag: 'spoiler' },
    { icon: ICONS.code, title: 'Код', tag: 'code' },
    { icon: ICONS.url, title: 'Ссылка', tag: 'url', needsUrl: true },
    { icon: ICONS.list, title: 'Список', tag: 'list', isList: true },
    { icon: ICONS.olist, title: 'Нумерованный список', tag: 'olist', isList: true },
    { icon: ICONS.table, title: 'Таблица', tag: 'table', isTable: true },
    { icon: ICONS.hr, title: 'Горизонтальная линия', tag: 'hr', isHr: true }
  ];

  let undoBtn = null;
  let saveBtn = null;
  let loadBtn = null;
  let previewBtn = null;
  const formatButtons = [];

  function updateCounter() {
    const info = getFieldLimitInfo(targetTextarea);
    counterEl.textContent = info.text;
    counterEl.className = `steam-bb-counter ${info.statusClass}`.trim();
  }

  function updateUndoButton() {
    if (!undoBtn) return;
    undoBtn.disabled = undoStack.length === 0 || isPreviewMode;
  }

  function applyTextWithUndo(newValue, selStart = newValue.length, selEnd = newValue.length) {
    undoStack.push({
      value: targetTextarea.value,
      selectionStart: targetTextarea.selectionStart ?? targetTextarea.value.length,
      selectionEnd: targetTextarea.selectionEnd ?? targetTextarea.value.length
    });
    if (undoStack.length > 50) {
      undoStack.shift();
    }

    setTextareaValue(targetTextarea, newValue);
    targetTextarea.focus();
    targetTextarea.setSelectionRange(selStart, selEnd);
    targetTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    targetTextarea.dispatchEvent(new Event('change', { bubbles: true }));
    updateUndoButton();
  }

  function showDraftNotice(message, restoreSlot = null) {
    draftStatusEl.innerHTML = '';
    if (!message) return;

    const textSpan = document.createElement('span');
    textSpan.textContent = message;
    draftStatusEl.appendChild(textSpan);

    if (restoreSlot) {
      const restoreLink = document.createElement('button');
      restoreLink.type = 'button';
      restoreLink.className = 'steam-bb-restore-link';
      restoreLink.textContent = 'Восстановить';
      restoreLink.addEventListener('mousedown', (e) => e.preventDefault());
      restoreLink.addEventListener('click', (e) => {
        e.preventDefault();
        applyTextWithUndo(restoreSlot.text);
        showDraftNotice(`Восстановлено (${formatTime(restoreSlot.updatedAt)})`);
      });
      draftStatusEl.appendChild(restoreLink);
    }
  }

  function closeLoadMenu() {
    if (loadMenu) {
      loadMenu.remove();
      loadMenu = null;
      loadBtn?.classList.remove('active');
    }
  }

  function positionLoadMenu(menu) {
    const rect = loadBtn.getBoundingClientRect();
    const menuWidth = Math.min(340, Math.max(275, window.innerWidth - 16));
    menu.style.width = `${menuWidth}px`;

    const menuHeight = Math.min(320, menu.scrollHeight || 220);
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;

    let top = rect.bottom + 4;
    if (spaceBelow < menuHeight && spaceAbove > spaceBelow) {
      top = Math.max(8, rect.top - menuHeight - 4);
    }

    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - menuWidth - 8);
    }

    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;
  }

  function renderLoadMenuContent(menu) {
    menu.innerHTML = '';

    const record = readDraftRecord(draftKey);
    const currentItems = [];

    if (record?.manual) {
      currentItems.push({
        key: draftKey,
        slotType: 'manual',
        title: `Ручное (${formatTime(record.manual.updatedAt)})`,
        data: record.manual
      });
    }
    if (record?.auto) {
      currentItems.push({
        key: draftKey,
        slotType: 'auto',
        title: `Авто (${formatTime(record.auto.updatedAt)})`,
        data: record.auto
      });
    }

    const others = getOtherDrafts(draftKey);

    if (currentItems.length === 0 && others.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'steam-bb-dropdown-empty';
      empty.textContent = 'Нет сохранённых черновиков';
      menu.appendChild(empty);
      positionLoadMenu(menu);
      return;
    }

    const appendOption = (heading, entry) => {
      const row = document.createElement('div');
      row.className = 'steam-bb-dropdown-row';

      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'steam-bb-dropdown-item';
      mainBtn.innerHTML = `<div class="steam-bb-dropdown-title">${escapeHtml(heading)}</div><div class="steam-bb-dropdown-snippet">${escapeHtml(formatSnippet(entry.data.text))}</div>`;
      mainBtn.addEventListener('mousedown', (ev) => ev.preventDefault());
      mainBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (isPreviewMode) setPreviewMode(false);
        applyTextWithUndo(entry.data.text);
        showDraftNotice(`Загружено (${formatTime(entry.data.updatedAt)})`);
        closeLoadMenu();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'steam-bb-dropdown-del';
      delBtn.title = 'Удалить этот черновик';
      delBtn.innerHTML = `<span class="bb-btn-svg">${ICONS.trash}</span>`;
      delBtn.addEventListener('mousedown', (ev) => ev.preventDefault());
      delBtn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();

        // Встроенное подтверждение удаления внутри строки без браузерного confirm()
        row.innerHTML = '';
        const confirmBox = document.createElement('div');
        confirmBox.className = 'steam-bb-confirm-box';

        const label = document.createElement('span');
        label.className = 'steam-bb-confirm-text';
        label.textContent = 'Удалить черновик?';

        const btns = document.createElement('div');
        btns.className = 'steam-bb-confirm-actions';

        const yesBtn = document.createElement('button');
        yesBtn.type = 'button';
        yesBtn.className = 'steam-bb-confirm-yes';
        yesBtn.textContent = 'Удалить';
        yesBtn.addEventListener('mousedown', (e2) => e2.preventDefault());
        yesBtn.addEventListener('click', (e2) => {
          e2.preventDefault();
          e2.stopPropagation();
          deleteDraftSlot(entry.key, entry.slotType);
          if (entry.key === draftKey && entry.slotType === 'auto') {
            lastAutoSavedText = targetTextarea.value;
            showDraftNotice('Черновик удалён');
          }
          renderLoadMenuContent(menu);
        });

        const noBtn = document.createElement('button');
        noBtn.type = 'button';
        noBtn.className = 'steam-bb-confirm-no';
        noBtn.textContent = 'Отмена';
        noBtn.addEventListener('mousedown', (e2) => e2.preventDefault());
        noBtn.addEventListener('click', (e2) => {
          e2.preventDefault();
          e2.stopPropagation();
          renderLoadMenuContent(menu);
        });

        btns.appendChild(yesBtn);
        btns.appendChild(noBtn);
        confirmBox.appendChild(label);
        confirmBox.appendChild(btns);
        row.appendChild(confirmBox);
        positionLoadMenu(menu);
      });

      row.appendChild(mainBtn);
      row.appendChild(delBtn);
      menu.appendChild(row);
    };

    currentItems.forEach(item => appendOption(item.title, item));

    if (others.length > 0) {
      const divider = document.createElement('div');
      divider.className = 'steam-bb-dropdown-divider';
      divider.textContent = 'С других страниц:';
      menu.appendChild(divider);
      others.forEach(entry => {
        const prefix = entry.slotType === 'manual' ? 'Ручное' : 'Авто';
        appendOption(`${prefix}: ${entry.data.path} (${formatTime(entry.data.updatedAt)})`, entry);
      });
    }

    // Нижняя кнопка «Очистить все» со встроенным подтверждением
    const footer = document.createElement('div');
    footer.className = 'steam-bb-dropdown-footer';

    const clearAllBtn = document.createElement('button');
    clearAllBtn.type = 'button';
    clearAllBtn.className = 'steam-bb-clear-all';
    clearAllBtn.textContent = 'Очистить все черновики';
    clearAllBtn.addEventListener('mousedown', (ev) => ev.preventDefault());
    clearAllBtn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();

      footer.innerHTML = '';
      const confirmBox = document.createElement('div');
      confirmBox.className = 'steam-bb-confirm-box';

      const label = document.createElement('span');
      label.className = 'steam-bb-confirm-text';
      label.textContent = 'Удалить все?';

      const btns = document.createElement('div');
      btns.className = 'steam-bb-confirm-actions';

      const yesBtn = document.createElement('button');
      yesBtn.type = 'button';
      yesBtn.className = 'steam-bb-confirm-yes';
      yesBtn.textContent = 'Да';
      yesBtn.addEventListener('mousedown', (e2) => e2.preventDefault());
      yesBtn.addEventListener('click', (e2) => {
        e2.preventDefault();
        e2.stopPropagation();
        deleteAllDrafts();
        lastAutoSavedText = targetTextarea.value;
        showDraftNotice('Все черновики удалены');
        renderLoadMenuContent(menu);
      });

      const noBtn = document.createElement('button');
      noBtn.type = 'button';
      noBtn.className = 'steam-bb-confirm-no';
      noBtn.textContent = 'Нет';
      noBtn.addEventListener('mousedown', (e2) => e2.preventDefault());
      noBtn.addEventListener('click', (e2) => {
        e2.preventDefault();
        e2.stopPropagation();
        renderLoadMenuContent(menu);
      });

      btns.appendChild(yesBtn);
      btns.appendChild(noBtn);
      confirmBox.appendChild(label);
      confirmBox.appendChild(btns);
      footer.appendChild(confirmBox);
      positionLoadMenu(menu);
    });

    footer.appendChild(clearAllBtn);
    menu.appendChild(footer);
    positionLoadMenu(menu);
  }

  function setPreviewMode(enabled) {
    isPreviewMode = enabled;
    closeLoadMenu();

    if (enabled) {
      const currentHeight = targetTextarea.offsetHeight;
      if (currentHeight > 0) {
        previewBox.style.minHeight = `${currentHeight}px`;
      }
      previewBox.innerHTML = parseBBCodeToHtml(targetTextarea.value);
      targetTextarea.classList.add('steam-bb-hidden');
      previewBox.classList.remove('steam-bb-hidden');
      previewBtn.classList.add('active');
      previewBtn.innerHTML = createActionButtonContent(ICONS.edit, 'Редактор');
      previewBtn.title = 'Вернуться к редактированию';
    } else {
      previewBox.classList.add('steam-bb-hidden');
      targetTextarea.classList.remove('steam-bb-hidden');
      previewBtn.classList.remove('active');
      previewBtn.innerHTML = createActionButtonContent(ICONS.preview, 'Превью');
      previewBtn.title = 'Предпросмотр результата';
      targetTextarea.focus();
    }

    formatButtons.forEach(btn => {
      btn.disabled = enabled;
    });
    updateUndoButton();
  }

  bbCodes.forEach(code => {
    if (code.dividerBefore) {
      const sep = document.createElement('span');
      sep.className = 'steam-bb-sep';
      formatGroup.appendChild(sep);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = code.icon ? 'bb-button bb-button-icon' : 'bb-button';
    btn.innerHTML = code.icon ? `<span class="bb-btn-svg">${code.icon}</span>` : code.labelHtml;
    btn.title = code.title;

    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (isPreviewMode) return;
      insertBBCode(code, targetTextarea, undoStack);
      updateUndoButton();
      updateCounter();
    });

    formatButtons.push(btn);
    formatGroup.appendChild(btn);
  });

  // Undo
  undoBtn = document.createElement('button');
  undoBtn.type = 'button';
  undoBtn.className = 'bb-button bb-button-action';
  undoBtn.innerHTML = createActionButtonContent(ICONS.undo, 'Undo');
  undoBtn.title = 'Отменить последнее добавление элемента';
  undoBtn.disabled = true;

  undoBtn.addEventListener('mousedown', (e) => e.preventDefault());
  undoBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (isPreviewMode || undoStack.length === 0) return;

    const prevState = undoStack.pop();
    setTextareaValue(targetTextarea, prevState.value);
    targetTextarea.focus();
    targetTextarea.setSelectionRange(prevState.selectionStart, prevState.selectionEnd);
    targetTextarea.dispatchEvent(new Event('input', { bubbles: true }));
    targetTextarea.dispatchEvent(new Event('change', { bubbles: true }));
    updateUndoButton();
    updateCounter();
  });
  actionLeft.appendChild(undoBtn);

  // Save
  saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'bb-button bb-button-action';
  saveBtn.innerHTML = createActionButtonContent(ICONS.save, 'Save');
  saveBtn.title = 'Сохранить черновик вручную';

  saveBtn.addEventListener('mousedown', (e) => e.preventDefault());
  saveBtn.addEventListener('click', (e) => {
    e.preventDefault();
    if (!targetTextarea.value.trim()) {
      showDraftNotice('Нечего сохранять (поле пустое)');
      return;
    }
    const saved = writeDraftSlot(draftKey, 'manual', targetTextarea.value, document.title);
    if (saved) {
      showDraftNotice(`Сохранено (${formatTime(saved.updatedAt)})`);
      if (loadMenu) renderLoadMenuContent(loadMenu);
    }
  });
  actionLeft.appendChild(saveBtn);

  // Load (меню в document.body с position: fixed, чтобы никогда не обрезалось)
  loadBtn = document.createElement('button');
  loadBtn.type = 'button';
  loadBtn.className = 'bb-button bb-button-action';
  loadBtn.innerHTML = createActionButtonContent(ICONS.load, 'Load');
  loadBtn.title = 'Загрузить или удалить сохранённый текст';

  loadBtn.addEventListener('mousedown', (e) => e.preventDefault());
  loadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (loadMenu) {
      closeLoadMenu();
      return;
    }

    const menu = document.createElement('div');
    menu.className = 'steam-bb-dropdown';
    menu.addEventListener('click', (ev) => ev.stopPropagation());
    document.body.appendChild(menu);

    loadMenu = menu;
    loadBtn.classList.add('active');
    renderLoadMenuContent(menu);
  });
  actionLeft.appendChild(loadBtn);

  document.addEventListener('click', (e) => {
    if (loadMenu && !loadMenu.contains(e.target) && !loadBtn.contains(e.target)) {
      closeLoadMenu();
    }
  });

  window.addEventListener('scroll', (e) => {
    if (loadMenu && (e.target === document || e.target === document.documentElement)) {
      closeLoadMenu();
    }
  }, true);

  window.addEventListener('resize', () => {
    if (loadMenu) closeLoadMenu();
  });

  // Превью
  previewBtn = document.createElement('button');
  previewBtn.type = 'button';
  previewBtn.className = 'bb-button bb-button-action bb-button-preview';
  previewBtn.innerHTML = createActionButtonContent(ICONS.preview, 'Превью');
  previewBtn.title = 'Предпросмотр результата';

  previewBtn.addEventListener('mousedown', (e) => e.preventDefault());
  previewBtn.addEventListener('click', (e) => {
    e.preventDefault();
    setPreviewMode(!isPreviewMode);
  });
  actionRight.appendChild(previewBtn);

  actionGroup.appendChild(actionLeft);
  actionGroup.appendChild(actionRight);

  toolbar.appendChild(formatGroup);
  toolbar.appendChild(actionGroup);

  const updateWrapState = () => {
    toolbar.classList.remove('is-wrapped');
    if (actionGroup.offsetTop > formatGroup.offsetTop + 4) {
      toolbar.classList.add('is-wrapped');
    }
  };

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(updateWrapState);
    ro.observe(toolbar);
  }
  requestAnimationFrame(updateWrapState);

  targetTextarea.addEventListener('input', updateCounter);
  updateCounter();

  const initialRecord = readDraftRecord(draftKey);
  if (initialRecord?.auto && initialRecord.auto.text.trim() && !targetTextarea.value.trim()) {
    showDraftNotice(`Есть автосохранение (${formatTime(initialRecord.auto.updatedAt)})`, initialRecord.auto);
  }

  function runAutosave() {
    const val = targetTextarea.value;
    if (!val.trim() || val === lastAutoSavedText) return;
    const saved = writeDraftSlot(draftKey, 'auto', val, document.title);
    if (saved) {
      lastAutoSavedText = val;
      showDraftNotice(`Автосохранение: ${formatTime(saved.updatedAt)}`);
    }
  }

  const autosaveTimer = setInterval(() => {
    if (!document.contains(targetTextarea)) {
      clearInterval(autosaveTimer);
      closeLoadMenu();
      return;
    }
    runAutosave();
  }, AUTOSAVE_INTERVAL_MS);

  window.addEventListener('pagehide', runAutosave);

  return { toolbar, previewBox, statusBar };
}

// Вставка BB-кода с сохранением состояния в стек Undo
function insertBBCode(code, targetTextarea, undoStack) {
  const textarea = targetTextarea || document.activeElement;

  if (!textarea || textarea.tagName !== 'TEXTAREA') {
    alert('Пожалуйста, выберите текстовое поле для форматирования');
    return;
  }

  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const selectedText = textarea.value.substring(start, end);
  const beforeText = textarea.value.substring(0, start);
  const afterText = textarea.value.substring(end);

  let replacement = '';

  if (code.isHr) {
    replacement = '[hr][/hr]';
  } else if (code.isList) {
    const items = selectedText.split('\n').filter(line => line.trim());
    if (items.length === 0) {
      replacement = `[${code.tag}]\n[*]Пункт 1\n[*]Пункт 2\n[*]Пункт 3\n[/${code.tag}]`;
    } else {
      const listItems = items.map(item => `[*]${item.trim()}`).join('\n');
      replacement = `[${code.tag}]\n${listItems}\n[/${code.tag}]`;
    }
  } else if (code.isTable) {
    if (selectedText) {
      replacement = `[table]\n[tr]\n[th]${selectedText}[/th]\n[th]Колонка 2[/th]\n[/tr]\n[tr]\n[td]Данные 1[/td]\n[td]Данные 2[/td]\n[/tr]\n[/table]`;
    } else {
      replacement = '[table]\n[tr]\n[th]Колонка 1[/th]\n[th]Колонка 2[/th]\n[/tr]\n[tr]\n[td]Данные 1[/td]\n[td]Данные 2[/td]\n[/tr]\n[/table]';
    }
  } else if (code.needsUrl) {
    const url = prompt('Введите URL:');
    if (url) {
      replacement = `[${code.tag}=${url}]${selectedText || 'текст ссылки'}[/${code.tag}]`;
    } else {
      return;
    }
  } else if (code.withAuthor) {
    const author = prompt('Введите имя автора цитаты (или оставьте пустым):');
    if (author) {
      replacement = `[${code.tag}=${author}]${selectedText || 'текст цитаты'}[/${code.tag}]`;
    } else {
      replacement = `[${code.tag}]${selectedText || 'текст цитаты'}[/${code.tag}]`;
    }
  } else {
    replacement = `[${code.tag}]${selectedText || 'текст'}[/${code.tag}]`;
  }

  if (Array.isArray(undoStack)) {
    undoStack.push({
      value: textarea.value,
      selectionStart: start,
      selectionEnd: end
    });
    if (undoStack.length > 50) {
      undoStack.shift();
    }
  }

  setTextareaValue(textarea, beforeText + replacement + afterText);

  const newPos = start + replacement.length;
  textarea.focus();
  textarea.setSelectionRange(newPos, newPos);

  textarea.dispatchEvent(new Event('input', { bubbles: true }));
  textarea.dispatchEvent(new Event('change', { bubbles: true }));
}

// Безопасное встраивание панели под разные шаблоны Steam
function attachToolbar(textarea, index) {
  if (textarea.dataset.bbToolbarAdded === 'true' || textarea.readOnly) {
    return;
  }

  const parent = textarea.parentElement;
  if (!parent) return;

  textarea.dataset.bbToolbarAdded = 'true';

  const draftKey = getDraftKey(textarea, index);
  const { toolbar, previewBox, statusBar } = createEditorControls(textarea, draftKey);

  const parentStyle = window.getComputedStyle(parent);
  const textareaStyle = window.getComputedStyle(textarea);

  const isEmbeddedBox =
    parent.classList.contains('commentthread_entry_quotebox') ||
    Boolean(textarea.closest('.commentthread_entry_quotebox')) ||
    (textareaStyle.borderTopStyle === 'none' &&
      (parentStyle.borderTopStyle !== 'none' || parentStyle.backgroundColor !== 'rgba(0, 0, 0, 0)'));

  const isFlexRow =
    (parentStyle.display === 'flex' || parentStyle.display === 'inline-flex') &&
    (parentStyle.flexDirection === 'row' || parentStyle.flexDirection === 'row-reverse');
  const isGrid = parentStyle.display === 'grid' || parentStyle.display === 'inline-grid';
  const isFloated = textareaStyle.float && textareaStyle.float !== 'none';

  const wrapper = document.createElement('div');
  const classes = ['steam-bb-wrapper'];
  if (isFlexRow || isGrid || isFloated) {
    classes.push('steam-bb-wrapper--flex');
  }
  if (isEmbeddedBox) {
    classes.push('steam-bb-wrapper--compact');
  }
  wrapper.className = classes.join(' ');

  if (!isEmbeddedBox) {
    if (textareaStyle.marginRight && textareaStyle.marginRight !== '0px') {
      wrapper.style.marginRight = textareaStyle.marginRight;
      textarea.style.marginRight = '0px';
    }
    if (textareaStyle.marginBottom && textareaStyle.marginBottom !== '0px') {
      wrapper.style.marginBottom = textareaStyle.marginBottom;
      textarea.style.marginBottom = '0px';
    }
    if (isFloated) {
      wrapper.style.float = textareaStyle.float;
    }
    if (isGrid) {
      wrapper.style.gridColumn = textareaStyle.gridColumn;
      wrapper.style.gridRow = textareaStyle.gridRow;
    }
  }

  parent.insertBefore(wrapper, textarea);
  wrapper.appendChild(toolbar);
  wrapper.appendChild(textarea);
  wrapper.appendChild(previewBox);
  wrapper.appendChild(statusBar);
}

// Инициализация
function init() {
  cleanupExpiredAutosaves();
  const textareas = document.querySelectorAll('textarea');
  textareas.forEach((textarea, index) => attachToolbar(textarea, index));
}

setTimeout(init, 500);
setTimeout(init, 1000);
setTimeout(init, 2000);

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Наблюдатель за изменениями DOM
if (document.body) {
  const observer = new MutationObserver((mutations) => {
    let shouldInit = false;
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches('textarea') || node.querySelector('textarea')) {
          shouldInit = true;
          break;
        }
      }
      if (shouldInit) break;
    }
    if (shouldInit) {
      setTimeout(init, 100);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}