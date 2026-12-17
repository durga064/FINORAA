import React, { useState, useRef, useEffect } from 'react';
import { useFinance } from '../context/FinanceContext';
import { AIMessage } from '../types';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Trash2
} from 'lucide-react';
import * as api from '../services/api';

// Lightweight markdown renderer: bold, bullet lists, line breaks
function renderMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  const result: React.ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    // Bullet list
    const isBullet = line.trim().startsWith('• ') || line.trim().startsWith('* ') || line.trim().startsWith('- ');
    const content = isBullet ? line.trim().slice(2) : line;

    // Parse inline bold (**text**)
    const parseBold = (str: string): React.ReactNode[] => {
      const parts = str.split(/(\*\*[^*]+\*\*)/g);
      return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} className="text-white font-bold">{part.slice(2, -2)}</strong>;
        }
        return <span key={i}>{part}</span>;
      });
    };

    if (isBullet) {
      result.push(
        <div key={lineIdx} className="flex items-start gap-2 ml-1">
          <span className="text-indigo-400 font-bold mt-0.5 shrink-0">•</span>
          <span>{parseBold(content)}</span>
        </div>
      );
    } else if (line.trim() === '') {
      result.push(<div key={lineIdx} className="h-2" />);
    } else {
      result.push(<div key={lineIdx}>{parseBold(line)}</div>);
    }
  });

  return result;
}

