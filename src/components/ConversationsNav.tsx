"use client";
import React, { useEffect, useState } from 'react';

interface Conversation { id: string; title: string; }

export default function ConversationsNav() {
  const [convs, setConvs] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch('/api/conversations');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setConvs(data.conversations);
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const createConv = async () => {
    const title = prompt('Título de la conversación') || 'Nueva conversación';
    const res = await fetch('/api/conversations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    if (res.ok) load();
  };

  const rename = async (id: string, current: string) => {
    const title = prompt('Nuevo título', current);
    if (!title || title === current) return;
    await fetch(`/api/conversations/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    load();
  };

  const remove = async (id: string) => {
    if (!confirm('Eliminar conversación?')) return;
    await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="flex flex-col gap-2 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">Conversaciones</h2>
        <button onClick={createConv} className="text-blue-600 hover:underline" title="Nueva">+</button>
      </div>
      {loading && <div className="text-xs text-gray-400">Cargando...</div>}
      {error && <div className="text-xs text-red-500">{error}</div>}
      <ul className="flex flex-col gap-1">
        {convs.map(c => (
          <li key={c.id} className="group flex items-center justify-between bg-gray-50 border border-gray-200 rounded px-2 py-1">
            <span className="truncate" title={c.title}>{c.title}</span>
            <span className="opacity-0 group-hover:opacity-100 flex gap-1">
              <button onClick={() => rename(c.id, c.title)} className="text-gray-500 hover:text-gray-700" title="Renombrar">✎</button>
              <button onClick={() => remove(c.id)} className="text-red-500 hover:text-red-700" title="Eliminar">✕</button>
            </span>
          </li>
        ))}
        {!loading && convs.length === 0 && <li className="text-xs text-gray-400">Sin conversaciones</li>}
      </ul>
    </div>
  );
}
