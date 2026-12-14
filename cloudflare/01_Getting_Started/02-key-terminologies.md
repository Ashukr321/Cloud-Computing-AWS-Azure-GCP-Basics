# Cloudflare Key Terminologies

A glossary of the words you'll meet in the Cloudflare dashboard, docs and interviews, with the closest AWS term where one exists.

## Account and DNS

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Dashboard** | The web console at <https://dash.cloudflare.com> | AWS Management Console |
| **Account** | Holds your zones, members, billing and developer products | AWS account |
| **Zone** | A domain (e.g. `example.com`) added to Cloudflare with all its settings | Route 53 hosted zone |
| **Nameservers** | The two `*.ns.cloudflare.com` servers you set at your registrar to make Cloudflare your DNS | Route 53 NS records |
| **Full setup** | Cloudflare is the authoritative DNS (nameservers changed) — the normal setup | — |
| **Partial (CNAME) setup** | Keep your current DNS and CNAME only some hostnames to Cloudflare (Business+) | — |
| **Proxied (orange cloud) 🟠** | DNS record returns Cloudflare IPs; traffic goes through Cloudflare's CDN and security | CloudFront in front of origin |
| **DNS only (grey cloud) ⚪** | DNS record returns the real IP; Cloudflare only answers DNS | Plain Route 53 record |
| **CNAME flattening** | Lets you use a CNAME at the root (`example.com`) by resolving it to IPs | Route 53 Alias record |
| **DNSSEC** | Signs DNS answers so they can't be forged | Route 53 DNSSEC |
| **TTL (DNS)** | How long resolvers cache a DNS answer; proxied records use "Auto" (300 s) | TTL |
| **Registrar** | Cloudflare's domain registration service, sold at cost | Route 53 Domains |
| **1.1.1.1** | Cloudflare's free public DNS resolver for end users | — (like Google 8.8.8.8) |

## Network and edge

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Edge** | Cloudflare's servers close to users, in 330+ cities | CloudFront edge locations |
| **Data center / PoP / colo** | A Cloudflare location, named by airport code (`BOM`, `DEL`, `FRA`, `IAD`) | Edge location |
| **Anycast** | Same IP announced from every data center; routing picks the nearest | Global Accelerator (anycast IPs) |
| **Origin** | Your real server or bucket behind Cloudflare | Origin |
| **Reverse proxy** | A server in front of the origin that receives every request first | CloudFront / ALB |
| **Ray ID (`cf-ray`)** | Unique ID of each request, ending with the data center code; give it to support when debugging | CloudFront request ID |
| **`CF-Connecting-IP`** | Header carrying the visitor's real IP to your origin | `X-Forwarded-For` |
| **Argo Smart Routing** | Paid feature that routes origin traffic over the fastest Cloudflare paths | Global Accelerator |
| **Spectrum** | Proxies non-HTTP TCP/UDP traffic (games, SSH, mail) | Global Accelerator / NLB |
| **Load Balancing** | Health-checked traffic steering between multiple origins (paid add-on) | Route 53 health checks / ALB |
| **Magic Transit** | DDoS protection for whole IP ranges (enterprise networks) | Shield Advanced |

## SSL/TLS

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Edge certificate** | The certificate visitors see, served by Cloudflare | ACM certificate on CloudFront |
| **Universal SSL** | Free, automatic edge certificate for your zone | ACM (free) |
| **Advanced Certificate Manager** | Paid: custom hostnames, validity, cipher control | — |
| **Origin CA certificate** | Free cert from Cloudflare for your origin server, trusted only by Cloudflare | — |
| **SSL modes** | Off / **Flexible** / **Full** / **Full (strict)** — how Cloudflare connects to the origin | CloudFront origin protocol policy |
| **Always Use HTTPS** | Redirects all HTTP requests to HTTPS | Viewer protocol policy: redirect |
| **HSTS** | Tells browsers to always use HTTPS for your domain | Response headers policy |
| **Authenticated Origin Pulls (mTLS)** | Origin accepts only requests carrying Cloudflare's client certificate | — |
| **Minimum TLS version** | Oldest TLS version visitors may use (set TLS 1.2+) | Security policy |

## Caching and performance

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Cache** | Copies of your files stored at the edge | CloudFront cache |
| **Cache Rules** | Rules that decide what is cached and for how long | Cache behaviors / cache policies |
| **Edge Cache TTL** | How long Cloudflare keeps a file | Default/Max TTL |
| **Browser Cache TTL** | How long the visitor's browser keeps a file | `Cache-Control` max-age |
| **`cf-cache-status`** | Header: `HIT`, `MISS`, `EXPIRED`, `BYPASS`, `DYNAMIC`… | `x-cache: Hit from cloudfront` |
| **Purge** | Remove files from cache (all, by URL, by tag/prefix) | Invalidation |
| **Tiered Cache** | Edges check a bigger upper-tier data center before the origin | Regional edge cache / Origin Shield |
| **Cache Reserve** | Persistent cache stored in R2 for long-tail files | — |
| **Development Mode** | Bypasses cache for 3 hours while you edit the site | — |
| **Always Online** | Serves a cached copy if the origin is down | Custom error pages / stale content |
| **Polish / Images** | Image compression, resizing and WebP/AVIF conversion | — |
| **Early Hints / HTTP/3 / Brotli** | Performance features for faster page loads | HTTP/3, compression on CloudFront |

