# How Cloudflare Works (Deep Dive)

This page explains what actually happens when a request goes through Cloudflare: DNS, Anycast, the reverse proxy, SSL, caching, security, Workers and Zero Trust.

## 1. Cloudflare is a reverse proxy

A **reverse proxy** is a server that stands in front of your origin and receives every request first. Users never talk to your server directly.

```mermaid
flowchart LR
    subgraph Without["Without Cloudflare"]
        U1["👤 User"] -->|"example.com → 54.20.30.40"| S1["🖥️ Origin<br/>IP exposed"]
    end
    subgraph With["With Cloudflare (proxied)"]
        U2["👤 User"] -->|"example.com → 104.21.x.x"| CF["☁️ Cloudflare"]
        CF -->|"forwards"| S2["🖥️ Origin<br/>IP hidden"]
    end
```

Because DNS returns **Cloudflare's IPs**, attackers can't see or hit your origin directly (as long as you don't leak its IP elsewhere and you firewall it to Cloudflare's IP ranges).

## 2. Orange cloud vs grey cloud

Each DNS record in Cloudflare has a **proxy status**:

| | 🟠 Proxied | ⚪ DNS only |
|---|---|---|
| DNS answer | Cloudflare's IP addresses | Your real origin IP |
| CDN caching | ✅ Yes | ❌ No |
| DDoS / WAF / bots | ✅ Yes | ❌ No |
| Free SSL at the edge | ✅ Yes | ❌ No (origin handles it) |
| Works for | HTTP/HTTPS (web) | Any protocol: mail, SSH, game servers, databases |
| Use for | `@`, `www`, `api`, `assets` | `MX`, `mail`, `ssh`, verification `TXT` |

## 3. Anycast: how users reach the nearest data center

Cloudflare uses **Anycast**: the **same IP address** is announced from every Cloudflare data center (330+ cities). Internet routing (BGP) automatically sends each user to the **closest** one.

```mermaid
flowchart TB
    IP["One IP: 104.21.5.10<br/>announced everywhere"]
    IP --- M["Mumbai DC"]
    IP --- F["Frankfurt DC"]
    IP --- N["New York DC"]
    IP --- S["Singapore DC"]
    U1["👤 User in Delhi"] -->|"nearest"| M
    U2["👤 User in Berlin"] -->|"nearest"| F
    U3["👤 User in Boston"] -->|"nearest"| N
```

Benefits:
- **Low latency** — users connect to a nearby city.
- **DDoS absorption** — attack traffic is spread across hundreds of data centers instead of hitting one place.
- **Automatic failover** — if a data center goes down, BGP routes users to the next nearest.

Every Cloudflare server runs **every service** (DNS, CDN, WAF, Workers), so there's no special "WAF data center".

## 4. The life of a request

```mermaid
sequenceDiagram
    participant U as User
    participant DNS as Cloudflare DNS
    participant E as Cloudflare edge (nearest city)
    participant O as Origin server
    U->>DNS: example.com?
    DNS-->>U: 104.21.5.10 (Anycast)
    U->>E: HTTPS GET /page (TLS ends here)
    Note over E: 1. DDoS protection<br/>2. Firewall / WAF / bot checks<br/>3. Rules (redirects, rewrites)<br/>4. Workers (if any)
    alt In cache (HIT)
        E-->>U: Response from cache
    else Not in cache (MISS)
        E->>O: Request to origin
        O-->>E: Response
        Note over E: Store in cache if cacheable
        E-->>U: Response
    end
```

Every response carries a `cf-ray` header (e.g. `8a1b2c3d4e5f6a7b-BOM`) — a unique request ID ending with the **airport code** of the data center that served it (`BOM` = Mumbai, `FRA` = Frankfurt).

## 5. SSL/TLS modes (very important)

There are **two connections**: user ↔ Cloudflare (edge) and Cloudflare ↔ origin. The SSL mode controls the second one.

```mermaid
flowchart LR
    U["👤 Browser"] -->|"① Always HTTPS<br/>(Cloudflare edge cert)"| CF["☁️ Cloudflare"]
    CF -->|"② Depends on SSL mode"| O["🖥️ Origin"]
```

