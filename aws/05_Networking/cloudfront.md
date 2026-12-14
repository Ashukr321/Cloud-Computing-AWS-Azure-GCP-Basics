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

## Pricing

CloudFront has **two ways to pay**. You can choose per distribution and mix them.

```mermaid
flowchart TB
    P["CloudFront pricing"] --> PAYG["💳 Pay-as-you-go<br/>pay per GB + per request"]
    P --> FLAT["📦 Flat-rate plan<br/>fixed monthly price, no overages"]
    PAYG --> F1["Always-free tier<br/>1 TB + 10M requests / month"]
    FLAT --> F2["Free · Pro · Business · Premium<br/>bundles WAF, DDoS, Route 53, S3 credits"]
```

### 1. Pay-as-you-go (classic)

**Always free, every month:** 1 TB data transfer out, 10 million HTTP/HTTPS requests, 2 million CloudFront Functions invocations.

Beyond that you pay for **data transfer out to users** (cheaper per GB as volume grows) and **requests**. Approximate on-demand rates:

| Data transfer out (per month) | US / Europe | India |
|---|---|---|
| First 10 TB | $0.085 / GB | $0.109 / GB |
| Next 40 TB | $0.080 / GB | $0.085 / GB |
| Next 100 TB | $0.060 / GB | $0.082 / GB |
| Over 150 TB | $0.040 → $0.020 / GB (tiered) | lower tiers apply |

| Other charges | Price |
|---|---|
| HTTPS requests (US/Europe) | ~$0.010 per 10,000 |
| HTTP requests (US/Europe) | ~$0.0075 per 10,000 |
| Data from AWS origins (S3, EC2, ALB) **to** CloudFront | **Free** |
| Invalidations | First 1,000 paths/month free, then $0.005 per path |
| CloudFront Functions | $0.10 per 1 million invocations |
| Lambda@Edge | $0.60 per 1 million requests + compute time |
| Origin Shield | ~$0.0075–0.009 per 10,000 requests reaching it |
| Custom SSL certificate (SNI, ACM) | **Free** |
| Dedicated-IP SSL (legacy clients) | $600 / month |

Exact rates differ by region (Japan, South America, Australia cost more); see the [official pricing page](https://aws.amazon.com/cloudfront/pricing/).

**Worked example** (US/Europe, one month): 3 TB out + 20 million HTTPS requests

| Item | Calculation | Cost |
|---|---|---|
| Data transfer | (3,000 GB − 1,000 GB free) × $0.085 | $170.00 |
| Requests | (20M − 10M free) ÷ 10,000 × $0.010 | $10.00 |
| **Total** | | **≈ $180 / month** |

A small portfolio or student site (under 1 TB and 10M requests) costs **$0**.

### 2. Flat-rate plans (newer)

One fixed monthly price that bundles CloudFront with **AWS WAF, DDoS protection, Route 53 DNS, CloudWatch Logs and S3 storage credits**, with **no overage charges** even during traffic spikes or attacks.

| Plan | Price / month | Included requests | Included data transfer | Good for |
|---|---|---|---|---|
| **Free** | $0 | 1 million | 100 GB | Hobby / learning projects |
| **Pro** | $15 | 10 million | 50 TB | Small businesses, blogs, portfolios |
| **Business** | $200 | 125 million | 50 TB | Growing apps, e-commerce |
| **Premium** | from $1,000 | 500 million+ | 50 TB+ (configurable up to 600 TB) | High-traffic, mission-critical sites |

Source: [CloudFront flat-rate pricing plans (AWS docs)](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html). Going over the allowance never adds charges; check the docs for what happens to traffic in that case.

### Which should you pick?

- **Learning / tiny site** → Pay-as-you-go (stays inside the free tier) or the Free plan.
- **Predictable budget, want WAF + DDoS included** → Pro or Business flat-rate.
- **Very high or very variable traffic, custom contracts** → Pay-as-you-go, optionally with a CloudFront Security Savings Bundle or private pricing.

### Cost-saving tips

- Raise the **cache hit ratio** (long TTLs for static files, versioned file names) — fewer origin fetches.
- Use **versioned file names** instead of `/*` invalidations on every deploy.
- Enable **compression** (Gzip/Brotli) — fewer GB transferred.
- Use **Price Class 100/200** to skip the most expensive edge regions if your users aren't there.
- Set an **AWS Budget alert** so a traffic spike doesn't surprise you.

## Alternatives to CloudFront

| CDN | Free plan | Paid pricing (approx.) | Edge locations | Best for |
|---|---|---|---|---|
| **Amazon CloudFront** | 1 TB + 10M req/month, or $0 flat plan | ~$0.085/GB, or flat $15–$1,000+/month | 600+ PoPs | Apps already on AWS (S3, ALB, Lambda) |
| **Cloudflare** | Yes, **unlimited bandwidth** | Flat plans: Pro ~$20–25, Business ~$200–250/month | 330+ cities | Any site; best free tier, DNS + security in one |
| **Azure Front Door / Azure CDN** | No | Standard ~$35/month base + per-GB | 190+ PoPs | Apps on Microsoft Azure |
| **Google Cloud CDN** | No | ~$0.02–0.08/GB + cache-fill fees | 100+ locations | Apps on Google Cloud (with a load balancer) |
| **Fastly** | Free trial credit | Usage-based, ~$0.12/GB, minimums for contracts | 90+ PoPs | Instant purge, programmable edge (VCL / Compute) |
| **Akamai** | No | Enterprise contracts | 4,000+ PoPs | Large enterprises, media, banking |
| **Bunny.net** | 14-day trial | ~$0.01–0.06/GB, pay-as-you-go | 120+ PoPs | Cheapest simple CDN for images and video |
| **Vercel / Netlify (built-in CDN)** | Yes, hobby tier | Included in platform plans | Global | Frontend frameworks (Next.js, React) without managing a CDN |

```mermaid
flowchart TB
    Q{"Where is your app hosted?"} -->|"AWS"| CF["Amazon CloudFront"]
    Q -->|"Azure"| AZ["Azure Front Door"]
    Q -->|"Google Cloud"| GC["Google Cloud CDN"]
    Q -->|"Anywhere / small budget"| CL["Cloudflare (free plan)"]
    Q -->|"Next.js / static frontend"| VN["Vercel / Netlify"]
    Q -->|"Heavy video / image traffic, low cost"| BN["Bunny.net"]
    Q -->|"Huge enterprise scale"| AK["Akamai / Fastly"]
```

**Rule of thumb:** use the CDN of the cloud your app already runs on — transfer from origin to CDN is usually free inside the same provider, and setup (certificates, IAM, logs) is simpler. Use **Cloudflare** when you want the best free tier or a provider-neutral CDN.

> Third-party prices change often; check each provider's pricing page before deciding.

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
- **How is CloudFront billed?** Pay-as-you-go (per GB out + per 10,000 requests, 1 TB + 10M requests free monthly) or a flat-rate monthly plan with no overages.
- **Is S3 → CloudFront data transfer charged?** No, transfer from AWS origins to CloudFront is free.
- **Alternatives to CloudFront?** Cloudflare, Azure Front Door, Google Cloud CDN, Fastly, Akamai, Bunny.net.
- **CloudFront vs S3 Transfer Acceleration?** CloudFront speeds up downloads to users; Transfer Acceleration speeds up uploads into S3.
