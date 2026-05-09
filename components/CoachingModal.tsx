
import React, { useState, useRef, useEffect } from 'react';
import { X, Sparkles, Send, BrainCircuit, Rocket, Target, Quote, User, Bot, Loader2 } from 'lucide-react';
import { ChatMessage, Habit } from '../types';
import { chatWithCoach } from '../services/geminiService';

interface CoachingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAdvice: string;
  habits: Habit[];
}

export const CoachingModal: React.FC<CoachingModalProps> = ({ isOpen, onClose, initialAdvice, habits }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{ role: 'model', text: initialAdvice }]);
    }
  }, [isOpen, initialAdvice]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMsg: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const response = await chatWithCoach(input, habits, messages);
    setMessages(prev => [...prev, { role: 'model', text: response || "I'm analyzing that. One moment." }]);
    setIsTyping(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300" onClick={onClose}>
      <div 
        className="bg-white w-full max-w-2xl rounded-[3rem] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.4)] overflow-hidden flex flex-col max-h-[90vh] h-[85vh] animate-in zoom-in-95 slide-in-from-bottom-10 duration-500"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Section */}
        <div className="relative h-28 bg-gradient-to-br from-indigo-600 to-purple-700 p-6 flex items-center overflow-hidden shrink-0">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl" />
          <div className="relative z-10 flex items-center justify-between w-full">
            <div className="flex items-center gap-4 text-white">
              <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/30 shadow-xl">
                <Sparkles size={24} className="text-yellow-300" />
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight leading-tight">Coach Corner</h2>
                <p className="text-white/60 text-[9px] font-black uppercase tracking-[0.2em]">Live Intelligence</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white border border-white/10"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Chat History */}
        <div ref={scrollRef} className="flex-1 p-6 overflow-y-auto bg-slate-50/50 space-y-6 custom-scrollbar">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                msg.role === 'model' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-200'
              }`}>
                {msg.role === 'model' ? <Bot size={18} /> : <User size={18} />}
              </div>
              <div className={`max-w-[85%] rounded-[2rem] p-4 shadow-sm border ${
                msg.role === 'model' 
                ? 'bg-white border-slate-100 text-slate-800' 
                : 'bg-indigo-600 border-indigo-500 text-white'
              }`}>
                <div className="space-y-3">
                  {msg.text.split('\n').map((line, j) => (
                    line.trim() ? (
                      <p key={j} className="text-sm font-medium leading-relaxed">
                        {line.startsWith('*') || line.startsWith('-') ? (
                          <span className="flex gap-2">
                            <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${msg.role === 'model' ? 'bg-indigo-500' : 'bg-white'}`} />
                            {line.replace(/^[*-\s]+/, '')}
                          </span>
                        ) : line}
                      </p>
                    ) : null
                  ))}
                </div>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex gap-3 animate-pulse">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-400 flex items-center justify-center">
                <Loader2 size={18} className="animate-spin" />
              </div>
              <div className="bg-white border border-slate-100 rounded-[2rem] px-6 py-4 shadow-sm">
                <div className="flex gap-1.5">
                  <div className="w-1.5 h-1.5 bg-indigo-200 rounded-full animate-bounce" />
                  <div className="w-1.5 h-1.5 bg-indigo-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="p-6 bg-white border-t border-slate-100">
          <form onSubmit={handleSend} className="relative flex items-center gap-3">
            <div className="relative flex-1 group">
              <input 
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask about your routine..."
                className="w-full pl-6 pr-14 py-5 rounded-[2rem] bg-slate-50 border border-slate-200 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all outline-none shadow-inner"
              />
              <button 
                type="submit"
                disabled={!input.trim() || isTyping}
                className="absolute right-2 top-2 bottom-2 px-5 bg-indigo-600 text-white rounded-[1.5rem] shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 disabled:opacity-30 transition-all flex items-center justify-center"
              >
                <Send size={20} />
              </button>
            </div>
          </form>
          <p className="mt-4 text-center text-[10px] font-black text-slate-300 uppercase tracking-widest">
            Powered by Gemini Intelligence
          </p>
        </div>
      </div>
    </div>
  );
};