| Mode | Cloudflare → origin | Certificate check | Use when |
|---|---|---|---|
| **Off** | HTTP | — | Never (no HTTPS at all) |
| **Flexible** | HTTP | — | Origin can't do HTTPS (e.g. S3 website endpoint). Not secure for private data |
| **Full** | HTTPS | Not validated (self-signed OK) | Origin has HTTPS but a self-signed cert |
| **Full (strict)** ✅ | HTTPS | Must be valid (public CA or Cloudflare **Origin CA**) | **Recommended** for all real sites |
| **Strict (SSL-only origin pull)** | Always HTTPS | Validated | Enterprise |

Tips:
- **Universal SSL** gives you a free edge certificate automatically.
- **Origin CA certificate** — a free certificate (valid up to 15 years) from Cloudflare that you install on your server; trusted only by Cloudflare, perfect for Full (strict).
- **Too many redirects** error = usually Flexible mode + origin forcing HTTPS. Switch to Full (strict).

## 6. Caching

| Concept | Details |
|---|---|
| Default | Caches static file types by extension (images, CSS, JS, fonts, PDFs…). **HTML is not cached by default** |
| Cache Rules | Make anything cacheable ("Eligible for cache"), set Edge TTL, bypass for `/admin`, etc. |
| Origin headers | Cloudflare respects `Cache-Control` from your origin (`max-age`, `s-maxage`, `no-store`, `private`) |
| Browser TTL | How long the visitor's browser keeps the file |
| Edge TTL | How long Cloudflare's edge keeps the file |
| Purge | Clear cache: everything, by URL (all plans), by tag/prefix/host (higher plans) |
| Tiered Cache | Edges ask a larger "upper tier" data center before your origin — fewer origin hits (free) |
| Cache Reserve | Long-term cache backed by R2, for rarely requested files (paid) |
| Development Mode | Temporarily bypass cache for 3 hours while you work on the site |

`cf-cache-status` response header values:

| Value | Meaning |
|---|---|
| `HIT` | Served from Cloudflare cache |
| `MISS` | Not in cache; fetched from origin (and maybe stored) |
| `EXPIRED` | Was cached but TTL ended; fetched again |
| `STALE` | Served an old copy because the origin failed or is being updated |
| `BYPASS` | Cache was skipped (rule, cookie or `no-cache` header) |
| `DYNAMIC` | Not cacheable by default (e.g. HTML); went to origin |
| `REVALIDATED` | Cached copy confirmed still valid by origin (304) |

## 7. Security layers

```mermaid
flowchart LR
    R["Incoming request"] --> D["DDoS protection<br/>(L3/L4/L7, automatic)"]
    D --> W["WAF<br/>managed + custom rules"]
    W --> B["Bot protection<br/>Bot Fight Mode / Turnstile"]
    B --> RL["Rate limiting"]
    RL --> OK["✅ Allowed to cache / origin"]
```

- **DDoS protection** — automatic and unmetered on every plan, for network (L3/L4) and HTTP (L7) attacks.
- **WAF (Web Application Firewall)** — blocks SQL injection, XSS and known exploits. **Custom rules** (free) let you block by country, IP, path, user agent…; **Managed rules** (Pro+) are maintained by Cloudflare.
- **Bot Fight Mode** (free) / **Bot Management** (Enterprise) — detects and challenges automated traffic.
- **Turnstile** — a free, privacy-friendly CAPTCHA replacement for your forms.
- **Rate limiting** — e.g. max 5 login attempts per minute per IP.
- **Under Attack Mode** — shows a browser check to every visitor during an active attack.
- **Challenges** — managed challenge, JS challenge, interactive challenge; used by rules to verify humans.

## 8. Rules engine

| Rule type | What it does | Example |
|---|---|---|
| **Redirect Rules** | Send visitors to another URL | `http://old.com/*` → `https://new.com/$1` |
| **Cache Rules** | Control what is cached and for how long | Cache `/blog/*` for 1 hour |
| **Configuration Rules** | Change settings for matching requests | SSL Flexible only for `assets.example.com` |
| **Origin Rules** | Change origin destination, port or Host header | Send `/api/*` to port 8080 |
| **Transform Rules** | Rewrite URLs or modify request/response headers | Add security headers |
| **WAF custom rules** | Block, challenge or allow requests | Block `/wp-admin` outside India |
| **Page Rules** (legacy) | Older all-in-one rules, being replaced by the above | — |

