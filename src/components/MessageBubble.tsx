import React from 'react';

export function MessageBubble({ role, content }: { role: string; content: string }) {
  const isUser = role === 'user';
  return (
    <div className={`whitespace-pre-wrap rounded px-3 py-2 text-sm prose prose-pre:whitespace-pre-wrap max-w-none ${isUser ? 'bg-blue-50 border border-blue-100 self-end' : 'bg-gray-100 border border-gray-200'}`}
         aria-label={role}>
      {content}
    </div>
  );
}
