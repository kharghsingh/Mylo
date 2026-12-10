import 'dotenv/config';
import express from 'express';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = 3001;

app.post('/api/chat', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Gemini API key is missing on the server.' });
    }

    const { message, history = [], memory = [] } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Please enter a message.' });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const context = [
      'You are Mylo, a warm, thoughtful and helpful personal AI companion.',
      'Speak naturally and clearly. Match the language used by the user, including Hindi or Hinglish.',
      'Be friendly, useful and honest. Never pretend to have performed actions you did not perform.',
      `User memory notes: ${memory.slice(0, 30).map(item => item.text).join('\n') || 'No saved notes.'}`,
      'Recent conversation:',
      ...history.slice(-12).map(item => `${item.role === 'assistant' ? 'Mylo' : 'User'}: ${item.text}`),
      `User: ${message}`,
      'Mylo:'
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: context
    });

    res.json({ reply: response.text || 'I could not generate a response. Please try again.' });
  } catch (error) {
    console.error('Gemini API error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Mylo AI backend running on port ${PORT}`);
});
