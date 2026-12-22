# XA1

iPhone-first personal AI agent team. Message bots like colleagues. They open native iOS apps, keep a desk running, and only ping you for approval.

## Product

- Marketing site: `/`, `/affiliate`, `/faq`, `/legal`, `/contact`
- iOS workspace (PWA): `/app`
- Free decentralized desks: WebRTC mesh, `.rdp` file to your own PC, or `cloudflared` quick tunnel
- Local-first agent with optional `https://api.xa1.ai/agent`
- Apple Maps / Messages / Mail / Shortcuts URL schemes
- $4.50/mo Stripe checkout preserved from the live site

XA1 is independent. It is not affiliated with xAI, Grok, Tesla, SpaceX, or Apple.

## Why xa1.ai still shows the old site

The production hostname is Cloudflare-proxied, but **the `xa1.ai` DNS zone is not in the same Cloudflare account** as the existing Pages project `xa1-ai` (`https://xa1-ai-82h.pages.dev`). Merging this repo does not change the live origin until you deploy Pages and CNAME the domain.

```bash
npx wrangler pages deploy --project-name xa1-ai
```

Then in the account that owns `xa1.ai`, add:

```
CNAME  xa1.ai  xa1-ai-82h.pages.dev
```

## Decentralized RDP (free)

In `/app` → Bureau, or tell the agent `crée un rdp`:

1. **Mesh** — host your screen over WebRTC (`stun:stun.cloudflare.com:3478`). No VPS.
2. **`.rdp`** — standard MSTSC file to *your* Windows PC (`127.0.0.1:3389` or a LAN IP).
3. **Tunnel** — `cloudflared tunnel --url http://127.0.0.1:6080` (free TryCloudflare HTTP tunnel).

The agent and the user share the same desk code. Nobody rents a cloud desktop.

## Develop

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) then `/app` on an iPhone (Share → Add to Home Screen).

## Environment

- `XA1_AGENT_API` — optional override for the remote agent endpoint
