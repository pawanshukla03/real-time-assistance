# Security — Real Time Assistance

This app captures your screen (with your permission) and sends it to OpenAI’s API to generate feedback. Here is how we keep that secure and what you should know.

## What we do

- **API key**: Read only from the `.env` file or environment variable on your machine. Never stored in code, never logged, never sent anywhere except in HTTPS requests to OpenAI.
- **Transmission**: All requests to OpenAI use **HTTPS only**. The OpenAI SDK uses official API endpoints over TLS.
- **Screenshots**: Used only in memory. A frame is captured → sent in the request body to OpenAI → response is used for feedback. We **do not**:
  - Write screenshots to disk
  - Log or save them
  - Send them to any server other than OpenAI’s API
- **Electron hardening**:
  - **Context isolation** and **no Node in renderer** so the UI cannot access the OS or your API key.
  - **Sandbox** and **webSecurity** enabled for renderer processes.
  - Only the preload script exposes a small set of actions (e.g. “generate steps”, “analyze screen”); the renderer cannot run arbitrary Node or touch the file system.

## What you should do

1. **Keep your API key private**  
   Do not paste it in chat, in code, or in any file that gets committed. Use only the `.env` file (which is in `.gitignore`) or environment variables.

2. **Use a normal OpenAI API key**  
   Get it from [OpenAI API keys](https://platform.openai.com/api-keys). The app uses the same key for “steps” and “vision” requests. You can restrict the key to the APIs you use (e.g. Chat, Vision) in the OpenAI dashboard.

3. **Run only the official app**  
   Build from this repo or use an installer you built yourself. Don’t run unpacked builds from untrusted sources.

## Data flow (short)

1. You allow screen share → browser/OS gives the app a stream.
2. App draws a frame to an in-memory canvas and sends that frame in one HTTPS request to OpenAI.
3. OpenAI returns text feedback; we show it in the app. We do not store the image or the response on disk.
4. OpenAI’s use of data is covered by their [Privacy Policy](https://openai.com/policies/privacy-policy) and [API data usage](https://openai.com/policies/api-data-usage-policies). Check their site for the latest.

## If you see “Missing OPENAI_API_KEY”

The app could not read your key. On Windows, use the steps in **SETUP_WINDOWS_CMD.md** to create a `.env` file next to the app and add `OPENAI_API_KEY=sk-your-key`. Do not paste your key into chat or into any file that is committed to git.
