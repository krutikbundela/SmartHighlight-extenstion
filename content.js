/* global chrome */
(function () {
  'use strict';

  // ── State ──────────────────────────────────────────────
  let tooltip       = null;
  let confirmation  = null;
  let savedText     = '';   // captured at selection time
  let isTooltipClick = false; // flag to block mouseup re-triggering

  // ── Remove Tooltip ──────────────────────────────────────
  function removeTooltip() {
    if (tooltip && tooltip.parentNode) {
      tooltip.parentNode.removeChild(tooltip);
    }
    tooltip = null;
  }

  // ── Remove Confirmation ─────────────────────────────────
  function removeConfirmation() {
    if (confirmation && confirmation.parentNode) {
      confirmation.parentNode.removeChild(confirmation);
    }
    confirmation = null;
  }

  // ── Show "Save Highlight" Tooltip ───────────────────────
  function showTooltip(anchorX, anchorY, text) {
    removeTooltip();
    savedText = text;

    tooltip = document.createElement('div');
    tooltip.id = 'smart-highlight-tooltip';
    tooltip.innerHTML =
      '<span class="sh-icon">✦</span>' +
      '<span class="sh-label">Save Highlight</span>';

    document.body.appendChild(tooltip);

    // Position above the selection
    const w = tooltip.offsetWidth  || 160;
    const h = tooltip.offsetHeight || 36;
    let left = anchorX - w / 2;
    let top  = anchorY + window.scrollY - h - 10;

    // Clamp within viewport
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
    if (top < window.scrollY + 8) {
      top = anchorY + window.scrollY + 16;
    }

    tooltip.style.left = left + 'px';
    tooltip.style.top  = top  + 'px';

    // Use mousedown so we don't need to wait for a full click cycle.
    // preventDefault keeps the text selection intact.
    tooltip.addEventListener('mousedown', function (e) {
      e.preventDefault();
      e.stopPropagation();
      isTooltipClick = true;
      doSave(text);
    });
  }

  // ── Show "Saved!" Confirmation ──────────────────────────
  function showConfirmation(x, y) {
    removeConfirmation();
    confirmation = document.createElement('div');
    confirmation.id = 'smart-highlight-saved';
    confirmation.textContent = '✅  Saved!';
    confirmation.style.left = (x - 55) + 'px';
    confirmation.style.top  = (y - 16)  + 'px';
    document.body.appendChild(confirmation);

    setTimeout(function () {
      if (confirmation && confirmation.parentNode) {
        confirmation.classList.add('sh-fade-out');
        setTimeout(removeConfirmation, 280);
      }
    }, 1600);
  }

  // ── Check if extension context is still valid ──────────
  function isContextValid() {
    try {
      // Accessing chrome.runtime.id throws if context is invalidated
      return !!(chrome && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  }

  // ── Show "refresh page" error in tooltip style ──────────
  function showRefreshError() {
    removeTooltip();
    var el = document.createElement('div');
    el.id = 'smart-highlight-saved';
    el.style.background = 'rgba(239,68,68,0.92)';
    el.style.border = '1px solid rgba(248,113,113,0.5)';
    el.textContent = '⚠️  Please refresh this page first';
    el.style.left = (window.innerWidth / 2 - 150) + 'px';
    el.style.top  = (window.scrollY + 60) + 'px';
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  }

  // ── Save to Storage ─────────────────────────────────────
  function doSave(text) {
    if (!text || !text.trim()) return;

    // Extension was reloaded but content script is stale
    if (!isContextValid()) {
      showRefreshError();
      return;
    }

    var item = {
      id:      Date.now().toString(),
      text:    text.trim(),
      url:     window.location.href,
      title:   document.title || window.location.hostname,
      savedAt: new Date().toISOString()
    };

    // Grab tooltip position for confirmation placement
    var tx = 0, ty = 0;
    if (tooltip) {
      var r = tooltip.getBoundingClientRect();
      tx = r.left + r.width / 2;
      ty = r.top + window.scrollY;
    }

    removeTooltip();

    try {
      chrome.storage.local.get(['highlights'], function (res) {
        if (chrome.runtime.lastError) {
          showRefreshError();
          return;
        }
        var list = Array.isArray(res.highlights) ? res.highlights : [];
        list.unshift(item);
        chrome.storage.local.set({ highlights: list }, function () {
          if (chrome.runtime.lastError) { return; }
          showConfirmation(tx, ty);
          try { window.getSelection().removeAllRanges(); } catch (_) {}
        });
      });
    } catch (_) {
      showRefreshError();
    }
  }

  // ── Listen for text selection ───────────────────────────
  document.addEventListener('mouseup', function (e) {
    // If this mouseup is the result of clicking our own tooltip, skip.
    if (isTooltipClick) {
      isTooltipClick = false;
      return;
    }

    // If click is inside an existing tooltip, skip.
    if (tooltip && tooltip.contains(e.target)) return;

    // Small delay so the browser finalises the selection object.
    setTimeout(function () {
      var sel  = window.getSelection();
      var text = sel ? sel.toString().trim() : '';

      if (text.length < 2) {
        removeTooltip();
        return;
      }

      try {
        var range = sel.getRangeAt(0);
        var rect  = range.getBoundingClientRect();
        var cx = rect.left + rect.width  / 2;
        var cy = rect.top;
        showTooltip(cx, cy, text);
      } catch (_) {
        removeTooltip();
      }
    }, 100);
  });

  // ── Dismiss tooltip on outside mousedown ────────────────
  document.addEventListener('mousedown', function (e) {
    if (tooltip && tooltip.contains(e.target)) return;
    removeTooltip();
  });

  // ── Dismiss on Escape ───────────────────────────────────
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') removeTooltip();
  });

  // ── Dismiss on scroll ───────────────────────────────────
  window.addEventListener('scroll', removeTooltip, { passive: true });

})();
