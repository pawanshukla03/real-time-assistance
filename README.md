# Real Time Assistance

A desktop app that watches your screen (with your permission) and gives you **live, step-by-step feedback** while you do a task—like installing software or changing settings.

## How it works

1. **Allow screen share** — You click once and choose what to share (your whole screen or one window). Nothing is recorded or stored.
2. **Say what you want to do** — e.g. “Install Python” or “Turn on dark mode in Windows”.
3. **Get steps** — The app suggests a short list of steps.
4. **Start** — It starts watching your screen and gives you real-time feedback: “You’re on the right track”, “Click the Download button”, etc.

You can open a **floating panel** so the feedback stays on top of your other windows.

## Setup

**Windows users:** For step-by-step CMD/PowerShell commands (including creating `.env` and adding your API key safely), see **[SETUP_WINDOWS_CMD.md](SETUP_WINDOWS_CMD.md)**.

### 1. Install dependencies

From this project folder:

```bash
npm install
```

### 2. API key (OpenAI / ChatGPT)

The app uses OpenAI for turning your goal into steps and for understanding your screen. Use your **OpenAI API key** (same account as ChatGPT); get it from [OpenAI API keys](https://platform.openai.com/api-keys).

**Important:** Put the key only in a `.env` file on your machine—never in code or in chat. Create `.env` from the example:

```bash
copy .env.example .env
```

Then open `.env` and set (paste your key from the OpenAI dashboard after the `=`). Do not commit `.env`.

### 3. Run the app

**Single-click start (recommended):**  
Double-click **`Start-RealTimeAssistance.vbs`** in the `real-time-assistance` folder. The app window will open (no terminal). The first run may take a few seconds while it builds.

Alternatively, double-click **`Start-RealTimeAssistance.cmd`** to run with a visible console (useful for debugging).

**Development (with hot reload):**

```bash
npm run electron:dev
```

This starts the Vite dev server and opens the Electron window. Use the main window to go through: Allow screen → Enter goal → Get steps → Start.

**Production:**

```bash
npm run build
npm run electron
```

Or in one step:

```bash
npm start
```

## Building an installer (Windows)

```bash
npm run dist
```

The installer will be in the `release` folder.

## Tech stack

- **Electron** — Desktop window and screen capture
- **React + Vite** — UI
- **OpenAI API** — Steps (gpt-4o-mini) and screen feedback (gpt-4o with vision)

## Security and privacy

- **Transmission:** Screenshots are sent only to OpenAI’s API over **HTTPS**. They are not stored on disk or sent anywhere else. See **[SECURITY.md](SECURITY.md)** for details.
- **API key:** Read only from `.env` or environment variable; never logged or embedded in code.
- You can stop sharing at any time (“Stop and start over” in the app).

## App name

**Real Time Assistance** — the app name used in the UI and window title.
