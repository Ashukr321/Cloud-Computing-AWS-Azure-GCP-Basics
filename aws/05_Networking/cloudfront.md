# Amazon CloudFront

**Amazon CloudFront** is AWS's **CDN (Content Delivery Network)**. It caches your content (HTML, JS, CSS, images, videos, API responses) in **600+ edge locations** worldwide, so users download it from a server near them instead of from your origin far away.

> Without a CDN, a user in Mumbai fetching a site hosted in `us-east-1` waits ~250 ms per round trip. With CloudFront, the file comes from the Mumbai edge in ~10–20 ms.

```mermaid
flowchart LR
    subgraph Users
        U1["👤 India"]
        U2["👤 Europe"]
        U3["👤 USA"]
    end
    U1 --> E1["Edge<br/>Mumbai"]
    U2 --> E2["Edge<br/>Frankfurt"]
    U3 --> E3["Edge<br/>Virginia"]
    E1 -->|"cache miss only"| O["🪣 Origin<br/>S3 / ALB / EC2"]
    E2 -->|"cache miss only"| O
    E3 -->|"cache miss only"| O
```

## CDN fundamentals

### What is a CDN?

A **Content Delivery Network** is a large group of servers spread across the world that keep **copies** of your content close to users. Instead of every user travelling to one server (the **origin**), each user is served by the **nearest copy**.

> Analogy: one central warehouse (origin) vs. local shops in every city (edge servers). The shops stock popular items, so customers don't travel to the warehouse.

Popular CDNs: **Amazon CloudFront**, Cloudflare, Akamai, Fastly, Azure Front Door / Azure CDN, Google Cloud CDN.

### Without vs. with a CDN

```mermaid
flowchart LR
    subgraph NO["❌ Without CDN"]
        direction LR
        A1["👤 Tokyo"] -->|"~180 ms"| OA["Origin<br/>Virginia"]
        A2["👤 Sydney"] -->|"~220 ms"| OA
        A3["👤 London"] -->|"~80 ms"| OA
    end
    subgraph YES["✅ With CDN"]
        direction LR
        B1["👤 Tokyo"] -->|"~10 ms"| EB1["Edge Tokyo"]
        B2["👤 Sydney"] -->|"~10 ms"| EB2["Edge Sydney"]
        B3["👤 London"] -->|"~10 ms"| EB3["Edge London"]
        EB1 -.->|"only on miss"| OB["Origin<br/>Virginia"]
        EB2 -.-> OB
        EB3 -.-> OB
    end
```

### Core building blocks

| Term | What it is |
|---|---|
| **Origin server** | The source of truth: S3 bucket, web server, load balancer, API |
| **Edge server** | A CDN cache server close to users; answers requests from its cache |
| **PoP (Point of Presence)** | A physical CDN site in a city, holding many edge servers |
| **Edge location** | AWS's name for a PoP (CloudFront has 600+ in 100+ cities) |
| **Regional edge cache** | A larger mid-tier cache that sits between many edges and the origin |
| **Origin Shield** | An optional extra cache layer in one Region, so the origin sees even fewer requests |
| **Cache hit** | The edge already has the file → served instantly |
| **Cache miss** | The edge doesn't have it → fetches from the next tier/origin, then stores it |
| **Cache hit ratio** | % of requests served from cache. Higher = faster site, cheaper origin (aim for 90%+ on static sites) |
| **TTL (Time To Live)** | How long a cached copy is considered fresh |
| **Cache key** | What makes two requests "the same file": URL path, and optionally query string, headers, cookies |
| **Invalidation / purge** | Deleting cached copies before their TTL ends |

### Cache tiers (how CloudFront is layered)

```mermaid
flowchart TB
    U["👤 Users"] --> E1["Edge location<br/>(PoP, many per country)"]
    U --> E2["Edge location"]
    U --> E3["Edge location"]
    E1 --> REC["Regional edge cache<br/>(bigger, fewer)"]
    E2 --> REC
    E3 --> REC
    REC --> OS["Origin Shield<br/>(optional, one Region)"]
    OS --> O["Origin<br/>S3 / ALB / EC2"]
```

