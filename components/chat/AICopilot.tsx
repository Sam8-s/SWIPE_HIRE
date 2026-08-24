"use client";

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Sparkles, User, Bot } from 'lucide-react';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function AICopilot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  
  // Initial mock messages to show off the UI
  const [messages, setMessages] = useState<Message[]>([
    { 
      id: '1', 
      role: 'assistant', 
      content: 'Hi! I am your SwipeHire Mentor. Want to brainstorm some fresh mini-project ideas we can build from scratch, or need help understanding a specific tech skill?' 
    }
  ]);

  const handleSend = () => {
    if (!input.trim()) return;

    // Add user message
    const newUserMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');

    // Simulate AI typing delay (Placeholder until we connect Gemini API)
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I can definitely help with that! Once we connect my brain to the Gemini API, I will be able to generate a step-by-step roadmap for you.'
      };
      setMessages(prev => [...prev, aiResponse]);
    }, 1000);
  };

  return (
    <>
      {/* Floating Action Button (Draggable) */}
      <motion.button
        // 1. Enables dragging in all directions
        drag 
        // 2. Adds a slight boundary so the user can't throw it completely off the screen
        dragConstraints={{ top: -600, left: -1000, right: 0, bottom: 0 }} 
        // 3. Gives it a "bouncy" feel when they let go near an edge
        dragElastic={0.2}
        // 4. Makes it feel physical when grabbed
        whileDrag={{ scale: 1.1, cursor: "grabbing" }}
        
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 md:bottom-10 md:right-10 z-[150] p-4 bg-primary text-white rounded-full shadow-[0_0_20px_rgba(var(--primary),0.5)] transition-colors flex items-center justify-center cursor-grab ${isOpen ? 'hidden' : 'flex'}`}
      >
        <Sparkles className="w-6 h-6" pointerEvents="none" />
      </motion.button>

      {/* Slide-out Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Dark overlay for mobile (clicking it closes the drawer) */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[190] md:hidden"
            />

            {/* The actual chat panel */}
            <motion.div
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-full md:w-[400px] bg-[#0c0e14] border-l border-slate-800 shadow-2xl z-[200] flex flex-col"
            >
              {/* Header */}
              <div className="flex justify-between items-center p-4 border-b border-slate-800 bg-slate-900/50">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white tracking-tight">SwipeHire Mentor</h3>
                    <p className="text-[10px] text-primary uppercase tracking-wider font-semibold">Powered by AI</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Chat Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className="flex gap-2 max-w-[85%]">
                      {msg.role === 'assistant' && (
                        <div className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center shrink-0 mt-1">
                          <Sparkles className="w-3 h-3 text-primary" />
                        </div>
                      )}
                      
                      <div className={`p-3 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-primary text-white rounded-tr-sm' 
                          : 'bg-slate-900/80 border border-slate-800 text-gray-300 rounded-tl-sm'
                      }`}>
                        {msg.content}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-slate-800 bg-[#0c0e14]">
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask about a project or skill..."
                    className="w-full bg-slate-900 border border-slate-700 text-white text-sm rounded-full pl-4 pr-12 py-3 focus:outline-none focus:border-primary transition-colors"
                  />
                  <button 
                    onClick={handleSend}
                    disabled={!input.trim()}
                    className="absolute right-1.5 p-2 bg-primary text-white rounded-full disabled:opacity-50 disabled:bg-slate-700 hover:bg-primary/80 transition-colors"
                  >
                    <Send className="w-4 h-4 -ml-0.5" />
                  </button>
                </div>
                <p className="text-center text-[10px] text-gray-600 mt-2">
                  AI can make mistakes. Consider verifying important information.
                </p>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}