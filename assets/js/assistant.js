/**
 * assets/js/assistant.js - 全站浮動「實驗室小助手」UI 與離線檢索引擎
 */
import { CONTEXT_META, KNOWLEDGE_BASE, detectPageContext } from './assistant-kb.js';

const STORAGE_KEY = 'lab_assistant_history_v1';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 離線關鍵字＋情境加權檢索 */
export function queryKnowledgeBase(query, currentContext) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;

  let bestEntry = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    const titleLower = entry.title.toLowerCase();

    if (titleLower.includes(q) || q.includes(titleLower)) {
      score += 10;
    }

    for (const kw of entry.keywords) {
      const k = kw.toLowerCase();
      if (q.includes(k)) {
        score += k.length >= 3 ? 5 : 3;
      } else if (k.includes(q) && q.length >= 2) {
        score += 3;
      }
    }

    // 情境加權：目前所在頁面的條目優先
    if (score > 0 && entry.context === currentContext) {
      score += 3;
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestScore >= 3 && bestEntry) {
    return {
      title: bestEntry.title,
      text: bestEntry.answer,
      actionLink: bestEntry.actionLink || null
    };
  }

  const meta = CONTEXT_META[currentContext] || CONTEXT_META.home;
  return {
    title: '找不到完全對應的說明',
    text: `目前這題我還沒有直接對應的說明。您可以點擊上方「${meta.label}」的快捷問題，或輸入關鍵字如：檢量線、R²、水樣、土壤、多批次、ND、TEQ、13C、QC、管制線、Excel。`,
    actionLink: null
  };
}

function injectStyles() {
  if (document.getElementById('lab-assistant-styles')) return;
  const style = document.createElement('style');
  style.id = 'lab-assistant-styles';
  style.textContent = `
    #labAssistantLauncher {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 9990;
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      padding: 0.7rem 1.15rem;
      border-radius: 9999px;
      border: none;
      background: linear-gradient(135deg, #1976d2 0%, #00897b 100%);
      color: #fff;
      font-size: 0.92rem;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(25, 118, 210, 0.35);
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #labAssistantLauncher:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(25, 118, 210, 0.45);
    }
    #labAssistantPanel {
      position: fixed;
      bottom: 80px;
      right: 24px;
      z-index: 9991;
      width: 370px;
      max-width: calc(100vw - 24px);
      height: 520px;
      max-height: 75vh;
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.2);
      display: none;
      flex-direction: column;
      overflow: hidden;
      font-family: var(--font-family, sans-serif);
    }
    #labAssistantPanel.open {
      display: flex;
    }
    .la-header {
      background: linear-gradient(135deg, #1976d2 0%, #00897b 100%);
      color: #fff;
      padding: 0.85rem 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.5rem;
    }
    .la-header-title {
      font-weight: 700;
      font-size: 0.98rem;
    }
    .la-header-sub {
      font-size: 0.75rem;
      opacity: 0.9;
    }
    .la-header-actions {
      display: flex;
      gap: 0.35rem;
    }
    .la-icon-btn {
      background: rgba(255,255,255,0.2);
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 0.25rem 0.55rem;
      font-size: 0.78rem;
      cursor: pointer;
    }
    .la-icon-btn:hover {
      background: rgba(255,255,255,0.32);
    }
    .la-chips {
      padding: 0.6rem 0.85rem;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .la-chip {
      border: 1px solid #cbd5e1;
      background: #fff;
      color: #334155;
      border-radius: 999px;
      padding: 0.25rem 0.65rem;
      font-size: 0.76rem;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .la-chip:hover {
      border-color: #1976d2;
      color: #1976d2;
      background: #eff6ff;
    }
    .la-messages {
      flex: 1;
      overflow-y: auto;
      padding: 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      background: #ffffff;
    }
    .la-msg {
      max-width: 88%;
      padding: 0.65rem 0.85rem;
      border-radius: 10px;
      font-size: 0.85rem;
      line-height: 1.5;
      white-space: pre-line;
      word-break: break-word;
    }
    .la-msg-user {
      align-self: flex-end;
      background: #1976d2;
      color: #fff;
      border-bottom-right-radius: 3px;
    }
    .la-msg-bot {
      align-self: flex-start;
      background: #f1f5f9;
      color: #1e293b;
      border-bottom-left-radius: 3px;
    }
    .la-msg-title {
      font-weight: 700;
      margin-bottom: 0.25rem;
      color: #0f172a;
    }
    .la-action-link {
      display: inline-block;
      margin-top: 0.5rem;
      padding: 0.3rem 0.65rem;
      border-radius: 6px;
      background: #e3f2fd;
      color: #1565c0;
      font-size: 0.78rem;
      font-weight: 600;
      text-decoration: none;
    }
    .la-action-link:hover {
      background: #bbdefb;
    }
    .la-input-bar {
      display: flex;
      gap: 0.5rem;
      padding: 0.7rem 0.85rem;
      border-top: 1px solid #e2e8f0;
      background: #f8fafc;
    }
    .la-input {
      flex: 1;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 0.45rem 0.75rem;
      font-size: 0.86rem;
      outline: none;
    }
    .la-input:focus {
      border-color: #1976d2;
    }
    .la-send-btn {
      border: none;
      background: #1976d2;
      color: #fff;
      border-radius: 8px;
      padding: 0.45rem 0.85rem;
      font-size: 0.85rem;
      font-weight: 600;
      cursor: pointer;
    }
    .la-send-btn:hover {
      background: #1565c0;
    }
  `;
  document.head.appendChild(style);
}