## 9. Developer platform

```mermaid
flowchart TB
    W["⚙️ Workers<br/>JavaScript/TypeScript/Python<br/>runs in 330+ cities"] --> KV["KV<br/>key-value"]
    W --> D1["D1<br/>SQLite database"]
    W --> R2["R2<br/>object storage, no egress fees"]
    W --> DO["Durable Objects<br/>stateful coordination"]
    W --> Q["Queues"]
    W --> AI["Workers AI"]
    P["📄 Pages<br/>static + full-stack sites from Git"] --> W
```

- **Workers** — serverless functions that run at the edge, in V8 isolates (not containers), so they start in milliseconds with **no cold starts**. Free: 100,000 requests/day.
- **Pages** — connect a GitHub repo; every push builds and deploys your site (React, Next.js, Astro…). Free plan available.
- **R2** — S3-compatible object storage with **no data transfer (egress) fees**.
- **KV / D1 / Durable Objects / Queues** — storage and coordination for Workers apps.

## 10. Zero Trust

Instead of a VPN, Cloudflare checks **who the user is** on every request.

```mermaid
flowchart LR
    E["👩‍💻 Employee"] -->|"login via Google / Okta / GitHub"| A["Cloudflare Access<br/>(identity check)"]
    A --> T["Cloudflare Tunnel"]
    T -->|"outbound-only connection<br/>(no open ports)"| APP["🔒 Internal app<br/>e.g. Grafana, Jenkins"]
```

- **Tunnel (`cloudflared`)** — a small agent on your server makes an **outbound** connection to Cloudflare, so you can publish an app **without a public IP or open firewall ports**.
- **Access** — puts a login page (SSO) in front of any app.
- **Gateway** — filters employees' internet traffic (DNS/HTTP filtering).
- **WARP** — the client app that routes a device's traffic through Cloudflare.
- Free for up to 50 users.

## 11. Common errors (5xx from Cloudflare)

| Error | Meaning | Usual fix |
|---|---|---|
| **520** | Origin returned an empty/unknown response | Check origin logs, crashes, header size |
| **521** | Origin refused the connection (web server down) | Start the web server; allow Cloudflare IPs in the firewall |
| **522** | Connection to origin timed out | Origin overloaded or firewall dropping Cloudflare IPs |
| **523** | Origin unreachable | Wrong DNS record / IP |
| **524** | Origin took longer than 100 seconds to respond | Speed up the request or move long jobs to background |
| **525** | SSL handshake with origin failed | Origin has no HTTPS on port 443 → fix origin or change SSL mode |
| **526** | Invalid SSL certificate on origin (Full strict) | Install a valid cert or a Cloudflare Origin CA cert |
| **1020** | Access denied by a firewall rule | Check WAF custom rules |

## Interview Questions

### What is Anycast and why does Cloudflare use it?

Anycast announces the same IP address from many locations; network routing sends each user to the nearest one. Cloudflare uses it for low latency, automatic failover and to spread DDoS attacks across its whole network.

### Explain Flexible vs Full (strict) SSL.

In Flexible, the browser-to-Cloudflare leg is HTTPS but Cloudflare-to-origin is plain HTTP. In Full (strict), both legs are HTTPS and Cloudflare validates the origin's certificate. Full (strict) is the secure choice.

### Why is my HTML not cached by Cloudflare?

By default Cloudflare only caches static file extensions. To cache HTML, create a Cache Rule marking those requests "Eligible for cache" (and make sure the origin doesn't send `no-store`/`private` or set cookies on them).

### What is Cloudflare Tunnel?

A way to expose a service through Cloudflare using an outbound-only connection from the `cloudflared` agent, so the server needs no public IP or inbound open ports.

### What is the difference between Workers and AWS Lambda?

Workers run in V8 isolates in every Cloudflare edge city with near-zero cold starts and are best for short, latency-sensitive logic. Lambda runs in containers in one AWS Region, supports longer runtimes and more languages, and integrates deeply with AWS services.

### What does a 522 error mean?

Cloudflare couldn't establish a connection to the origin in time — usually the server is down, overloaded, or its firewall is blocking Cloudflare's IP ranges.
