# Chat + Vision + Image Generation (Local MVP)

Local-only Next.js (App Router) app providing:

- Streaming chat (SSE) with OpenAI Responses API
- Vision: upload local images, send as multimodal input (bytes, not public URL)
- Image generation via OpenAI Images API
- SQLite persistence (Prisma) for conversations & messages

## Stack

Next.js 14 + TypeScript + Tailwind + Prisma (SQLite) + OpenAI SDK.

## Env

Copy `.env.example` to `.env` and set OPENAI_API_KEY.

## DB

Run initial migration:

```
npm install
npx prisma migrate dev --name init
```

## Dev

```
npm run dev
```

Visit http://localhost:3000/chat

## API Contracts

1. POST /api/chat/stream (SSE)
Body: { conversationId?, messages: [{role, content}], model?, temperature?, maxTokens? }
Events: data: { delta? , conversationId? , done? }
End: data: [DONE]

2. POST /api/upload (multipart/form-data)
Returns: { uploadId }

3. POST /api/chat/with-image
Body: { message, uploadId, conversationId?, model? }
Returns: { conversationId, answer }

4. POST /api/images/generate
Body: { prompt, size?, n?, background? }
Returns: { images: [{ id, dataUrl }] }

## Notes

- Uploaded files stored under /tmp/app-uploads and deleted after use.
- Simple in-memory rate limit & content policy placeholder.
- Never expose OPENAI_API_KEY to client; all calls server-side.

## Next Steps / Enhancements

- Proper moderation endpoint integration
- Better error UI & retries
- Conversation list management (list / rename / delete endpoints & UI)
- Streaming for vision responses
- Downscale large images client-side before upload
