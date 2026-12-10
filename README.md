# Mylo — Your AI Companion

Mylo is an independent companion-app prototype. It is separate from the MILO project.

## Run in GitHub Codespaces

```bash
npm install
npm run dev
```

Open forwarded port **5173** in the Codespaces Ports panel.

## Included in this first prototype

- Responsive chat interface
- Browser speech input (supported browsers only)
- Text-to-speech playback
- Local browser memory and chat history
- Dark/light appearance
- No API key required for this preview

## Important current limitation

This first preview uses lightweight demo responses. It is **not yet connected to a real language model** and is not a complete Stonic AI replacement. Voice features depend on browser support. Notes and chat history are stored in this browser's local storage; they are not synced to a server.

## Next build steps

1. Connect an optional local Ollama model.
2. Add a secure backend for optional hosted AI providers.
3. Package desktop builds for macOS and Windows.
4. Add tests, privacy controls, and release documentation.

Never commit API keys, passwords, tokens, or private credentials to this public repository.
