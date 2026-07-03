# Kalpa — Your Kapruka AI Shopping Guide 🌳

Kalpa is a next-generation AI shopping assistant built for Kapruka.com. It allows users to find, compare, and order gifts, cakes, and flowers anywhere in Sri Lanka through a natural, real-time conversation.

## 🚀 Features

- **AI Shopping Guide:** Powered by Groq (Llama 3.3) for fast, natural responses.
- **Real-time MCP Tools:** Directly connected to Kapruka's product catalog, search, and delivery engines.
- **Visual Richness:** Custom components for product carousels, side-by-side comparisons, and order tracking.
- **Multilingual Support:** Converses naturally in English, Sinhala, and Tamil (including Tanglish mix).
- **Voice Input:** Native Web Speech API integration for hands-free shopping.
- **Persistent Sessions:** Your cart and chat history survive page refreshes via `sessionStorage`.
- **Security First:** Robust input sanitization, rate limiting, and off-topic guards.

## 🛠️ Tech Stack

- **Framework:** Next.js 16 (App Router)
- **AI Integration:** Vercel AI SDK v6
- **LLM Provider:** Groq (openai/gpt-oss-120b)
- **Tooling:** Model Context Protocol (MCP)
- **State:** Zustand
- **UI:** Radix UI + Tailwind CSS

## 🏁 Getting Started

### 1. Prerequisites

- [Bun](https://bun.sh/) (preferred) or Node.js
- A Groq API Key ([Get one here](https://console.groq.com/))

### 2. Environment Setup

Create an `.env.local` file in `apps/kapruka-agent/`:

```bash
GROQ_API_KEY=gsk_your_key_here
KAPRUKA_MCP_URL=https://mcp.kapruka.com/mcp
```

### 3. Installation & Run

```bash
# Install dependencies
bun install

# Start development server
cd apps/kapruka-agent
bun run dev
```

Open [http://localhost:4137](http://localhost:4137) to start shopping with Kalpa!

## 🧪 Testing

The project includes unit tests for security and session logic:

```bash
# Run all tests
bun run test

# Run specific package tests
cd packages/security && bun test
```

---

Built for the Kapruka Agent Challenge 2026.
🌳 Kalpa — helping your wishes blossom.