## Security

| Term | Meaning | AWS equivalent |
|---|---|---|
| **DDoS protection** | Automatic, unmetered protection against flood attacks | AWS Shield |
| **WAF** | Web Application Firewall: blocks SQLi, XSS, exploits | AWS WAF |
| **Custom rules** | Your own firewall rules (block by country, IP, path…) | WAF custom rules |
| **Managed rules** | Rule sets maintained by Cloudflare (Pro+) | AWS Managed Rules |
| **Rate limiting** | Limit requests per IP per time window | WAF rate-based rule |
| **Bot Fight Mode** | Free challenge for known bad bots | WAF Bot Control |
| **Turnstile** | Free CAPTCHA alternative for forms | WAF CAPTCHA |
| **Challenge** | A check to prove the visitor is human (managed / JS / interactive) | WAF CAPTCHA / challenge action |
| **Under Attack Mode** | Challenges every visitor during an attack | — |
| **IP Access Rules** | Allow/block/challenge specific IPs, ranges, countries | WAF IP sets |
| **Security Level** | How aggressively suspicious visitors are challenged | — |
| **Security Events** | Log of requests blocked or challenged | WAF logs |

## Rules

| Term | Meaning |
|---|---|
| **Redirect Rules** | URL redirects (single or bulk) |
| **Configuration Rules** | Change zone settings (SSL mode, security level…) for matching requests |
| **Origin Rules** | Change the origin host, port or Host header |
| **Transform Rules** | Rewrite URLs or add/remove request/response headers |
| **Page Rules** | Legacy all-in-one rules, being replaced by the rules above |
| **Expression / Ruleset engine** | The filter language rules use, e.g. `http.host eq "example.com" and ip.geoip.country ne "IN"` |

## Developer platform

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Workers** | Serverless functions running at every edge city, no cold starts | Lambda / Lambda@Edge / CloudFront Functions |
| **Wrangler** | CLI to build and deploy Workers, Pages, R2… | SAM CLI / Amplify CLI |
| **Pages** | Git-connected static and full-stack site hosting | Amplify Hosting |
| **R2** | S3-compatible object storage with zero egress fees | S3 |
| **KV** | Global key-value store, eventually consistent | DynamoDB (simple use) / ElastiCache |
| **D1** | Serverless SQLite database | Aurora Serverless / RDS |
| **Durable Objects** | Stateful single-instance objects for coordination (chat rooms, counters) | — |
| **Queues** | Message queues for Workers | SQS |
| **Workers AI** | Run AI models on Cloudflare GPUs | Bedrock |
| **Stream** | Video upload, encoding and delivery | MediaConvert + CloudFront |
| **Hyperdrive** | Speeds up connections from Workers to your existing database | RDS Proxy |

## Zero Trust

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Zero Trust** | Verify identity on every request instead of trusting a network | — |
| **Access** | SSO login in front of internal apps | Verified Access |
| **Tunnel (`cloudflared`)** | Outbound-only connector that publishes a server without open ports | Systems Manager Session Manager / PrivateLink |
| **Gateway** | Secure web gateway: DNS/HTTP filtering for employees | Route 53 Resolver DNS Firewall |
| **WARP** | Device client that routes traffic through Cloudflare | Client VPN |
| **SASE** | Secure Access Service Edge: networking + security delivered from the edge | — |

## Error codes

| Code | Meaning |
|---|---|
| **520** | Origin sent an unknown/empty response |
| **521** | Origin web server is down / refused connection |
| **522** | Connection to origin timed out |
| **523** | Origin is unreachable |
| **524** | Origin took more than 100 seconds |
| **525** | SSL handshake with origin failed |
| **526** | Origin SSL certificate invalid (Full strict) |
| **1020** | Blocked by a firewall rule |

## Interview Questions

### What is a zone?

A domain added to Cloudflare, with its DNS records and all its settings.

### What is a Ray ID?

A unique ID Cloudflare assigns to every request (in the `cf-ray` header). It ends with the airport code of the data center that handled it and is used to trace requests in logs and support tickets.

### How does your origin get the visitor's real IP behind Cloudflare?

From the `CF-Connecting-IP` header (also `X-Forwarded-For`). Configure your web server (e.g. Nginx `real_ip_header CF-Connecting-IP`) to trust it from Cloudflare's IP ranges.

### What is the AWS equivalent of Cloudflare R2 and Workers?

R2 ≈ Amazon S3 (but without egress fees); Workers ≈ Lambda@Edge / CloudFront Functions (and Lambda for general serverless).
