# Cloudflare

**Cloudflare** is a global network that sits **in front of your website or app** and makes it faster, safer and more reliable. It started in 2010 as a CDN and DDoS-protection service and is now a full edge-cloud platform: DNS, CDN, security (WAF, bot and DDoS protection), serverless code (**Workers**), storage (**R2**), static hosting (**Pages**) and Zero Trust networking.

Unlike AWS, Azure or GCP, you usually **don't move your servers to Cloudflare**. Your app stays where it is (AWS, DigitalOcean, your own server), and Cloudflare acts as a **reverse proxy** between users and that server.

Start with [Create a Cloudflare account](./01_Getting_Started/00-create-a-cloudflare-account.md), then [Add your domain to Cloudflare](./01_Getting_Started/01-add-your-domain-to-cloudflare.md), then go deep with [How Cloudflare works](./01_Getting_Started/02-how-cloudflare-works.md). For every term you'll meet (zone, proxied, Ray ID, SSL modes, 52x errors…), see [Cloudflare key terminologies](./01_Getting_Started/03-key-terminologies.md). To put Cloudflare in front of an S3 bucket, see [S3 + Cloudflare CDN](./01_Getting_Started/04-s3-with-cloudflare-cdn.md).

```mermaid
flowchart LR
    U["👤 Users<br/>worldwide"] --> CF["☁️ Cloudflare edge<br/>330+ cities<br/>DNS · CDN · WAF · DDoS · Workers"]
    CF -->|"only clean, uncached requests"| O["🖥️ Your origin<br/>AWS / DigitalOcean / VPS / S3"]
    BOT["🤖 Attackers / bad bots"] -.->|"blocked at the edge"| CF
```

## What Cloudflare offers

| Area | Main Cloudflare products |
|---|---|
| DNS | Authoritative DNS (free, one of the fastest), DNSSEC, **Registrar** (domains at cost price), public resolver **1.1.1.1** |
| Performance | CDN and caching, Tiered Cache, Argo Smart Routing, image optimization (Polish, Images), HTTP/3, Brotli |
| Security | DDoS protection (unmetered), WAF, Bot Fight Mode / Bot Management, Rate Limiting, **Turnstile** (CAPTCHA alternative), SSL/TLS certificates |
| Developer platform | **Workers** (serverless at the edge), **Pages** (static and full-stack hosting), **R2** (S3-compatible storage, no egress fees), KV, D1 (SQL), Durable Objects, Queues, Workers AI |
| Media | **Stream** (video hosting and delivery), **Images** |
| Zero Trust (SASE) | **Access** (login in front of internal apps), **Tunnel** (`cloudflared`, expose a server without opening ports), **Gateway** (secure web gateway), **WARP** client |
| Network services | Load Balancing, Spectrum (non-HTTP traffic), Magic Transit (protect whole IP ranges), Email Routing |

## Plans

| Plan | Price (approx.) | Good for |
|---|---|---|
| **Free** | $0 | Personal sites, portfolios, blogs, learning. Unmetered CDN bandwidth and DDoS protection, free SSL and DNS |
| **Pro** | ~$20/month (yearly) | Professional sites: managed WAF rules, image optimization |
| **Business** | ~$200/month (yearly) | Online stores: 100% uptime SLA, custom certificates, priority support |
| **Enterprise** | Custom | Large companies: dedicated support, advanced features |

Developer products (Workers, R2, Stream…) are billed separately and most have a free tier. Check [cloudflare.com/plans](https://www.cloudflare.com/plans/) for current prices.

## Cloudflare vs AWS

| Topic | AWS | Cloudflare |
|---|---|---|
| What it is | Full cloud: run servers, databases, everything | Edge network in front of your app, plus edge compute and storage |
| DNS | Route 53 ($0.50/zone/month + queries) | DNS (free) |
| CDN | CloudFront (per-GB pricing after 1 TB free) | CDN (unmetered bandwidth on all plans) |
| DDoS | Shield Standard free, Shield Advanced $3,000/month | Unmetered DDoS protection on all plans |
| WAF | AWS WAF (per rule + per request) | WAF (managed rules from Pro plan) |
| Serverless | Lambda (runs in one Region) | Workers (runs in every edge city, no cold starts) |
| Object storage | S3 (pays for data out) | R2 (S3 API, **zero egress fees**) |
| Static hosting | S3 + CloudFront, Amplify | Pages |
| Domain registration | Route 53 Domains | Registrar (at-cost, no markup) |
| Private access to internal apps | Client VPN, Verified Access | Zero Trust Access + Tunnel |

**In short:** Cloudflare doesn't replace AWS for running your backend; it's the **front door**. Many teams run their app on AWS/DigitalOcean and put Cloudflare in front for DNS, CDN and security.

## Interview Questions

### What is Cloudflare?

A global edge network that acts as a reverse proxy in front of websites and apps, providing DNS, CDN caching, DDoS protection, a web application firewall, SSL, and a serverless developer platform (Workers, R2, Pages).

### How does Cloudflare protect a website?

When a DNS record is **proxied** (orange cloud), the domain resolves to Cloudflare's IPs instead of the origin's. All traffic hits Cloudflare first, where DDoS attacks, bad bots and malicious requests are filtered out. The origin's real IP stays hidden.

### What is the difference between Cloudflare and CloudFront?

Both are CDNs. CloudFront is AWS's CDN and is billed per GB after the free tier. Cloudflare is provider-neutral, has a free plan with unmetered bandwidth, and bundles DNS, WAF and DDoS protection in one dashboard.

### Do you need to move your hosting to use Cloudflare?

No. You only change your domain's **nameservers** to Cloudflare. Your server stays where it is.
