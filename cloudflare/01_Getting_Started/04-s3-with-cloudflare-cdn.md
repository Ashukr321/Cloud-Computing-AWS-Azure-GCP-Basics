# S3 + Cloudflare CDN

Store your files in **Amazon S3** and serve them through **Cloudflare's CDN** on your own domain (e.g. `assets.example.com`). Cloudflare proxies requests to the S3 **static website endpoint**.

```mermaid
flowchart LR
    U["👤 User"] -->|"HTTPS<br/>assets.example.com"| CF["☁️ Cloudflare edge<br/>cache + SSL"]
    CF -->|"HTTP, cache misses only<br/>from Cloudflare IPs"| S3["🪣 S3 website endpoint<br/>bucket: assets.example.com"]
    X["🚫 Direct S3 access"] -.->|"403 (not a Cloudflare IP)"| S3
```

## Requirements

- Your domain uses Cloudflare nameservers (see [Add your domain to Cloudflare](./01-add-your-domain-to-cloudflare.md)).
- The **bucket name must exactly match the hostname**: for `assets.example.com`, the bucket is `assets.example.com`. S3 finds the bucket from the `Host` header; any other name gives `NoSuchBucket`.

## Steps

### 1. Create the bucket

Create `assets.example.com` in your Region (e.g. `ap-south-1`) and upload your files. See [Amazon S3](../../aws/04_Storage/s3.md).

### 2. Enable static website hosting

Bucket → **Properties** → **Static website hosting** → Enable → Index document `index.html`.
Copy the **bucket website endpoint**, e.g. `assets.example.com.s3-website.ap-south-1.amazonaws.com` (some Regions use `s3-website-`, others `s3-website.` — always copy it).

### 3. Allow only Cloudflare IPs

**Permissions** → turn off *Block public access* → add this bucket policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "AllowCloudflareOnly",
    "Effect": "Allow",
    "Principal": "*",
    "Action": "s3:GetObject",
    "Resource": "arn:aws:s3:::assets.example.com/*",
    "Condition": {
      "IpAddress": {
        "aws:SourceIp": [
          "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22",
          "103.31.4.0/22", "141.101.64.0/18", "108.162.192.0/18",
          "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22",
          "198.41.128.0/17", "162.158.0.0/15", "104.16.0.0/13",
          "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22"
        ]
      }
    }
  }]
}
```

Keep the list in sync with <https://www.cloudflare.com/ips/>.

### 4. Add the DNS record in Cloudflare

| Type | Name | Target | Proxy status |
|---|---|---|---|
| CNAME | `assets` | `assets.example.com.s3-website.ap-south-1.amazonaws.com` | 🟠 Proxied |

### 5. SSL: Flexible for this hostname only

The S3 website endpoint speaks **HTTP only**, so Full / Full (strict) would fail with **525/526**.
**Rules → Configuration Rules** → *Hostname equals `assets.example.com`* → **SSL: Flexible**. Keep **Always Use HTTPS** on.

### 6. Cache everything

**Caching → Cache Rules** → *Hostname equals `assets.example.com`* → **Eligible for cache**, Edge TTL e.g. 1 day.
Optionally set `Cache-Control` metadata on S3 objects (`public, max-age=31536000, immutable` for hashed files).

### 7. Test

```bash
curl -I https://assets.example.com/index.html
# server: cloudflare
# cf-cache-status: MISS  (first time) → HIT (next time)
```

## Things to know

- **S3 egress is still billed.** S3 → CloudFront is free, but S3 → Cloudflare is charged at normal S3 internet rates (~$0.09/GB). Good caching keeps it small.
- **Flexible SSL** = Cloudflare → S3 is plain HTTP. Fine for public assets, not for private data.
- **Private buckets** need signed requests: use a Cloudflare Worker that signs with AWS SigV4, or use CloudFront + OAC instead.
- **Root domain** works too (Cloudflare CNAME flattening), with a bucket named `example.com`.
- **Consider R2:** Cloudflare's S3-compatible storage has **zero egress fees** and connects to a custom domain in one click — simpler and cheaper if you don't need S3 specifically.

| | S3 + CloudFront | S3 + Cloudflare | R2 + Cloudflare |
|---|---|---|---|
| Storage → CDN transfer | Free | ~$0.09/GB | Free |
| CDN bandwidth | Per GB after 1 TB free | Free (unmetered) | Free (unmetered) |
| Private bucket | ✅ OAC | ⚠️ needs Worker signing | ✅ built in |
| HTTPS to origin | ✅ | ❌ (website endpoint is HTTP) | ✅ |
| Best when | You're all-in on AWS | Files must stay in S3 | Cheapest for heavy public traffic |

## Interview Questions

### Why must the S3 bucket name match the domain when using Cloudflare?

Cloudflare forwards the visitor's `Host` header (`assets.example.com`). The S3 website endpoint uses that header to pick the bucket, so the bucket must have exactly that name.

### How do you stop people bypassing Cloudflare and hitting S3 directly?

Use a bucket policy that only allows `s3:GetObject` from Cloudflare's published IP ranges (`aws:SourceIp` condition).

### Why use SSL mode Flexible here?

S3 website endpoints don't support HTTPS, so Cloudflare must connect to them over HTTP. Flexible keeps HTTPS between users and Cloudflare.
