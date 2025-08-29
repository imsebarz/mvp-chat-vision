import '../styles/globals.css';
import React from 'react';
import Link from 'next/link';
import ConversationsNav from '../components/ConversationsNav';

export const metadata = { title: 'Chat + Vision MVP' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex">
        <aside className="w-64 bg-white border-r border-gray-200 p-4 flex flex-col gap-4 overflow-y-auto">
          <div>
            <h1 className="text-lg font-semibold mb-3">MVP</h1>
            <nav className="flex flex-col gap-1 text-sm mb-4">
              <Link href="/chat" className="hover:bg-gray-100 px-2 py-1 rounded">Chat</Link>
              <Link href="/images" className="hover:bg-gray-100 px-2 py-1 rounded">Generar Imagen</Link>
            </nav>
            <ConversationsNav />
          </div>
          <div className="mt-auto text-xs text-gray-400">Local only</div>
        </aside>
        <main className="flex-1 max-h-screen overflow-hidden flex flex-col">{children}</main>
      </body>
    </html>
  );
}
