// Smart Highlight — Service Worker (MV3)

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({ highlights: [] });
    console.log('[Smart Highlight] Extension installed. Storage initialised.');
  }
});
