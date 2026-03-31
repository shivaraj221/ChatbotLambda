import { useState, useRef, useEffect } from "react";
import { sendMessage, getSessions, createSession, getSessionMessages } from "./api";
import "./App.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // Load Sessions on Mount
  useEffect(() => {
    getSessions().then(data => {
      setSessions(data.sessions);
      if (data.sessions.length > 0) {
        setCurrentSessionId(data.sessions[0].id);
      } else {
        startNewSession();
      }
    }).catch(err => console.error("Failed to load sessions:", err));
  }, []);

  // Load Messages when Session Changes
  useEffect(() => {
    if (!currentSessionId) return;
    getSessionMessages(currentSessionId).then(data => {
      if (data.messages && data.messages.length > 0) {
        setMessages(data.messages);
      } else {
        setMessages([{ role: "assistant", content: "Welcome to your AI Companion. How can I assist you today?" }]);
      }
    }).catch(err => console.error("Failed to load messages:", err));
  }, [currentSessionId]);

  const startNewSession = async () => {
    try {
      const data = await createSession();
      const newSession = { id: data.session_id, title: "New Chat", created_at: new Date().toISOString() };
      setSessions(prev => [newSession, ...prev]);
      setCurrentSessionId(data.session_id);
    } catch (err) {
      console.error("Failed to start session:", err);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading || !currentSessionId) return;

    const userInput = input;
    setInput("");
    setLoading(true);

    setMessages(prev => [...prev, { role: "user", content: userInput }]);

    try {
      const data = await sendMessage(userInput, currentSessionId);
      setMessages(prev => [...prev, { role: "assistant", content: data.reply }]);
      
      // Refresh sessions to get any updated title (if it was the first message)
      const sessionsData = await getSessions();
      setSessions(sessionsData.sessions);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: "⚠️ Sorry, I'm having trouble connecting to the brain. Please try again." }
      ]);
    }
    setLoading(false);
  };

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex h-screen w-screen overflow-hidden text-slate-100 selection:bg-indigo-500/30">
      {/* SIDEBAR */}
      <aside className="w-80 flex-shrink-0 bg-slate-900/50 border-r border-white/5 flex flex-col p-6 backdrop-blur-xl transition-all duration-300 hidden lg:flex">
        <div className="mb-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-xl font-bold">B</span>
          </div>
          <h2 className="text-2xl font-outfit font-bold tracking-tight">BotBrain</h2>
        </div>

        <button 
          onClick={startNewSession}
          className="w-full py-3.5 px-4 mb-10 rounded-xl border border-white/10 bg-white/5 hover:bg-indigo-600 hover:border-indigo-500 transition-all duration-200 flex items-center gap-3 font-medium group"
        >
          <span className="text-xl group-hover:scale-110 transition-transform">+</span> 
          New Chat
        </button>

        <div className="flex-1 overflow-y-auto space-y-2 scrollbar-hide">
          <p className="text-[10px] uppercase font-bold text-slate-500 tracking-widest pl-2 mb-4">Recents</p>
          {sessions.map(session => (
            <div 
              key={session.id}
              onClick={() => setCurrentSessionId(session.id)}
              className={`p-3 rounded-lg cursor-pointer transition-colors ${
                currentSessionId === session.id 
                  ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 font-medium" 
                  : "hover:bg-white/5 text-slate-400"
              }`}
            >
              {session.title || "Chat Session"}
            </div>
          ))}
        </div>

        <div className="mt-auto pt-6 border-t border-white/5 flex items-center gap-4">
          <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-xs shadow-lg">
            AD
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate uppercase">Admin User</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tighter">Pro Account</p>
          </div>
        </div>
      </aside>

      {/* MAIN CHAT */}
      <main className="flex-1 flex flex-col items-center relative overflow-hidden bg-[radial-gradient(circle_at_center,_transparent_0%,_rgba(15,23,42,0.4)_100%)]">
        
        {/* HEADER */}
        <header className="w-full p-6 flex justify-between items-center backdrop-blur-md bg-slate-950/20 border-b border-white/5 z-20">
          <div className="lg:hidden flex items-center gap-3">
             <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold">B</div>
             <h2 className="text-lg font-outfit font-bold">BotBrain</h2>
          </div>
          <div className="hidden lg:flex flex-col">
            <h1 className="text-lg font-semibold font-outfit">AI Assistant v2.0</h1>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse shadow-lg shadow-green-500/50"></div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Active Connection</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold text-slate-400 uppercase">
              Model: Llama 3.1
            </div>
            <div className="h-10 w-10 rounded-full hover:bg-white/5 flex items-center justify-center cursor-pointer transition-colors border border-white/5 text-slate-400">
              ?
            </div>
          </div>
        </header>

        {/* MESSAGES AREA */}
        <div className="flex-1 w-full max-w-4xl overflow-y-auto px-6 py-10 space-y-12">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex gap-6 max-w-[85%] animate-in fade-in slide-in-from-bottom-4 duration-500 ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}>
              <div className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center text-xl shadow-xl ${msg.role === 'user' ? 'bg-indigo-600 shadow-indigo-600/20' : 'bg-slate-800 border border-white/10 shadow-black/40'}`}>
                {msg.role === 'user' ? '👤' : '🤖'}
              </div>
              <div className={`flex flex-col space-y-2 ${msg.role === 'user' ? 'items-end' : ''}`}>
                 <div className={`px-6 py-4 rounded-3xl text-[15px] leading-relaxed shadow-xl ring-1 ${
                   msg.role === 'user' 
                   ? 'bg-indigo-600 text-white rounded-tr-none ring-indigo-500/50' 
                   : 'bg-slate-800/80 backdrop-blur-sm text-slate-100 rounded-tl-none ring-white/5'
                 }`}>
                   {msg.content}
                 </div>
              </div>
            </div>
          ))}
          
          {loading && (
            <div className="flex gap-6 animate-pulse">
               <div className="h-10 w-10 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center text-xl shadow-xl">
                 🤖
               </div>
               <div className="bg-slate-800/80 backdrop-blur-sm px-6 py-5 rounded-3xl rounded-tl-none ring-1 ring-white/5 flex gap-1.5 items-center">
                 <div className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                 <div className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                 <div className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
               </div>
            </div>
          )}
          <div ref={scrollRef} />
        </div>

        {/* INPUT AREA */}
        <div className="w-full max-w-4xl p-6 lg:p-10 z-20">
          <div className="relative glass rounded-[2.5rem] p-2 pr-4 shadow-2xl transition-all duration-300 focus-within:ring-2 focus-within:ring-indigo-600/50">
            <textarea
              rows="1"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Message your assistant..."
              className="w-full bg-transparent border-none outline-none py-5 px-6 pr-16 text-slate-100 placeholder:text-slate-500 focus:ring-0 focus:outline-none resize-none min-h-[70px] max-h-48 scrollbar-hide text-lg"
              disabled={loading || !currentSessionId}
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim() || !currentSessionId}
              className="absolute right-4 bottom-4 h-12 w-12 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 hover:scale-110 hover:bg-indigo-500 disabled:opacity-30 disabled:scale-100 active:scale-95 transition-all duration-200 flex items-center justify-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </button>
          </div>
          <p className="mt-4 text-center text-[10px] uppercase font-bold text-slate-600 tracking-widest">
            Experimental AI Interface • Verified Response Layer Active
          </p>
        </div>

      </main>
    </div>
  );
}

export default App;
