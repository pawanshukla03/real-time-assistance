import 'dotenv/config';
import { app, BrowserWindow, ipcMain, session, desktopCapturer, screen } from 'electron';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import OpenAI from 'openai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow = null;
let overlayWindow = null;
let selectedSourceId = null;
let mainWindowPreviousBounds = null;

const COMPACT_WIDTH = 420;
const COMPACT_HEIGHT = 520;
const COMPACT_MARGIN = 16;

// API key only from env; never logged or sent anywhere except OpenAI over HTTPS
function getApiKey() {
  const key = process.env.OPENAI_API_KEY || '';
  return typeof key === 'string' ? key.trim() : '';
}

function getPreloadPath() {
  const p = path.resolve(__dirname, 'preload.cjs');
  return p;
}

const secureWebPreferences = {
  preload: getPreloadPath(),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: false,
  webSecurity: true,
  allowRunningInsecureContent: false,
};

function createMainWindow() {
  // Use built files when NODE_ENV=production OR when running packaged app
  const isDev = process.env.NODE_ENV !== 'production' && !app.isPackaged;
  mainWindow = new BrowserWindow({
    width: 960,
    height: 720,
    minWidth: 640,
    minHeight: 520,
    title: 'Real Time Assistance',
    backgroundColor: '#0f172a',
    titleBarStyle: 'default',
    webPreferences: { ...secureWebPreferences },
    show: false,
    icon: path.join(__dirname, '..', 'public', 'icon.png'),
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });

  if (isDev) {
    let loadRetries = 0;
    const tryLoad = () => {
      mainWindow.loadURL('http://localhost:5173').catch(() => {});
    };
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
      if (loadRetries < 2) {
        loadRetries += 1;
        setTimeout(tryLoad, 2000);
      } else {
        mainWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`
          <!DOCTYPE html><html><head><meta charset="utf-8"><title>Real Time Assistance</title></head>
          <body style="margin:0;min-height:100vh;background:#0f172a;color:#f1f5f9;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;">
            <div style="max-width:420px;text-align:center;">
              <h1 style="font-size:1.25rem;">Could not connect to the app</h1>
              <p style="color:#94a3b8;margin:16px 0;">The Vite server may not be running. Try this:</p>
              <ol style="text-align:left;color:#e2e8f0;">
                <li>Close this window.</li>
                <li>In the terminal, run: <code style="background:#334155;padding:2px 6px;border-radius:4px;">npm run dev</code></li>
                <li>Wait until you see "Local: http://localhost:5173".</li>
                <li>Then run: <code style="background:#334155;padding:2px 6px;border-radius:4px;">npm run electron</code></li>
              </ol>
              <p style="color:#94a3b8;margin-top:20px;">Or build and run without dev server: <code style="background:#334155;padding:2px 6px;border-radius:4px;">npm run build</code> then <code style="background:#334155;padding:2px 6px;border-radius:4px;">npm run electron</code></p>
            </div>
          </body></html>
        `));
      }
    });
    tryLoad();
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

function createOverlayWindow() {
  if (overlayWindow) return overlayWindow;
  const isDev = process.env.NODE_ENV !== 'production' || !app.isPackaged;
  overlayWindow = new BrowserWindow({
    width: 380,
    height: 280,
    alwaysOnTop: true,
    frame: false,
    transparent: true,
    resizable: true,
    skipTaskbar: true,
    hasShadow: true,
    webPreferences: { ...secureWebPreferences },
  });
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  if (isDev) {
    overlayWindow.loadURL('http://localhost:5173/#overlay');
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    overlayWindow.loadURL(pathToFileURL(indexPath).href + '#overlay');
  }
  overlayWindow.on('closed', () => { overlayWindow = null; });
  return overlayWindow;
}

