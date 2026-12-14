# Add Your Domain to Cloudflare

To use Cloudflare you create a free account and add your domain (Cloudflare calls it a **zone**). Then you point your domain's **nameservers** to Cloudflare, so Cloudflare answers all DNS queries for it.

```mermaid
flowchart LR
    A["1. Sign up<br/>(free)"] --> B["2. Add domain<br/>example.com"]
    B --> C["3. Review DNS records<br/>(auto-imported)"]
    C --> D["4. Change nameservers<br/>at your registrar"]
    D --> E["5. Zone active ✅<br/>traffic flows via Cloudflare"]
```

## Before you start

- A domain you own (bought from GoDaddy, Namecheap, Route 53, Hostinger…).
- Access to that registrar's dashboard (to change nameservers).
- An email address. No credit card is needed for the Free plan.

## Steps

1. **Sign up** and verify your email (see [Create a Cloudflare account](./00-create-a-cloudflare-account.md)).
2. Click **Add a domain** → type your root domain (`example.com`, not `www.example.com`) → keep **Quick scan for DNS records** on → **Continue**.
3. Choose the **Free** plan.
4. **Review DNS records.** Cloudflare imports the records it finds. Check that your important ones are there:
   - `A` / `AAAA` / `CNAME` records for your website (`@`, `www`)
   - `MX` and `TXT` records for email (keep these **DNS only**, grey cloud)
5. Decide **Proxied** 🟠 or **DNS only** ⚪ for each web record. Proxied = traffic goes through Cloudflare (CDN, security). DNS only = Cloudflare just answers DNS.
6. Cloudflare shows **two nameservers**, e.g. `ada.ns.cloudflare.com` and `bob.ns.cloudflare.com`.
7. At your **registrar**, replace the existing nameservers with these two. (Route 53: Registered domains → your domain → Edit name servers.)
8. Back in Cloudflare, click **Check nameservers**. Changes usually apply within minutes, but can take up to 24–48 hours.
9. When the zone shows **Active**, you'll get an email. Done.

## Recommended first settings

| Setting | Where | Value |
|---|---|---|
| SSL/TLS mode | SSL/TLS → Overview | **Full (strict)** if your server has a valid certificate; otherwise Full |
| Always Use HTTPS | SSL/TLS → Edge Certificates | On |
| Automatic HTTPS Rewrites | SSL/TLS → Edge Certificates | On |
| Minimum TLS version | SSL/TLS → Edge Certificates | TLS 1.2 |
| Bot Fight Mode | Security → Bots | On (free) |
| DNSSEC | DNS → Settings | Enable, then add the DS record at your registrar |

## Check that it works

```bash
dig NS example.com +short          # should show *.ns.cloudflare.com
dig example.com +short             # proxied records return Cloudflare IPs (104.x / 172.x)
curl -sI https://example.com | grep -i -E "server|cf-ray|cf-cache-status"
# server: cloudflare  → traffic is going through Cloudflare
```

## Interview Questions

### What is a zone in Cloudflare?

A zone is a domain (like `example.com`) added to a Cloudflare account, together with its DNS records and all settings (SSL, caching, security rules).

### What changes when you onboard a domain to Cloudflare?

Only the domain's nameservers. The registrar stays the same and your servers stay the same; Cloudflare becomes the authoritative DNS for the domain.

### Should MX records be proxied?

No. Cloudflare's proxy only handles HTTP/HTTPS traffic. Mail records must be **DNS only**, and Cloudflare doesn't allow proxying MX records.
