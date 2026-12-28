"use client";

import React, { useState } from "react";
import { Scale, Send, Mic, Download, ShieldCheck, BookOpen } from "lucide-react";
import { exportConsultationToPDF } from "@/lib/pdf-export";

type Message = {
  role: "user" | "assistant";
  content: string;
  citations?: { act: string; section?: string; title: string; url?: string }[];
};

export default function LawLensChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Welcome to LawLens. Ask me anything about Indian legislation, constitutional rights, court procedures, or BNS/BNSS/BSA provisions.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg: Message = { role: "user", content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg.content }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || data.error || "Something went wrong.",
          citations: data.citations,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Network error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Voice input not supported in this browser.");
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.onresult = (e: any) => setInput(e.results[0][0].transcript);
    recognition.start();
  };

  return (
    <div className="flex h-screen bg-[#0B131E] text-slate-100">
      <aside className="hidden md:flex w-64 flex-col bg-[#101C2C] border-r border-slate-800 p-4">
        <div className="flex items-center gap-2.5 mb-8">
          <div className="p-2 rounded-lg bg-[#C8A252]/15 text-[#C8A252]">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-semibold tracking-tight text-white">LawLens</h1>
            <p className="text-[11px] text-slate-400 uppercase tracking-wider">Indian Legal AI</p>
          </div>
        </div>
        <div className="text-xs text-slate-400 space-y-2 mt-auto">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Indian-Law Only Guard Active</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Zero-Rupee Stack: Supabase Free + Gemini Free Tier
          </p>
        </div>
      </aside>

      <main className="flex-1 flex flex-col">
        <header className="h-14 border-b border-slate-800 bg-[#101C2C]/80 backdrop-blur flex items-center justify-between px-6">
          <span className="text-sm font-medium text-slate-200">Legal Research Workspace</span>
          <button
            onClick={() => exportConsultationToPDF("LawLens Consultation", messages)}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-4xl w-full mx-auto">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-[#C8A252] text-[#101C2C] font-medium"
                    : "bg-[#101C2C] border border-slate-800 text-slate-200"
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-slate-800 flex flex-wrap gap-2">
                    {m.citations.map((c, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-800/80 text-[#C8A252]"
                      >
                        <BookOpen className="w-3 h-3" />
                        {c.act} {c.section}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs text-slate-400 animate-pulse">
              Analyzing Indian legal sources...
            </div>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 bg-[#101C2C]">
          <div className="max-w-4xl mx-auto flex items-center gap-2">
            <button
              onClick={handleVoiceInput}
              title="Voice Input (en-IN)"
              className="p-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <Mic className="w-4 h-4" />
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Ask about BNS, IPC, Constitution of India, contracts, or court procedure..."
              className="flex-1 bg-[#0B131E] border border-slate-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#C8A252]"
            />
            <button
              onClick={sendMessage}
              disabled={loading}
              className="p-2.5 rounded-lg bg-[#C8A252] hover:bg-[#b59042] text-[#101C2C] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
