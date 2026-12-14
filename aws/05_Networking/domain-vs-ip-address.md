# Domain Name vs IP Address

Every server on the internet is reached by an **IP address**. A **domain name** is a human-friendly label that **DNS** translates into that IP address.

> Think of it like a phone contact: the **name** ("Mom") is the domain, the **phone number** is the IP address. You remember the name; the phone dials the number.

```mermaid
flowchart LR
    U["👤 You type<br/><b>example.com</b>"] --> D["📖 DNS<br/>(the internet's phonebook)"]
    D -->|"returns"| I["🔢 IP address<br/><b>93.184.216.34</b>"]
    I --> S["🖥️ Web server"]
    S -->|"web page"| U
```

## What is an IP address?

A numeric address that identifies a device on a network. Computers and routers only understand IPs.

- **IPv4** — 4 numbers, 0–255: `54.231.10.25` (~4.3 billion addresses, running out).
- **IPv6** — 8 hex groups: `2600:1f18:abcd::25` (practically unlimited).
- **Public IP** — reachable from the internet (e.g. an EC2 public IP or [Elastic IP](./elastic-ip.md)).
- **Private IP** — only inside a network/VPC (e.g. `10.0.1.15`, `172.16.x.x`, `192.168.x.x`).

## What is a domain name?

A readable name registered with a **domain registrar** (Route 53, GoDaddy, Namecheap…), such as `www.example.com`.

```
www  .  example  .  com
 │         │         └── TLD (top-level domain): .com, .org, .in, .dev
 │         └──────────── Second-level domain: the name you buy
 └────────────────────── Subdomain: www, api, blog (free, you create them)
```

## Side-by-side

| | Domain name | IP address |
|---|---|---|
| Example | `example.com` | `93.184.216.34` |
| Made for | Humans | Machines / routers |
| Format | Words and dots | Numbers (IPv4) or hex (IPv6) |
| Easy to remember | Yes | No |
| Can change behind the scenes | Stays the same | Can change (new server, stop/start) |
| One-to-many | One domain → many IPs (load balancing) | One IP → many domains (shared hosting) |
| Obtained from | Domain registrar (yearly fee) | ISP / cloud provider |
| Needs DNS | Yes, to be resolved to an IP | No, used directly |
| HTTPS certificate | Normal (Let's Encrypt, ACM) | Rare and limited |

### One-to-many, both ways

```mermaid
flowchart LR
    subgraph A["One domain → many IPs (scaling)"]
        D1["shop.example.com"] --> IP1["3.110.10.1"]
        D1 --> IP2["3.110.10.2"]
        D1 --> IP3["3.110.10.3"]
    end
    subgraph B["One IP → many domains (shared hosting)"]
        S1["blog.com"] --> IPX["54.20.30.40"]
        S2["portfolio.dev"] --> IPX
        S3["store.in"] --> IPX
    end
```

## How a domain becomes an IP (DNS lookup)

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as DNS Resolver (ISP / 8.8.8.8)
    participant Root as Root server
    participant TLD as .com TLD server
    participant NS as Authoritative NS (e.g. Route 53)
    participant S as Web server
    B->>R: What is the IP of example.com?
    R->>Root: example.com?
    Root-->>R: Ask the .com servers
    R->>TLD: example.com?
    TLD-->>R: Ask example.com's name servers
    R->>NS: example.com?
    NS-->>R: A record → 93.184.216.34
    R-->>B: 93.184.216.34 (cached for TTL)
    B->>S: HTTP request to 93.184.216.34
```

Results are cached (browser, OS, resolver) for the record's **TTL**, so most lookups skip the full chain.

Try it yourself:

```bash
nslookup example.com     # domain → IP
dig example.com +short   # same, shorter output (macOS/Linux)
ping example.com         # shows the resolved IP
```

## Why use a domain instead of the IP?

- **Memorable** — `google.com` vs `142.250.183.14`.
- **Change servers without breaking links** — update the DNS record; users keep the same URL.
- **Scale** — one domain can point to a load balancer, CDN or many IPs.
- **HTTPS** — free SSL/TLS certificates are issued for domain names.
- **Many sites, one server** — the web server picks the site from the `Host` header.
- **Branding and email** — `you@yourcompany.com`.

## In the cloud (AWS example)

1. Launch an EC2 instance → it gets a public IP.
2. Attach an [Elastic IP](./elastic-ip.md) so the IP never changes.
3. In [Route 53](./route-53.md), create an **A record**: `app.example.com` → Elastic IP.
4. Behind a load balancer? Use an **Alias record** to the ALB instead — its IPs change, its DNS name does not.

```mermaid
flowchart TB
    U["👤 User"] -->|"app.example.com"| R53["Route 53<br/>Hosted zone"]
    R53 -->|"A record"| EIP["Elastic IP<br/>13.234.5.6"]
    EIP --> EC2["EC2 instance<br/>(single server)"]
    R53 -->|"Alias record"| ALB["Application<br/>Load Balancer"]
    ALB --> E1["EC2 #1"]
    ALB --> E2["EC2 #2"]
    ALB --> E3["EC2 #3"]
```

Common DNS record types:

| Record | Points to | Example |
|---|---|---|
| **A** | IPv4 address | `example.com → 93.184.216.34` |
| **AAAA** | IPv6 address | `example.com → 2606:2800::1946` |
| **CNAME** | Another domain | `www.example.com → example.com` |
| **Alias** (AWS) | AWS resource (ALB, CloudFront, S3) | `example.com → my-alb-123.elb.amazonaws.com` |

## Interview quick answers

- **Domain vs IP?** An IP is the numeric network address of a server; a domain is a human-readable name that DNS maps to that IP.
- **Can one IP host many domains?** Yes — shared hosting / virtual hosts, selected by the `Host` header (and SNI for HTTPS).
- **Can one domain have many IPs?** Yes — multiple A records, load balancers, CDNs.
- **What translates a domain to an IP?** DNS, using an A (IPv4) or AAAA (IPv6) record.
- **Why not just share the IP?** It's hard to remember, can change, and can't easily get an HTTPS certificate.