Each layer only asks the next one on a **miss**, so a file requested a million times worldwide may hit the origin just a handful of times.

### How users reach the nearest edge

1. The user's browser asks DNS for `example.com`.
2. The CDN's DNS answers with the IP of the **closest / fastest edge** (based on the user's location and live network latency). Some CDNs use **Anycast**, where many edges share one IP and internet routing picks the nearest.
3. The browser connects to that edge — the TLS (HTTPS) handshake also happens there, close to the user, which saves extra time.

### What should (and shouldn't) be cached

| Content | Cache? | Typical TTL |
|---|---|---|
| Images, fonts, videos | ✅ Yes | Days to 1 year |
| JS/CSS with hashed names (`app.3f9c.js`) | ✅ Yes | 1 year (`immutable`) |
| `index.html` | ⚠️ Short | 0–5 minutes |
| Public API responses (product list) | ⚠️ Short | Seconds to minutes |
| User-specific data (cart, profile), login, POST | ❌ No | 0 — pass through to origin |

The origin controls caching with HTTP headers:

```http
Cache-Control: public, max-age=31536000, immutable   # cache 1 year
Cache-Control: no-cache                              # revalidate every time
Cache-Control: no-store                              # never cache (private data)
```

Even when not cached, dynamic requests still get faster through a CDN: the edge keeps **warm, persistent connections** to the origin over the provider's private backbone network instead of the public internet.

### Edge computing

Modern CDNs can also **run code at the edge**, before a request reaches the origin:

- **CloudFront Functions** — tiny, very fast JavaScript: URL rewrites, redirects, adding security headers.
- **Lambda@Edge** — fuller Node.js/Python: auth checks, A/B testing, image resizing, per-country content.

## Why use CloudFront?

- **Speed** — content served from the nearest edge; lower latency.
- **Less load and cost on the origin** — most requests never reach S3/EC2; data transfer from CloudFront is cheaper than from S3 directly.
- **HTTPS on your own domain** — free certificate from ACM.
- **Security** — keep the S3 bucket **private** (OAC), built-in DDoS protection (AWS Shield Standard), optional AWS WAF.
- **Global** — one distribution, worldwide; not tied to a Region.

## Key terms

| Term | Meaning |
|---|---|
| **Distribution** | Your CloudFront setup; gets a domain like `d111abcdef8.cloudfront.net` |
| **Origin** | Where the real content lives: S3 bucket, ALB, EC2, API Gateway, any HTTP server |
| **Edge location** | AWS data center that caches and serves content near users |
| **Regional edge cache** | Bigger mid-tier cache between edges and origin |
| **Cache behavior** | Rules per URL path (`/images/*`, `/api/*`): which origin, caching, allowed methods |
| **TTL** | How long an object stays cached (default 24 h) |
| **Invalidation** | Force-remove cached files before TTL expires (e.g. after a deploy) |
| **OAC** (Origin Access Control) | Lets only CloudFront read a private S3 bucket |

## How a request flows

```mermaid
sequenceDiagram
    participant U as User
    participant DNS as Route 53
    participant E as CloudFront Edge
    participant O as Origin (S3)
    U->>DNS: example.com?
    DNS-->>U: Nearest edge IP (Alias → d111.cloudfront.net)
    U->>E: GET /index.html
    alt Cache HIT
        E-->>U: index.html (fast, from edge)
    else Cache MISS
        E->>O: GET /index.html
        O-->>E: index.html
        Note over E: Store in cache for TTL
        E-->>U: index.html
    end
```

## Classic architecture: S3 + CloudFront + Route 53

The production way to host a static site or React/Vue/Angular build (an upgrade of [Static Website Hosting on S3](../04_Storage/static-website-hosting-on-s3.md)):

