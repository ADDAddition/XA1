# XA1

iPhone-first personal AI agent team. Message bots like colleagues. They open native iOS apps, keep a desk running, and only ping you for approval.

## Product

- Marketing site: `/`, `/affiliate`, `/faq`, `/legal`, `/contact`
- iOS workspace (PWA): `/app`
- Local-first agent with optional `https://api.xa1.ai/agent`
- Apple Maps / Messages / Mail / Shortcuts URL schemes
- $4.50/mo Stripe checkout preserved from the live site

XA1 is independent. It is not affiliated with xAI, Grok, Tesla, SpaceX, or Apple.

## Develop

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) then `/app` on an iPhone (Share → Add to Home Screen).

## Environment

- `XA1_AGENT_API` — optional override for the remote agent endpoint