function loadHistory() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-30)));
  } catch {
    // ignore storage quota errors
  }
}

function initAssistantWidget() {
  if (document.getElementById('labAssistantLauncher')) return;
  injectStyles();

  const currentContext = detectPageContext();
  const meta = CONTEXT_META[currentContext] || CONTEXT_META.home;
  let history = loadHistory();

  if (history.length === 0) {
    history = [{
      role: 'bot',
      title: `您好！我是實驗室小助手`,
      text: `目前您位於「${meta.label}」。可以點擊上方快捷問題，或直接輸入想了解的工具操作、公式與品管規則。`,
      actionLink: null
    }];
    saveHistory(history);
  }

  const launcher = document.createElement('button');
  launcher.id = 'labAssistantLauncher';
  launcher.type = 'button';
  launcher.innerHTML = '<span>💬</span><span>實驗室小助手</span>';

  const panel = document.createElement('section');
  panel.id = 'labAssistantPanel';
  panel.setAttribute('aria-label', '實驗室小助手對話視窗');
  panel.innerHTML = `
    <div class="la-header">
      <div>
        <div class="la-header-title">🧪 實驗室小助手</div>
        <div class="la-header-sub">目前位置：${escapeHtml(meta.label)}</div>
      </div>
      <div class="la-header-actions">
        <button id="laClearBtn" class="la-icon-btn" type="button" title="清除對話">清除</button>
        <button id="laCloseBtn" class="la-icon-btn" type="button" title="關閉">✕</button>
      </div>
    </div>
    <div class="la-chips" id="laQuickChips">
      ${meta.quickQuestions.map(q => `<button class="la-chip" type="button">${escapeHtml(q)}</button>`).join('')}
    </div>
    <div class="la-messages" id="laMessages"></div>
    <form class="la-input-bar" id="laForm">
      <input id="laInput" class="la-input" type="text" placeholder="輸入問題（例如：ND 怎麼計算？）" autocomplete="off">
      <button class="la-send-btn" type="submit">送出</button>
    </form>
  `;

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  const messagesEl = document.getElementById('laMessages');
  const inputEl = document.getElementById('laInput');

  function renderMessages() {
    const curPath = window.location.pathname.toLowerCase();
    messagesEl.innerHTML = history.map(msg => {
      if (msg.role === 'user') {
        return `<div class="la-msg la-msg-user">${escapeHtml(msg.text)}</div>`;
      }
      const showLink = msg.actionLink && !curPath.includes(msg.actionLink.url.toLowerCase().replace('/index.html', ''));
      const linkHtml = showLink
        ? `<div><a class="la-action-link" href="${escapeHtml(msg.actionLink.url)}">${escapeHtml(msg.actionLink.label)}</a></div>`
        : '';
      const titleHtml = msg.title ? `<div class="la-msg-title">${escapeHtml(msg.title)}</div>` : '';
      return `<div class="la-msg la-msg-bot">${titleHtml}<div>${escapeHtml(msg.text)}</div>${linkHtml}</div>`;
    }).join('');
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function handleUserQuestion(question) {
    const q = String(question || '').trim();
    if (!q) return;

    history.push({ role: 'user', text: q });
    const reply = queryKnowledgeBase(q, currentContext);
    history.push({
      role: 'bot',
      title: reply.title,
      text: reply.text,
      actionLink: reply.actionLink
    });
    saveHistory(history);
    renderMessages();
  }

  launcher.addEventListener('click', () => {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) {
      renderMessages();
      inputEl.focus();
    }
  });

  document.getElementById('laCloseBtn').addEventListener('click', () => {
    panel.classList.remove('open');
  });

  document.getElementById('laClearBtn').addEventListener('click', () => {
    history = [{
      role: 'bot',
      title: '已清除對話紀錄',
      text: `目前您位於「${meta.label}」，歡迎隨時發問！`,
      actionLink: null
    }];
    saveHistory(history);
    renderMessages();
  });

  document.getElementById('laQuickChips').querySelectorAll('.la-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      handleUserQuestion(chip.textContent);
    });
  });

  document.getElementById('laForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = '';
    handleUserQuestion(val);
  });

  renderMessages();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initAssistantWidget);
} else {
  initAssistantWidget();
}
