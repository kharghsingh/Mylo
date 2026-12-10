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


app.post('/api/memory/extract', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Gemini API key is missing.' });
    }

    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'A valid message is required.' });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: `Identify stable, useful personal facts the user explicitly shared that may help in future conversations. Do not infer facts. Ignore questions, temporary details, and sensitive personal information. Return only valid JSON in this format: {"memories":["fact 1"]}. If there are no useful facts, return {"memories":[]}. User message: ${message}`
    });

    const result = JSON.parse(response.text.replace(/```json|```/g, '').trim());

    res.json({
      memories: Array.isArray(result.memories)
        ? result.memories.filter(item => typeof item === 'string').slice(0, 5)
        : []
    });
  } catch (error) {
    console.error('Memory extraction error:', error.message);
    res.status(500).json({ error: 'Memory extraction failed.' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Mylo AI backend running on port ${PORT}`);
});