```mermaid
flowchart LR
    U["👤 User"] -->|"https://example.com"| R53["Route 53<br/>Alias record"]
    R53 --> CF["CloudFront<br/>+ ACM certificate<br/>+ WAF (optional)"]
    CF -->|"OAC (signed)"| S3["🔒 Private S3 bucket<br/>index.html, JS, CSS"]
    CF -->|"/api/*"| ALB["ALB → EC2 / Lambda"]
```

| | S3 website hosting alone | S3 + CloudFront |
|---|---|---|
| HTTPS on custom domain | ❌ No | ✅ Yes (ACM) |
| Bucket must be public | Yes | No (private + OAC) |
| Global speed | One Region | 600+ edges |
| DDoS / WAF | No | Shield Standard, optional WAF |
| Cost at scale | Higher transfer cost | Lower, with free tier |

## Create a distribution for an S3 site (Console)

1. Upload your site files to an S3 bucket (keep **Block all public access ON**).
2. Open **CloudFront** → **Create distribution**.
3. **Origin domain** → pick your S3 bucket (use the bucket endpoint, not the website endpoint).
4. **Origin access** → **Origin access control settings (recommended)** → **Create new OAC**.
5. **Viewer protocol policy** → **Redirect HTTP to HTTPS**.
6. **Default root object** → `index.html`.
7. (Custom domain) **Alternate domain name**: `example.com` → choose an **ACM certificate** — it must be in **us-east-1**.
8. **Create distribution**, then click **Copy policy** in the banner and paste it into the S3 bucket's **Bucket policy**.
9. Wait for status **Deployed** (a few minutes) and open the `xxxx.cloudfront.net` URL.
10. In **Route 53**, create an **A record → Alias → CloudFront distribution** for your domain.

> React/SPA tip: add **Custom error responses** for 403 and 404 → `/index.html` with code 200, so client-side routes like `/about` work on refresh.

## Useful AWS CLI commands

```bash
# List distributions
aws cloudfront list-distributions --query "DistributionList.Items[].{Id:Id,Domain:DomainName}"

# Deploy a new build
aws s3 sync ./build s3://my-site-bucket --delete

# Clear the cache after deploy (first 1,000 paths/month free)
aws cloudfront create-invalidation --distribution-id E1ABCDEF2GHIJK --paths "/*"
```

## Pricing (quick view)

- **Always-free tier:** 1 TB data transfer out + 10 million requests per month.
- After that, pay per GB transferred and per 10,000 requests (varies by region).
- Data from S3/EC2 **to** CloudFront is free.
- Invalidations: first 1,000 paths/month free.

## Common use cases

- Static websites and SPAs (S3 + CloudFront).
- Images, videos and downloads for apps.
- Speeding up and protecting dynamic APIs (ALB/API Gateway origin, caching disabled or short TTL).
- Video streaming (HLS/DASH).
- Edge logic with **CloudFront Functions** / **Lambda@Edge** (redirects, headers, auth checks).

## Interview quick answers

- **What is a CDN?** A worldwide network of cache servers that serve content from a location near the user, reducing latency and origin load.
- **Edge server vs origin server?** The origin holds the original content; edge servers hold cached copies close to users and only ask the origin on a cache miss.
- **What is a PoP?** A Point of Presence — a physical CDN data center in a city containing edge servers.
- **What is cache hit ratio?** The share of requests answered from cache; higher means faster responses and lower origin cost.
- **What is CloudFront?** AWS's CDN: it caches content at edge locations close to users for lower latency.
- **What is an origin?** The source of the content — S3, ALB, EC2, API Gateway or any HTTP server.
- **How do you keep the S3 bucket private?** Use Origin Access Control (OAC) and a bucket policy that only allows CloudFront.
- **Why must the ACM certificate be in us-east-1?** CloudFront is a global service and only reads certificates from us-east-1.
- **Users see old files after a deploy — fix?** Create an invalidation (`/*`) or use versioned file names (`app.3f9c.js`).
- **CloudFront vs S3 Transfer Acceleration?** CloudFront speeds up downloads to users; Transfer Acceleration speeds up uploads into S3.
