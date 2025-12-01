
import React, { useState, useEffect, useRef } from 'react';
import { getAllCharacters, fetchCharacterImages } from '../services/api';
import { chatWithCharacter } from '../services/ai';
import { UploadedImage } from '../types';

interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
}

export const ChatInterface: React.FC = () => {
  const [characters, setCharacters] = useState<string[]>([]);
  const [selectedChar, setSelectedChar] = useState<string>('');
  const [charImages, setCharImages] = useState<UploadedImage[]>([]);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [usePro, setUsePro] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loadData = async () => {
        const chars = await getAllCharacters();
        setCharacters(chars);
        if (chars.length > 0) setSelectedChar(chars[0]);
    };
    loadData();
  }, []);

  useEffect(() => {
      if (selectedChar) {
          fetchCharacterImages(selectedChar).then(setCharImages);
          setMessages([{ id: 'init', role: 'model', text: `Hello! I see you have ${selectedChar} loaded. Ask me anything about these references.` }]);
      }
  }, [selectedChar]);

  useEffect(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || !selectedChar) return;

      const userMsg: Message = { id: Date.now().toString(), role: 'user', text: input };
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      const modelId = usePro ? 'gemini-3-pro-preview' : 'gemini-2.5-flash';

      try {
          // Prepare history for API (excluding the message we just added locally for display logic simplicity, 
          // but the service function expects previous history)
          const apiHistory = messages.map(m => ({ role: m.role, text: m.text }));
          
          const responseText = await chatWithCharacter(
              userMsg.text, 
              charImages.map(img => img.file), 
              apiHistory,
              modelId
          );

          const botMsg: Message = { id: (Date.now() + 1).toString(), role: 'model', text: responseText };
          setMessages(prev => [...prev, botMsg]);
      } catch (err) {
          console.error(err);
          setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: "Sorry, I encountered an error talking to Gemini." }]);
      } finally {
          setIsTyping(false);
      }
  };

  if (characters.length === 0) {
      return <div className="p-8 text-center text-slate-500">Please upload a character gallery first.</div>;
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 overflow-hidden flex flex-col h-[600px]">
        {/* Header / Selector */}
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-slate-600">Chatting with:</span>
                <select 
                    value={selectedChar} 
                    onChange={(e) => setSelectedChar(e.target.value)}
                    className="text-sm font-bold text-slate-900 bg-transparent border-none focus:ring-0 cursor-pointer"
                >
                    {characters.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>
            
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-slate-200 shadow-sm">
                    <span className={`text-xs font-bold ${!usePro ? 'text-yellow-600' : 'text-slate-400'}`}>Fast</span>
                    <button 
                        onClick={() => setUsePro(!usePro)}
                        type="button"
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${usePro ? 'bg-blue-600' : 'bg-slate-300'}`}
                    >
                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${usePro ? 'translate-x-5' : 'translate-x-1'}`} />
                    </button>
                    <span className={`text-xs font-bold ${usePro ? 'text-blue-600' : 'text-slate-400'}`}>Pro</span>
                </div>
                <div className="text-xs text-slate-500 hidden sm:block">
                    {charImages.length} images
                </div>
            </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
            {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        msg.role === 'user' 
                        ? 'bg-slate-900 text-white rounded-br-none' 
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
                    }`}>
                        {msg.text}
                    </div>
                </div>
            ))}
            {isTyping && (
                <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex gap-1">
                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                    </div>
                </div>
            )}
            <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="p-4 border-t border-slate-100 bg-white">
            <div className="flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about your character..."
                    className="flex-1 rounded-lg border-slate-200 bg-slate-50 focus:bg-white focus:border-yellow-400 focus:ring-yellow-400/50"
                    disabled={isTyping}
                />
                <button 
                    type="submit" 
                    disabled={isTyping || !input.trim()}
                    className="bg-yellow-400 hover:bg-yellow-500 text-yellow-900 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                >
                    Send
                </button>
            </div>
        </form>
    </div>
  );
};
