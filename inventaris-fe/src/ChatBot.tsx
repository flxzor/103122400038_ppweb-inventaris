import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "./api";
import "./chat.css";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const GREETING: ChatMessage = {
  role: "assistant",
  text: "Halo! Saya asisten AI inventaris. Tanyakan stok produk, harga, atau produk yang stoknya menipis.",
};

function ChatBot({ onDataChanged }: { onDataChanged?: () => void }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, open, sending]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setError("");
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text }]);
    setSending(true);
    try {
      const { reply } = await api.chat(text);
      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
      // AI mungkin baru menambah/mengubah data, jadi muat ulang daftar
      onDataChanged?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menghubungi asisten AI",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {open && (
        <div className="chat-panel" role="dialog" aria-label="Asisten AI">
          <div className="chat-header">
            <strong>Asisten AI</strong>
            <button
              type="button"
              className="secondary small"
              onClick={() => setOpen(false)}
            >
              Tutup
            </button>
          </div>
          <div className="chat-messages" ref={listRef}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-bubble ${m.role}`}>
                {m.text}
              </div>
            ))}
            {sending && (
              <div className="chat-bubble assistant">Sedang berpikir...</div>
            )}
            {error && (
              <div className="chat-error" role="alert">
                {error}
              </div>
            )}
          </div>
          <form className="chat-form" onSubmit={handleSend}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Contoh: produk apa yang stoknya menipis?"
              maxLength={1000}
              disabled={sending}
            />
            <button type="submit" disabled={sending || !input.trim()}>
              Kirim
            </button>
          </form>
        </div>
      )}
      <button
        type="button"
        className="chat-toggle"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Tutup AI" : "Tanya AI"}
      </button>
    </>
  );
}

export default ChatBot;
