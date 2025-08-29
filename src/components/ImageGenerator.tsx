"use client";
import React, { useState } from 'react';

interface Generated { id: string; dataUrl: string; }

export function ImageGenerator() {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState('512x512');
  const [images, setImages] = useState<Generated[]>([]);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/images/generate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, size, n: 1 }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      setImages(data.images);
    } catch (e: any) {
      alert(e.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="p-6 flex flex-col gap-4">
      <div className="flex flex-col gap-2 max-w-xl">
        <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Prompt" rows={3} className="border rounded p-2 text-sm" />
        <div className="flex gap-2 items-center text-sm">
          <label>Tamaño</label>
          <select value={size} onChange={e=>setSize(e.target.value)} className="border rounded p-1">
            <option value="512x512">512x512</option>
            <option value="1024x1024">1024x1024</option>
          </select>
          <button onClick={generate} disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded text-sm">{loading ? 'Generando...' : 'Generar'}</button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {images.map(im => <img key={im.id} src={im.dataUrl} alt="generated" className="rounded shadow" />)}
      </div>
    </div>
  );
}
