# ✦ Smart Highlight — Chrome Extension

A Chrome Extension that lets you highlight and save text from any webpage, with AI-powered summarization using OpenAI.

---

## 📸 Screenshots

<!-- Add your screenshots below -->

![Highlight Tooltip](screenshots/tooltip.png)

![Popup with Saved Highlights](screenshots/popup.png)

![AI Summary Modal](screenshots/summary.png)

---

## ✨ Features

- **Select & Save** — Highlight any text on any webpage and save it with one click
- **Floating Tooltip** — A clean "Save Highlight" button appears right next to your selection
- **Popup Panel** — Click the extension icon to see all saved highlights in a scrollable list
- **Delete Highlights** — Remove individual highlights anytime
- **AI Summarization** — Summarize a single highlight or all highlights at once using OpenAI
- **Works Offline** — All highlights are stored locally using `chrome.storage.local`, no backend needed

---

## 🛠 Tech Stack

| Part | Technology |
|---|---|
| Extension | Chrome Manifest V3 |
| UI | HTML + CSS (Light Theme) |
| Storage | chrome.storage.local |
| AI | OpenAI API (gpt-4o-mini) |

---

## 🚀 How to Load Locally

1. Clone or download this repo
2. Create a `config.js` file in the root folder with your OpenAI key:
   ```js
   const OPENAI_API_KEY = 'your-openai-api-key-here';
   ```
3. Open Chrome and go to `chrome://extensions`
4. Enable **Developer Mode** (top right toggle)
5. Click **Load unpacked** and select this project folder
6. The **Smart Highlight** extension will appear in your toolbar

> ⚠️ After loading or reloading the extension, always **refresh the webpage** before using it.

---

## 📖 How to Use

1. Go to any webpage
2. Select any text with your mouse
3. Click the **"✦ Save Highlight"** tooltip that appears
4. Click the **Smart Highlight icon** in the Chrome toolbar to see all saved highlights
5. Use the **✨ Summarize** button on any card to get an AI summary
6. Use **Summarize All** to get a combined summary of all highlights

---

## 📁 Project Structure

```
├── manifest.json     # Chrome Extension config (MV3)
├── content.js        # Injected into pages — handles text selection & tooltip
├── content.css       # Styles for the floating tooltip
├── popup.html        # Extension popup UI
├── popup.css         # Popup styles (light theme)
├── popup.js          # Popup logic — highlights, delete, AI summarize
├── background.js     # Service worker (MV3)
├── config.js         # Your OpenAI API key (gitignored)
└── icon.png          # Extension icon
```

---

## ⚙️ Configuration

Add a `config.js` file (this file is gitignored and never committed):

```js
const OPENAI_API_KEY = 'your-openai-api-key-here';
```

You can get an API key from [https://platform.openai.com](https://platform.openai.com).

---

## 👨‍💻 Author

**Krutik Bundela**
