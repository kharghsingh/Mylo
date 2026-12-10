import { useEffect, useRef, useState } from 'react';
import { Activity, ArrowUp, AudioLines, Brain, Check, ChevronDown, CircleHelp, Command, Menu, Mic, Moon, Plus, Settings2, ShieldCheck, Sparkles, Sun, Trash2, Volume2, WandSparkles, X } from 'lucide-react';

const starter = [
  { role: 'assistant', text: "Hey! I'm Mylo. ✨\n\nI'm your personal AI companion. We can talk, plan your day, capture ideas, and build a little memory of what matters to you.\n\nWhat would you like to work on?" }
];

const quickPrompts = [
  { icon: '☀️', title: 'Plan my day', prompt: 'Help me make a simple plan for today.' },
  { icon: '🧠', title: 'Remember something', prompt: 'I want to save something important in my memory.' },
  { icon: '✍️', title: 'Write for me', prompt: 'Help me write a clear, friendly message.' },
  { icon: '💡', title: 'Think through an idea', prompt: 'Help me think through a new idea.' }
];

function answerFor(input, memory) {
  const q = input.toLowerCase();
  if (q.includes('remember') || q.includes('memory') || q.includes('save')) {
    return "Of course. Tell me exactly what you'd like me to remember, and I'll keep it in your Mylo memory on this device. You can review or clear it anytime in Memory.";
  }
  if (q.includes('plan') || q.includes('today') || q.includes('schedule')) {
    return "Let's make today manageable. Pick your three most important outcomes, start with the one that matters most, and leave a little buffer between tasks.\n\nWhat are the three things you need to get done?";
  }
  if (q.includes('write') || q.includes('email') || q.includes('message')) {
    return "Absolutely. Tell me who it's for, what you want to say, and the tone you want. I'll help you shape it into a clear message.";
  }
  if (q.includes('idea') || q.includes('business')) {
    return "Let's pressure-test it. Who has the problem, how often does it happen, what do they do today, and what would make them pay for a better solution?";
  }
  return "I'm with you. Tell me a little more about what you need, and we'll work through it step by step.\n\n" + (memory.length ? "I can also use the notes you've saved in your Mylo memory." : "You can save useful details in Memory so they're available during future visits.");
}

