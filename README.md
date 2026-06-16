# BigQuery Release Notes Tracker & Tweet Composer

A sleek, responsive, and modern web application that aggregates official **Google Cloud BigQuery Release Notes** and enables developers to quickly draft, format, and share updates on X (formerly Twitter) using customized presets.

---

## 🚀 Key Features

* **Real-time RSS Aggregation**: Fetches the latest updates directly from Google Cloud's BigQuery Release Notes RSS/Atom feed.
* **Server-Side In-Memory Cache**: Caches feed contents for 5 minutes (`300 seconds`) to ensure rapid page load times and minimize external API calls.
* **Smart Update Splitting**: Automatically parses dense release updates by header category (`Feature`, `Changed`, `Deprecated`, `Issue`) using the browser's `DOMParser`, dividing them into standalone interactive cards.
* **Bespoke UI & Custom Themes**: Features a premium dual-theme experience (Light/Dark mode) built with custom HSL color palettes and modern typography (Plus Jakarta Sans & Inter).
* **Tweet Composer Card**: Mimics the X post composition interface, complete with a character counter progress ring (280-character limit) and adaptive color-coded warnings (yellow/red).
* **Composition Presets**: Quickly format drafts using one-click styles:
  * ⚡ **Punchy**: High-energy and concise, ideal for quick announcements.
  * 📝 **Detailed**: Structured bulletin outline, perfect for data engineers.
  * 💼 **Professional**: Formal announcement format, suited for corporate channels.
* **One-Click Share**: Seamlessly pushes the finished draft to X/Twitter via the official Web Intent API.

---

## 🛠️ Project Architecture

```
├── app.py                   # Flask server, feed fetching, and API routes
├── templates/
│   └── index.html           # Core HTML layout and structure
└── static/
    ├── css/
    │   └── styles.css       # Custom stylesheets, design tokens, and CSS animations
    └── js/
        └── app.js           # Client controller: API consumer, DOM parser, and composer logic
```

---

## ⚙️ Installation & Setup

Follow these steps to run the application locally:

### 1. Clone the Repository
Navigate to your project folder:
```bash
cd C:\Work\aiagentcourse\agy-cli-projects
```

### 2. Set Up a Virtual Environment
Create and activate a Python virtual environment to manage dependencies locally:
* **On Windows (PowerShell):**
  ```powershell
  python -m venv venv
  .\venv\Scripts\Activate.ps1
  ```
* **On macOS/Linux:**
  ```bash
  python3 -m venv venv
  source venv/bin/activate
  ```

### 3. Install Dependencies
Install the required packages:
```bash
pip install flask requests feedparser
```
*(Alternatively, create a `requirements.txt` file containing `flask`, `requests`, and `feedparser` and run `pip install -r requirements.txt`)*

### 4. Run the Application
Start the Flask development server:
```bash
python app.py
```
The server will start on: **`http://127.0.0.1:5000`**

---

## 📝 Usage Guide

1. Open `http://127.0.0.1:5000` in your web browser.
2. Select any release note card on the left timeline.
3. The selected note's contents will load into the **Tweet Composer** on the right.
4. Click on **⚡ Punchy**, **📝 Detailed**, or **💼 Professional** to apply a preset format.
5. Customize the text directly in the tweet text area. The progress ring and character count will update dynamically.
6. Click the **Tweet** button to open X/Twitter with your post pre-filled and ready to share!
7. Use the **Theme Toggle** button in the bottom-left of the sidebar to switch between dark and light modes.
8. Click **Refresh** at the top right to check for the latest releases.
