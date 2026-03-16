# Setup on Windows (CMD / PowerShell)

Use these steps to install the app and set your **OpenAI (ChatGPT) API key** without pasting the key in chat or in code.

---

## 1. Open a terminal in the app folder

**Option A — From File Explorer**

1. Open File Explorer and go to the folder:  
   `C:\Users\pawan\Cursor projects\AISheets\real-time-assistance`
2. In the address bar, type `cmd` and press Enter.  
   A Command Prompt will open in that folder.

**Option B — From PowerShell**

1. Press `Win + R`, type `powershell`, press Enter.
2. Run (replace with your real path if different):

```powershell
cd "C:\Users\pawan\Cursor projects\AISheets\real-time-assistance"
```

---

## 2. Install dependencies (first time only)

In the same terminal:

```powershell
npm install
```

Wait until it finishes (no errors).

---

## 3. Create the `.env` file and add your API key

**Do not paste your API key here in chat.** Only put it in the `.env` file on your computer.

**Step 3a — Create the file**

In the same terminal, run:

```powershell
copy .env.example .env
```

If you get “Cannot find .env.example”, create the file manually:

```powershell
echo OPENAI_API_KEY= > .env
```

**Step 3b — Put your key in `.env`**

1. Get your API key from: https://platform.openai.com/api-keys  
   (Sign in with your ChatGPT/OpenAI account, create a key if needed.)
2. Open the `.env` file in Notepad:

```powershell
notepad .env
```

3. You should see a line like:

```text
OPENAI_API_KEY=
```

   After the `=` paste **only the value** from the OpenAI dashboard. No spaces, no quotes. Example shape (use your own value, do not copy):

```text
OPENAI_API_KEY=<value-from-openai-dashboard>
```

   Replace the placeholder with your actual value. Do not commit `.env` to git.

4. Save (Ctrl+S) and close Notepad.

Your key is now only in `.env`, which is in `.gitignore` and is not committed to git.

---

## 4. Run the app

**You should see the first screen with the “Allow screen share” button.** If the window opens **blank**, the app didn’t load. Use one of these:

**Option A — Build once, then run (recommended, no dev server):**

```powershell
npm run build
npm run electron
```

**Option B — Development (two terminals):**

1. **Terminal 1:** Start the dev server and leave it running:
   ```powershell
   npm run dev
   ```
   Wait until you see: `Local: http://localhost:5173`

2. **Terminal 2:** Open a new CMD in the same folder and run:
   ```powershell
   npm run electron
   ```

**Option C — Single command (dev):**

```powershell
npm run electron:dev
```

Wait 10–15 seconds for Vite to start before the app window opens. If the window is still blank, use Option A or B instead.

---

## 5. Optional: set API key via environment variable (no `.env` file)

You can set the value only for the current session instead of using a `.env` file. Get the value from https://platform.openai.com/api-keys and use it only in your terminal or `.env`—never in this file or in chat.

1. Open `.env.example` in this folder and note the **variable name** (the part before `=`).
2. In your terminal, set that variable for the current session (PowerShell: use `$env:` plus the variable name and your value; CMD: use `set` then the variable name, `=`, and your value with no spaces around `=`).
3. Run: `npm run electron`

The value exists only in memory for that terminal session and is not stored in any file.

---

## Quick reference

| Task              | Command                    |
|-------------------|----------------------------|
| Install deps     | `npm install`              |
| Create .env      | `copy .env.example .env`   |
| Edit .env        | `notepad .env`             |
| Run (dev)        | `npm run electron:dev`     |
| Build + run      | `npm start`                |
| Build only       | `npm run build`            |
| Run (no build)   | `npm run electron`        |

If you see **“Missing OPENAI_API_KEY”** in the app, the value was not read. Check that `.env` is in the `real-time-assistance` folder and contains a single line in the same form as `.env.example`: variable name, then `=`, then your value (no spaces). Use your own value from the OpenAI dashboard; never commit `.env`.