export default function App() {
  const [messages, setMessages] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mylo-messages')) || starter; } catch { return starter; }
  });
  const [memory, setMemory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mylo-memory')) || []; } catch { return []; }
  });
  const [input, setInput] = useState('');
  const [active, setActive] = useState('Chat');
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [dark, setDark] = useState(true);
  const [showMemory, setShowMemory] = useState(false);
  const [notice, setNotice] = useState('Prototype mode · Your data stays in this browser');
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => { localStorage.setItem('mylo-messages', JSON.stringify(messages)); bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { localStorage.setItem('mylo-memory', JSON.stringify(memory)); }, [memory]);

  async function send(text = input) {
    const value = text.trim();
    if (!value || thinking) return;

    const userMessage = { role: 'user', text: value };
    const history = messages.slice(-12);

    setMessages(current => [...current, userMessage]);
    setInput('');
    setThinking(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: value,
          history,
          memory
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI request failed.');

      setMessages(current => [...current, {
        role: 'assistant',
        text: data.reply
      }]);

      try {
        const memoryResponse = await fetch('/api/memory/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: value })
        });

        if (memoryResponse.ok) {
          const memoryData = await memoryResponse.json();

          if (Array.isArray(memoryData.memories) && memoryData.memories.length) {
            setMemory(current => {
              const existing = new Set(current.map(item => item.text.toLowerCase()));
              const additions = memoryData.memories
                .filter(item => !existing.has(item.toLowerCase()))
                .map(item => ({ id: Date.now() + Math.random(), text: item }));

              if (additions.length) {
                setNotice('New information saved to Mylo Memory');
              }

              return [...current, ...additions];
            });
          }
        }
      } catch (memoryError) {
        console.error('Automatic memory error:', memoryError);
      }
    } catch (error) {
      setMessages(current => [...current, {
        role: 'assistant',
        text: 'Sorry, I could not connect right now. ' + error.message
      }]);
    } finally {
      setThinking(false);
    }
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { setNotice('Voice input is not supported in this browser. Try Chrome.'); return; }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.onresult = (event) => { const transcript = event.results[0][0].transcript; setInput(transcript); setListening(false); };
    recognition.onerror = () => { setListening(false); setNotice('Could not hear you. Please try again.'); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) { setNotice('Voice playback is not supported in this browser.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
  }

  function saveMemory() {
    const value = input.trim();
    if (!value) return;
    setMemory([...memory, { id: Date.now(), text: value }]);
    setMessages([...messages, { role: 'assistant', text: 'Saved to your Mylo memory on this device. You can review or delete it anytime. 🧠' }]);
    setInput('');
    setNotice('Memory saved on this device');
  }

  function clearChat() { setMessages(starter); localStorage.removeItem('mylo-messages'); }

  return (
    <div className={dark ? 'app' : 'app light'}>
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">m</div><div><b>mylo</b><span>YOUR AI COMPANION</span></div></div>
        <button className="new-chat" onClick={clearChat}><Plus size={17}/> New conversation</button>
        <div className="nav-label">WORKSPACE</div>
        <button className={active === 'Chat' ? 'nav-item selected' : 'nav-item'} onClick={() => {setActive('Chat');setShowMemory(false)}}><Sparkles size={17}/> Chat <span className="nav-dot"/></button>
        <button className={showMemory ? 'nav-item selected' : 'nav-item'} onClick={() => {setShowMemory(true);setActive('Memory')}}><Brain size={17}/> Memory <span className="count">{memory.length}</span></button>
        <div className="sidebar-bottom">
          <div className="privacy-card"><ShieldCheck size={17}/><div><b>Private by design</b><span>Stored locally in this browser</span></div></div>
          <button className="nav-item" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>} {dark ? 'Light appearance' : 'Dark appearance'}</button>
          <div className="profile"><div className="avatar">M</div><div><b>Mylo</b><span>Personal companion</span></div><Settings2 size={17}/></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar"><div className="mobile-brand"><div className="brand-mark">m</div><b>mylo</b></div><div className="status"><span className="status-dot"/> Companion preview</div><button className="icon-button" title="New conversation" onClick={clearChat}><Plus size={18}/></button></header>
        {showMemory ? (
          <section className="memory-page">
            <div className="eyebrow"><Brain size={15}/> PERSONAL CONTEXT</div><h1>Your memory</h1><p className="subheading">Keep the details that help Mylo understand you. These notes stay in this browser.</p>
            <div className="memory-compose"><textarea value={input} onChange={e=>setInput(e.target.value)} placeholder="Something you want Mylo to remember..." /><button className="primary" onClick={saveMemory}>Save memory <ArrowUp size={16}/></button></div>
            <div className="memory-list-head"><b>Saved notes</b><span>{memory.length} saved</span></div>
            {memory.length ? memory.map(item=><div className="memory-row" key={item.id}><Brain size={17}/><span>{item.text}</span><button className="icon-button" onClick={()=>setMemory(memory.filter(m=>m.id!==item.id))}><Trash2 size={16}/></button></div>) : <div className="empty-memory">Your memory is empty. Add a note above to get started.</div>}
          </section>
        ) : (
          <section className="chat-wrap">
            <div className="welcome"><div className="orb"><div className="orb-core"><AudioLines size={30}/></div></div><div className="eyebrow">A LITTLE MORE HUMAN</div><h1>Your day, with<br/><span>Mylo by your side.</span></h1><p>A thoughtful space to talk things through, capture ideas, and make sense of your day.</p></div>
            <div className="messages">{messages.map((m,i)=><div className={'message '+m.role} key={i}><div className="message-avatar">{m.role==='assistant'?'m':'Y'}</div><div className="bubble"><div className="message-name">{m.role==='assistant'?'Mylo':'You'}</div><div className="message-text">{m.text}</div>{m.role==='assistant' && <button className="speak" onClick={()=>speak(m.text)}><Volume2 size={14}/> Listen</button>}</div></div>)}<div ref={bottomRef}/></div>
            {messages.length === 1 && <div className="quick-prompts">{quickPrompts.map(p=><button className="prompt-card" key={p.title} onClick={()=>send(p.prompt)}><span>{p.icon}</span><b>{p.title}</b><small>{p.prompt}</small></button>)}</div>}
            <div className="composer"><div className="composer-tools"><span><Sparkles size={14}/> {thinking ? 'Mylo is thinking...' : 'Ask Mylo anything'}</span><span className="local-tag"><ShieldCheck size={13}/> Local demo</span></div><textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();}}} placeholder="Message Mylo..." rows={2}/><div className="composer-actions"><button className={listening?'mic-button listening':'mic-button'} onClick={startVoice} title="Voice input"><Mic size={17}/></button><button className="send-button" onClick={()=>send()} disabled={!input.trim() || thinking}><ArrowUp size={18}/></button></div></div>
            <div className="disclaimer">{notice} · Mylo preview can make mistakes.</div>
          </section>
        )}
      </main>
    </div>
  );
}