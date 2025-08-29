"use client";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageBubble } from './MessageBubble';

interface Msg { id: string; role: string; content: string; }

export function Chat() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [attached, setAttached] = useState<File | null>(null);
  const [attachedPreview, setAttachedPreview] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, streaming]);

  const uploadImage = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    if (!res.ok) throw new Error('Upload failed');
    const { uploadId } = await res.json();
    return uploadId as string;
  };

  const send = useCallback(async () => {
    if (!input.trim() && !attached) return;
    const userContent = input;
    const newId = crypto.randomUUID();
    setMessages(m => [...m, { id: newId, role: 'user', content: userContent + (attached ? '\n[Imagen adjunta]' : '') }]);
    setInput('');

    try {
      if (attached) {
        // Vision path (non-streaming for simplicity)
        const uploadId = await uploadImage(attached);
        const res = await fetch('/api/chat/with-image', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: userContent, uploadId, conversationId }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Error');
        setConversationId(data.conversationId);
        setMessages(m => [...m, { id: crypto.randomUUID(), role: 'assistant', content: data.answer }]);
      } else {
        // Streaming text chat
        setStreaming(true);
        const res = await fetch('/api/chat/stream', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [...messages, { role: 'user', content: userContent }].map(m => ({ role: m.role, content: m.content })), conversationId }) });
        if (!res.ok || !res.body) throw new Error('Stream error');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let assistant = '';
        const assistantId = crypto.randomUUID();
        setMessages(m => [...m, { id: assistantId, role: 'assistant', content: '' }]);
        while (true) {
          const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split(/\n\n/).filter(Boolean);
            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const payload = line.replace(/^data:\s*/, '');
              if (payload === '[DONE]') {
                setStreaming(false);
              } else {
                try {
                  const j = JSON.parse(payload);
                  if (j.delta) {
                    assistant += j.delta;
                    setMessages(m => m.map(msg => msg.id === assistantId ? { ...msg, content: assistant } : msg));
                  }
                  if (j.conversationId && !conversationId) setConversationId(j.conversationId);
                } catch { /* ignore */ }
              }
            }
        }
        setStreaming(false);
      }
    } catch (e: any) {
      setMessages(m => [...m, { id: crypto.randomUUID(), role: 'assistant', content: 'Error: ' + e.message }]);
      setStreaming(false);
    } finally {
      setAttached(null); setAttachedPreview(null);
    }
  }, [input, attached, messages, conversationId, attachedPreview]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAttached(file);
    const url = URL.createObjectURL(file);
    setAttachedPreview(url);
  };

  return (
    <div className="flex flex-col flex-1 h-full">
      <div className="flex-1 overflow-auto p-4 flex flex-col gap-3" aria-live="polite">
        {messages.map(m => <MessageBubble key={m.id} role={m.role} content={m.content} />)}
        <div ref={bottomRef} />
      </div>
      <div className="border-t border-gray-200 p-3 space-y-2">
        {attachedPreview && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <img src={attachedPreview} alt="preview" className="w-12 h-12 object-cover rounded" />
            <span>{attached?.name} ({attached && (attached.size/1024).toFixed(1)} KB)</span>
            <button onClick={() => { setAttached(null); setAttachedPreview(null); }} className="text-red-500">X</button>
          </div>) }
        <textarea
          className="w-full border rounded p-2 text-sm resize-none focus:outline-none focus:ring"
          rows={3}
          value={input}
          disabled={streaming}
          placeholder="Escribe un mensaje..."
          onChange={e => setInput(e.target.value)}
        />
        <div className="flex items-center gap-2">
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} />
          <button onClick={send} disabled={streaming} className="bg-blue-600 text-white text-sm px-4 py-2 rounded disabled:opacity-50">Enviar</button>
        </div>
      </div>
    </div>
  );
}