export const AIAssistantPage: React.FC = () => {
  const { user, healthScore, budgets, anomalies } = useFinance();
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: 'm_1',
      sender: 'assistant',
      text: `Hello ${user?.name.split(' ')[0] || 'Alex'}! I am **Finova AI**, your connected financial intelligence decision support system.\n\n` +
        `I have ingested your live financial telemetry:\n` +
        `• **Monthly Income:** ₹${(user?.monthlyIncome || 0).toLocaleString('en-IN')}\n` +
        `• **Health Score:** ${healthScore?.score || 82}/100\n` +
        `• **Active Budget Alert:** ${(() => {
          const topBudget = [...budgets].sort((left, right) =>
            (right.spent / Math.max(1, right.planned)) - (left.spent / Math.max(1, left.planned)))[0];
          return topBudget
            ? `${topBudget.category} (${Math.round((topBudget.spent / Math.max(1, topBudget.planned)) * 100)}% used)`
            : 'No active budget alert';
        })()}\n` +
        `• **Flagged Anomaly:** ${(() => {
          const topAnomaly = [...anomalies].filter(anomaly => anomaly.status !== 'Resolved')
            .sort((left, right) => right.riskScore - left.riskScore)[0];
          return topAnomaly
            ? `₹${topAnomaly.amount.toLocaleString('en-IN')} at ${topAnomaly.merchant}`
            : 'No unresolved anomaly';
        })()}\n\n` +
        `What financial calculation or decision would you like me to evaluate today?`,
      timestamp: 'Just now'
    }
  ]);

  const quickPrompts = [
    "Can I afford a ₹10,000 EMI?",
    "Can I still reach my laptop goal in 6 months?",
    "Where am I spending the most?",
    "Show unusual transactions",
    "How can I reduce my expenses?"
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const userMsg: AIMessage = {
      id: 'u_' + Date.now(),
      sender: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputMessage('');
    setLoading(true);

    try {
      const reply = await api.sendAIChat(text);
      const assistantMsg: AIMessage = {
        id: 'a_' + Date.now(),
        sender: 'assistant',
        text: reply.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dataSummary: reply.dataSummary
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        id: 'err_' + Date.now(),
        sender: 'assistant',
        text: `I experienced a connection latency issue with the AI backend. Your persisted monthly income is ₹${(user?.monthlyIncome || 0).toLocaleString('en-IN')}; keeping discretionary spending under control is recommended.`,
        timestamp: 'Just now'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([{
      id: 'm_reset_' + Date.now(),
      sender: 'assistant',
      text: `Chat cleared! I'm **Finova AI** — ready to assist with your financial questions. What would you like to explore?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }]);
  };

  return (
    <div className="space-y-6 pb-12 flex flex-col h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-white tracking-tight">Finova AI Assistant</h1>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold uppercase">
                Data Connected
              </span>
            </div>
            <p className="text-xs text-slate-400">Intelligent Financial Decision Support Engine</p>
          </div>
        </div>

        {/* Clear chat button */}
        <button
          onClick={handleClearChat}
          title="Clear chat history"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/70 hover:bg-rose-500/10 hover:text-rose-400 text-slate-400 text-xs font-semibold border border-slate-700/50 hover:border-rose-500/30 transition-all"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Suggestion Prompts Banner */}
      <div className="shrink-0 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-xs font-semibold text-slate-500 shrink-0">Suggested:</span>
        {quickPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(prompt)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-indigo-300 hover:bg-slate-800 hover:text-white transition-all shrink-0 font-medium"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div className="flex-1 overflow-y-auto pr-2 space-y-4 rounded-3xl bg-slate-950/60 border border-slate-800/80 p-4 md:p-6 shadow-inner">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-3xl ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
          >
            {/* Avatar */}
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
              msg.sender === 'user'
                ? 'bg-gradient-to-tr from-purple-500 to-indigo-600 text-white'
                : 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30'
            }`}>
              {msg.sender === 'user' ? (user?.name.split(' ').map(n => n[0]).join('') || 'AM') : <Bot className="w-4 h-4" />}
            </div>

            {/* Message Body */}
            <div className={`space-y-2 ${msg.sender === 'user' ? 'text-right' : ''}`}>
              <div className={`p-4 rounded-3xl text-xs leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-indigo-600 text-white font-medium rounded-tr-xs'
                  : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-xs shadow-xl'
              }`}>
                {/* Rendered markdown for assistant, plain for user */}
                {msg.sender === 'assistant' ? (
                  <div className="space-y-0.5 leading-relaxed">
                    {renderMarkdown(msg.text)}
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                )}

                {/* Data Proof Cards */}
                {msg.dataSummary && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                    <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-left">
                      <span className="text-[9px] text-slate-500 font-bold uppercase block">Income Standard</span>
                      ₹{msg.dataSummary.monthlyIncome?.toLocaleString('en-IN') || '45,000'}
                    </div>
                    {msg.dataSummary.requestedEMI && (
                      <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-left">
                        <span className="text-[9px] text-slate-500 font-bold uppercase block">Target EMI</span>
                        ₹{msg.dataSummary.requestedEMI?.toLocaleString('en-IN')}
                      </div>
                    )}
                    {msg.dataSummary.netDisposable && (
                      <div className="p-2 rounded-xl bg-slate-950/80 border border-slate-800 font-mono text-left">
                        <span className="text-[9px] text-slate-500 font-bold uppercase block">Net Disposable</span>
                        ₹{msg.dataSummary.netDisposable?.toLocaleString('en-IN')}
                      </div>
                    )}
                    {msg.dataSummary.recommendedMaxEMI && (
                      <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/20 font-mono text-left">
                        <span className="text-[9px] text-emerald-500 font-bold uppercase block">Recommended Max EMI</span>
                        ₹{msg.dataSummary.recommendedMaxEMI?.toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <span className="text-[10px] text-slate-500 block px-1">{msg.timestamp}</span>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Bot className="w-4 h-4 animate-bounce" />
            </div>
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
              <span>Finova AI is calculating financial telemetry & goal impacts...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Box */}
      <form 
        onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
        className="shrink-0 relative flex items-center gap-2"
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Ask Finova AI about EMIs, laptop goal progress, food overspending..."
          className="w-full pl-4 pr-14 py-3 rounded-2xl bg-slate-900 border border-slate-800 text-white text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-xl"
        />
        <button
          type="submit"
          disabled={!inputMessage.trim() || loading}
          className="absolute right-2 p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 transition-all shadow-md"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
