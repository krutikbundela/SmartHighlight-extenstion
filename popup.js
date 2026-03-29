/* global chrome */
'use strict';

// ─── Config ────────────────────────────────────────────────────────────────
// API key is loaded from config.js (see popup.html script order)
// config.js is gitignored — never committed to the repo
const OPENAI_MODEL   = 'gpt-4o-mini';

// ─── DOM refs ───────────────────────────────────────────────────────────────
const skeletonList    = document.getElementById('skeleton-list');
const emptyState      = document.getElementById('empty-state');
const highlightsList  = document.getElementById('highlights-list');
const countBadge      = document.getElementById('count-badge');
const btnClearAll     = document.getElementById('btn-clear-all');
const btnSummarizeAll = document.getElementById('btn-summarize-all');
const cardTemplate    = document.getElementById('card-template');

const summaryModal    = document.getElementById('summary-modal');
const modalInner      = document.getElementById('modal-inner');
const modalTitle      = document.getElementById('modal-title');
const modalLoading    = document.getElementById('modal-loading');
const modalBody       = document.getElementById('modal-body');
const modalError      = document.getElementById('modal-error');
const modalErrorMsg   = document.getElementById('modal-error-msg');
const summaryText     = document.getElementById('summary-text');
const btnCloseModal   = document.getElementById('btn-close-modal');

const toast           = document.getElementById('toast');

// ─── State ──────────────────────────────────────────────────────────────────
let highlights = [];
let toastTimer = null;

// ─── Init ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', loadHighlights);

// ─── Load & Render ───────────────────────────────────────────────────────────
function loadHighlights() {
  chrome.storage.local.get(['highlights'], (res) => {
    highlights = Array.isArray(res.highlights) ? res.highlights : [];
    renderList();
  });
}

function renderList() {
  // Hide skeleton
  skeletonList.style.display = 'none';

  // Update count badge
  const n = highlights.length;
  countBadge.textContent = n === 0 ? '0 saved' : `${n} saved`;

  // Toggle header controls
  const hasSome = n > 0;
  btnClearAll.classList.toggle('hidden', !hasSome);
  btnSummarizeAll.classList.toggle('hidden', !hasSome);

  if (n === 0) {
    highlightsList.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  highlightsList.classList.remove('hidden');

  // Clear existing cards
  highlightsList.innerHTML = '';

  highlights.forEach((h) => {
    const card = buildCard(h);
    highlightsList.appendChild(card);
  });
}

// ─── Build Card ──────────────────────────────────────────────────────────────
function buildCard(h) {
  const clone = cardTemplate.content.cloneNode(true);
  const li    = clone.querySelector('li');

  // Stagger animation delay
  const idx = highlights.indexOf(h);
  li.style.animationDelay = `${idx * 40}ms`;

  // Favicon
  const favicon = li.querySelector('.card-favicon');
  try {
    const origin = new URL(h.url).origin;
    favicon.src  = `${origin}/favicon.ico`;
  } catch (_) {
    favicon.src = '';
  }
  favicon.onerror = () => { favicon.style.display = 'none'; };

  // Text
  li.querySelector('.card-text').textContent = h.text;

  // Title / site
  const cleanTitle = h.title || (() => { try { return new URL(h.url).hostname; } catch(_){ return ''; } })();
  li.querySelector('.card-site').textContent = cleanTitle;

  // Date
  li.querySelector('.card-date').textContent = formatDate(h.savedAt);

  // ── Delete ──
  li.querySelector('.sh-btn-delete').addEventListener('click', () => {
    deleteHighlight(h.id, li);
  });

  // ── Summarize single ──
  li.querySelector('.sh-btn-summarize').addEventListener('click', () => {
    openModal(`Summarizing…`);
    summarizeText(h.text)
      .then(showSummary)
      .catch(showModalError);
  });

  return clone;
}

// ─── Delete ──────────────────────────────────────────────────────────────────
function deleteHighlight(id, li) {
  // Animate out
  li.style.transition = 'opacity 0.2s ease, transform 0.2s ease, height 0.25s ease';
  li.style.overflow   = 'hidden';
  li.style.opacity    = '0';
  li.style.transform  = 'translateX(30px)';

  setTimeout(() => {
    highlights = highlights.filter((h) => h.id !== id);
    chrome.storage.local.set({ highlights }, () => {
      renderList();
      showToast('Highlight deleted');
    });
  }, 220);
}

// ─── Clear All ───────────────────────────────────────────────────────────────
btnClearAll.addEventListener('click', () => {
  if (!confirm('Delete all highlights?')) return;
  highlights = [];
  chrome.storage.local.set({ highlights }, () => {
    renderList();
    showToast('All highlights cleared');
  });
});

// ─── Summarize All ───────────────────────────────────────────────────────────
btnSummarizeAll.addEventListener('click', () => {
  if (highlights.length === 0) return;
  openModal('Summarize All Highlights');
  const combined = highlights.map((h, i) => `${i + 1}. "${h.text}" — from: ${h.title}`).join('\n');
  summarizeText(combined, true)
    .then(showSummary)
    .catch(showModalError);
});

// ─── Modal Controls ──────────────────────────────────────────────────────────
btnCloseModal.addEventListener('click', closeModal);
summaryModal.addEventListener('click', (e) => {
  if (e.target === summaryModal) closeModal();
});

function openModal(title = 'AI Summary') {
  modalTitle.textContent = title;
  modalLoading.classList.remove('hidden');
  modalBody.classList.add('hidden');
  modalError.classList.add('hidden');
  summaryModal.classList.remove('hidden');
}

function closeModal() {
  summaryModal.classList.add('hidden');
}

function showSummary(text) {
  modalLoading.classList.add('hidden');
  modalError.classList.add('hidden');
  summaryText.textContent = text;
  modalBody.classList.remove('hidden');
}

function showModalError(err) {
  modalLoading.classList.add('hidden');
  modalBody.classList.add('hidden');
  modalErrorMsg.textContent = err?.message || 'Unknown error. Please try again.';
  modalError.classList.remove('hidden');
}

// ─── OpenAI Summarization ────────────────────────────────────────────────────
async function summarizeText(text, isMultiple = false) {
  const systemPrompt = isMultiple
    ? 'You are a helpful assistant. The user has saved multiple text highlights from various webpages. Provide a concise, insightful summary of the key themes, ideas, and takeaways across all highlights. Use clear sections if needed. Be thorough but succinct.'
    : 'You are a helpful assistant. Summarize the following highlighted text in 2–4 clear, concise sentences. Capture the core idea and any key details.';

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: text }
      ],
      max_tokens: 512,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() ?? 'No summary returned.';
}

// ─── Toast ───────────────────────────────────────────────────────────────────
function showToast(msg) {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2000);
}

// ─── Utils ───────────────────────────────────────────────────────────────────
function formatDate(iso) {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffH   = Math.floor(diffMs / 3600000);
    const diffD   = Math.floor(diffMs / 86400000);

    if (diffMin < 1)  return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffH   < 24) return `${diffH}h ago`;
    if (diffD   < 7)  return `${diffD}d ago`;

    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch (_) {
    return '';
  }
}