// Generate steps from user goal
ipcMain.handle('generate-steps', async (_, goal) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: 'Missing OPENAI_API_KEY. Add it in Settings or environment.' };
  }
  const openai = new OpenAI({ apiKey });
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 600,
      messages: [
        {
          role: 'system',
          content: `You are a helpful assistant for a NON-TECHNICAL user on Windows. Break the task into clear steps.

CRITICAL - Output format:
- Reply with ONLY a JSON array of objects. Nothing else. No markdown, no \`\`\`json, no explanation.
- Each object has two keys: "instruction" (string) and "command" (string).
- "instruction" = short human-readable step (what to do). One sentence. No step numbers.
- "command" = ONLY the exact text to paste into CMD/PowerShell when the step involves running a command. If the step has no command to paste (e.g. "Click Start"), use "".
- 5 to 15 steps total.

Content rules:
- For steps that run a command: instruction describes the step; command is the exact line the user will paste into CMD (e.g. "cd %USERPROFILE%\\Downloads"). No "Run:" or extra words in command.
- For GUI-only steps: instruction says what to click/do; command is "".
- Every step must be ready to use as-is. No placeholders.

Example: [{"instruction":"Open CMD: press Win+R, type cmd, press Enter","command":""},{"instruction":"Go to your Downloads folder","command":"cd %USERPROFILE%\\Downloads"}]`,
        },
        { role: 'user', content: `Give 5-15 steps for a non-technical Windows user. Goal: ${goal}. Reply with only a JSON array of objects, each with "instruction" and "command" (command = exact CMD line to paste, or "").` },
      ],
      temperature: 0.3,
    });
    let text = completion.choices[0]?.message?.content?.trim() || '[]';
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    let steps = [];
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        steps = [];
      } else {
        steps = parsed.map((s) => {
          if (s && typeof s === 'object' && ('instruction' in s || 'command' in s)) {
            const inst = typeof s.instruction === 'string' ? s.instruction.trim() : '';
            const cmd = typeof s.command === 'string' ? s.command.trim() : '';
            return inst ? { instruction: inst.split(/\n/)[0].trim(), command: cmd } : null;
          }
          if (typeof s === 'string') {
            const t = s.replace(/^\d+[.)]\s*/, '').trim().split(/\n/)[0].trim();
            return t ? { instruction: t, command: '' } : null;
          }
          return null;
        }).filter(Boolean);
      }
    } catch {
      steps = text.split(/\n+/).filter(Boolean).map((s) => {
        const t = s.replace(/^\d+[.)]\s*/, '').trim();
        return t ? { instruction: t, command: '' } : null;
      }).filter(Boolean);
    }
    return { steps };
  } catch (err) {
    return { error: err.message || 'Failed to generate steps' };
  }
});

// Analyze screen: uses gpt-4o-mini (vision). Optional userInstruction is sent so user can ask or give context.
ipcMain.handle('analyze-screen', async (_, { imageBase64, goal, steps, currentStepIndex, feedbackHistory, userInstruction }) => {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { error: 'Missing OPENAI_API_KEY' };
  }
  const openai = new OpenAI({ apiKey });
  const stepText = (s) => (typeof s === 'string' ? s : (s?.instruction ?? String(s)));
  const currentStep = stepText(steps[currentStepIndex]);
  const stepContext = steps.map((s, i) => `${i + 1}. ${stepText(s)}`).join('\n');
  const historyText = (Array.isArray(feedbackHistory) && feedbackHistory.length > 0)
    ? `Previous feedback you gave (use for context):\n${feedbackHistory.map((h, i) => `[Step ${(h.stepIndex ?? i) + 1}] ${h.feedback || ''}`).join('\n')}`
    : '';
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      max_tokens: 400,
      messages: [
        {
          role: 'system',
          content: `You are a real-time assistant for a NON-TECHNICAL user.

Their overall goal: "${goal}"

All steps to complete the goal (in order):
${stepContext}

We think the user is on step ${currentStepIndex + 1} right now: "${currentStep}".
${historyText ? `\n${historyText}\n` : ''}

CRITICAL RULES:
1. The screenshot is the ONLY source of truth. Look at the WHOLE image: URL bar / address bar, page content, buttons, command output, window title.
2. BEFORE answering, ask yourself: "Does the screenshot already show the current step as DONE?" Evidence: URL in address bar and expected page content = step done; correct window open = step done; command success = step done. If done, give the NEXT step only—never repeat the current step.
3. NEVER tell the user to do something the screenshot already shows is done.

Reply with ONLY this single line (what the user should do next), then the optional tokens:

Do this next: <exactly one short line: the next action, e.g. "Click the blue Download Chrome button." or "Type cd %USERPROFILE%\\\\Downloads and press Enter.">

Then if there is one thing to copy-paste, add: COPYABLE: <exact text only>
Then if the current step is clearly finished in the screenshot, add: [STEP_DONE]
Then if you know the step number (1-based), add: SUGGESTED_STEP: N (1 to ${steps.length})

No "What's happening", no "Why"—only "Do this next:" plus the tokens above. Keep the "Do this next" line under 15 words.`,
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: (userInstruction && typeof userInstruction === 'string' && userInstruction.trim())
                ? `The user says: "${userInstruction.trim()}"\n\nLook at this screenshot only—what is the current state of the screen now? Then give specific, actionable feedback based on what you see.`
                : 'Look at this screenshot. First check: is the current step ALREADY done? (e.g. if the step was "go to a URL", look at the address bar—if it shows that URL and the right page, the step is done. If the step was "open X", and X is visible, it is done.) If the step is done, say "Step X is complete" and give ONLY the NEXT step. If you tell them to do something they have already done (e.g. go to a URL they are already on), that is wrong—infer from the image only.',
            },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ],
        },
      ],
      temperature: 0.25,
    });
    let feedback = completion.choices[0]?.message?.content?.trim() || 'Looking at your screen...';
    const stepComplete = feedback.includes('[STEP_DONE]');
    feedback = feedback.replace(/\s*\[STEP_DONE\]\s*$/i, '').trim() || feedback;
    let suggestedStepIndex = null;
    const suggestedMatch = feedback.match(/\s*SUGGESTED_STEP:\s*(\d+)\s*$/i);
    if (suggestedMatch) {
      const oneBased = parseInt(suggestedMatch[1], 10);
      if (oneBased >= 1 && oneBased <= steps.length) {
        suggestedStepIndex = oneBased - 1;
      }
      feedback = feedback.replace(/\s*SUGGESTED_STEP:\s*\d+\s*$/i, '').trim() || feedback;
    }
    let copyableAction = null;
    const copyableMatch = feedback.match(/\s*COPYABLE:\s*([\s\S]+)/i);
    if (copyableMatch) {
      copyableAction = copyableMatch[1]
        .replace(/\s*\[STEP_DONE\]\s*/gi, '')
        .replace(/\s*SUGGESTED_STEP:\s*\d+\s*/gi, '')
        .trim();
      if (copyableAction) {
        feedback = feedback.replace(/\s*COPYABLE:\s*[\s\S]+/, '').trim() || feedback;
      } else {
        copyableAction = null;
      }
    }
    return { feedback, stepComplete, suggestedStepIndex, copyableAction };
  } catch (err) {
    return { error: err.message || 'Could not analyze screen' };
  } finally {
    // Do not retain screenshot data in memory longer than needed
    imageBase64 = null;
  }
});

// Make main window semi-transparent and always-on-top so user can see their work while following steps
ipcMain.handle('set-window-following-mode', (_, enabled) => {
  if (!mainWindow) return;
  mainWindow.setAlwaysOnTop(enabled);
  mainWindow.setOpacity(enabled ? 0.92 : 1);
});

// Set main window opacity (0–1). Used by the transparency slider.
ipcMain.handle('set-window-opacity', (_, value) => {
  if (!mainWindow) return;
  const n = Number(value);
  if (Number.isFinite(n)) mainWindow.setOpacity(Math.max(0.5, Math.min(1, n)));
});

// Move main window to bottom-right (compact) or restore previous size/position.
ipcMain.handle('set-window-compact-mode', (_, enabled) => {
  if (!mainWindow) return;
  if (enabled) {
    mainWindowPreviousBounds = mainWindow.getBounds();
    const display = screen.getDisplayMatching(mainWindowPreviousBounds);
    const workArea = display.workArea;
    const x = Math.floor(workArea.x + workArea.width - COMPACT_WIDTH - COMPACT_MARGIN);
    const y = Math.floor(workArea.y + workArea.height - COMPACT_HEIGHT - COMPACT_MARGIN);
    mainWindow.setMinimumSize(320, 400);
    mainWindow.setSize(COMPACT_WIDTH, COMPACT_HEIGHT);
    mainWindow.setPosition(x, y);
  } else {
    mainWindow.setMinimumSize(640, 520);
    if (mainWindowPreviousBounds) {
      mainWindow.setBounds(mainWindowPreviousBounds);
      mainWindowPreviousBounds = null;
    }
  }
});

ipcMain.handle('show-overlay', () => {
  const win = createOverlayWindow();
  win.show();
  win.focus();
});

ipcMain.handle('hide-overlay', () => {
  if (overlayWindow) overlayWindow.hide();
});

ipcMain.handle('overlay-send', (_, payload) => {
  if (overlayWindow && overlayWindow.webContents) {
    overlayWindow.webContents.send('overlay-update', payload);
  }
});

// List available screens and windows so the user can choose which to share
ipcMain.handle('get-display-sources', async () => {
  try {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 160, height: 90 },
    });
    return sources.map((s) => ({
      id: s.id,
      name: s.name,
      thumbnail: s.thumbnail ? s.thumbnail.toDataURL() : null,
    }));
  } catch (err) {
    return [];
  }
});

ipcMain.handle('set-selected-source-id', (_, id) => {
  selectedSourceId = id;
});

// In Electron, getDisplayMedia() needs this handler. We return the source the user picked.
function setDisplayMediaHandler() {
  session.defaultSession.setDisplayMediaRequestHandler(
    async (request, callback) => {
      try {
        const sources = await desktopCapturer.getSources({
          types: ['screen', 'window'],
          thumbnailSize: { width: 150, height: 150 },
        });
        const chosen = selectedSourceId
          ? sources.find((s) => s.id === selectedSourceId)
          : sources.find((s) => s.id.startsWith('screen:')) || sources[0];
        if (chosen) {
          callback({ video: chosen });
        } else {
          callback({});
        }
      } catch (err) {
        callback({});
      }
    },
    { useSystemPicker: false }
  );
}

app.whenReady().then(() => {
  setDisplayMediaHandler();
  createMainWindow();
});
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (!mainWindow) createMainWindow(); });
