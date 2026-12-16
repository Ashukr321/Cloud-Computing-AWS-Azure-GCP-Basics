# Load Balancing and Auto Scaling (ELB + ASG)

A **load balancer** is a traffic manager that sits in front of several servers and **spreads incoming requests across them**. If one server dies, it stops sending traffic there. **Auto Scaling** adds servers when traffic rises and removes them when it falls. Together they make an app **highly available** and **scalable**.

> Analogy: a restaurant host (load balancer) seats each new guest at a free table (server). If a table breaks, the host stops using it. On a busy night the manager (Auto Scaling) opens more tables; at closing time, removes them.

```mermaid
flowchart LR
    U["👥 Users"] --> LB["⚖️ Load balancer<br/>one DNS name"]
    LB --> S1["🖥️ Server 1 ✅"]
    LB --> S2["🖥️ Server 2 ✅"]
    LB --> S3["🖥️ Server 3 ✅"]
    LB -.-x S4["🖥️ Server 4 ❌<br/>failed health check"]
```

## Why use a load balancer?

- **High availability** — no single server is a point of failure.
- **Scalability** — add more servers behind the same address (horizontal scaling).
- **Health checks** — unhealthy servers are removed automatically.
- **Single entry point** — one DNS name / IP for users, while servers come and go.
- **HTTPS termination** — the certificate lives on the load balancer, not every server.
- **Zero-downtime deploys** — drain one server, update it, put it back.

## Load balancing algorithms

| Algorithm | How it picks a server | Good for |
|---|---|---|
| **Round robin** | 1 → 2 → 3 → 1 → … | Servers of equal size, short requests (ALB default) |
| **Least connections / least outstanding requests** | Server with fewest active requests | Requests of varying length |
| **Weighted** | Bigger servers get a bigger share | Mixed instance sizes, canary releases (90/10) |
| **IP hash / sticky sessions** | Same client → same server | Apps that store sessions in server memory |
| **Flow hash** | Same TCP/UDP connection → same target | NLB (Layer 4) |

## Layer 4 vs Layer 7

| | Layer 4 (Transport) | Layer 7 (Application) |
|---|---|---|
| Looks at | IP address, TCP/UDP port | HTTP: URL path, host, headers, cookies, method |
| Can route `/api` and `/images` differently | ❌ No | ✅ Yes |
| Speed | Faster, very high throughput | Slightly more processing |
| AWS service | **Network Load Balancer** | **Application Load Balancer** |
| Examples | Databases, games, MQTT, gRPC over TCP | Websites, REST APIs, microservices |

## AWS Elastic Load Balancing (ELB) types

| Type | Layer | Use for | Key features |
|---|---|---|---|
| **Application Load Balancer (ALB)** | 7 (HTTP/HTTPS, WebSocket, gRPC) | Web apps, APIs, microservices, containers | Path/host/header routing, redirects, fixed responses, auth (Cognito/OIDC), Lambda targets, WAF |
| **Network Load Balancer (NLB)** | 4 (TCP, UDP, TLS) | Extreme performance, static IPs, non-HTTP | Millions of req/s, ultra-low latency, **one static IP per AZ** (or Elastic IP), preserves client IP |
| **Gateway Load Balancer (GWLB)** | 3 (IP packets) | Third-party firewalls/inspection appliances | Transparent inline traffic inspection |
| **Classic Load Balancer (CLB)** | 4/7 | Legacy only | Don't use for new apps |

## How an ALB is organized

```mermaid
flowchart LR
    U["👤 User"] -->|"https://example.com"| L["Listener<br/>HTTPS :443<br/>(ACM certificate)"]
    L --> R{"Rules"}
    R -->|"path /api/*"| TG1["Target group: api<br/>EC2 :8080"]
    R -->|"host admin.example.com"| TG2["Target group: admin<br/>ECS tasks"]
    R -->|"default"| TG3["Target group: web<br/>EC2 :80"]
    L2["Listener HTTP :80"] -->|"redirect to HTTPS"| L
```

| Term | Meaning |
|---|---|
| **Listener** | A port + protocol the LB accepts (e.g. HTTPS:443) |
| **Rule** | Condition (path, host, header, query, source IP) → action (forward, redirect, fixed response) |
| **Target group** | A set of targets (EC2 instances, IPs, Lambda, ECS tasks) + health check settings |
| **Health check** | e.g. `GET /health` every 30 s; 2 failures → unhealthy, 5 successes → healthy |
| **Deregistration delay (connection draining)** | Time to finish in-flight requests before removing a target (default 300 s) |
| **Cross-zone load balancing** | Spread traffic evenly across targets in all AZs |
| **Sticky sessions** | Cookie that pins a user to one target |

## Auto Scaling Groups (ASG)

An **Auto Scaling Group** keeps the right number of EC2 instances running, using a **launch template** (AMI, instance type, security group, user data).

```mermaid
flowchart TB
    CW["📈 CloudWatch<br/>avg CPU = 75%"] -->|"alarm"| ASG["Auto Scaling Group<br/>min 2 · desired 2→4 · max 6"]
    LT["📄 Launch template<br/>AMI, t3.small, SG, user data"] --> ASG
    ASG -->|"launch"| N1["New EC2"]
    ASG -->|"launch"| N2["New EC2"]
    ASG -->|"register"| TG["ALB target group"]
    ASG -->|"replace unhealthy"| H["Self-healing"]
```

| Setting | Meaning |
|---|---|
| **Minimum** | Never fewer than this many instances |
| **Desired** | How many should run right now |
| **Maximum** | Never more than this (cost cap) |
| **Health check type** | EC2 (instance status) or **ELB** (app health check — recommended) |
| **Cooldown / warmup** | Wait time so it doesn't scale again before new instances are ready |

### Scaling policies

| Policy | How it works | Example |
|---|---|---|
| **Target tracking** ✅ | Keep a metric at a target value | Keep average CPU at 50% |
| **Step scaling** | Add/remove N instances at alarm thresholds | CPU > 70% → +2, > 90% → +4 |
| **Scheduled** | Change capacity at set times | 9 AM weekdays → desired 6 |
| **Predictive** | ML forecasts daily/weekly patterns and scales ahead | Morning traffic spike |

**Vertical vs horizontal scaling:** vertical = make one server bigger (t3.small → t3.xlarge, needs a restart, has a limit). Horizontal = add more servers (what ASG + ELB do; no hard limit).

## NGINX vs AWS load balancers

**NGINX** is open-source software you install on a server. It can act as a **web server**, **reverse proxy**, **load balancer**, **cache** and **HTTPS terminator**.

```mermaid
flowchart LR
    U["👤 Users"] --> ALB["AWS ALB<br/>(managed, across AZs)"]
    ALB --> E1["EC2 #1<br/>NGINX :80 → Node app :3000"]
    ALB --> E2["EC2 #2<br/>NGINX :80 → Node app :3000"]
```

A very common setup: **ALB spreads traffic across servers**, and **NGINX on each server** serves static files, adds headers and forwards to the app process.

| | NGINX (self-managed) | AWS ALB / NLB (managed) |
|---|---|---|
| What it is | Software on your own server/VM/container | Fully managed AWS service |
| High availability | You must run 2+ NGINX servers and fail over yourself | Built in, across AZs |
| Scaling | You scale the NGINX servers | Scales automatically |
| Cost | Free software, you pay for the server | ~$16+/month + usage (LCU) |
| Integrates with | Anything, any cloud, on-premises | Auto Scaling, ACM, WAF, ECS, EKS, Lambda |
| Flexibility | Very high (rewrites, caching, Lua, rate limits) | Fixed feature set |
| Also does | Web server for static files, caching, gzip | — |
| Best for | Single servers, Docker/Kubernetes ingress, on-premises, fine control | Production on AWS with zero maintenance |

Minimal NGINX load balancer config:

```nginx
upstream app_servers {
    least_conn;                 # algorithm (default is round robin)
    server 10.0.11.10:3000;
    server 10.0.12.10:3000;
    server 10.0.12.11:3000 backup;
}

server {
    listen 80;
    server_name example.com;

    location / {
        proxy_pass http://app_servers;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

Other load balancer options: **HAProxy** (very fast, L4/L7), **Traefik** and **Envoy** (container-native), **Cloudflare Load Balancing**, and cloud equivalents (**Azure Load Balancer / Application Gateway**, **Google Cloud Load Balancing**).

## Create an ALB + Auto Scaling Group (Console)

1. **Launch template:** EC2 → **Launch Templates** → Create → choose AMI, `t3.micro`, security group `app-sg`, and user data that installs your app.
2. **Target group:** EC2 → **Target Groups** → Create → type **Instances**, protocol HTTP, port 80, health check path `/health`.
3. **Load balancer:** EC2 → **Load Balancers** → Create **Application Load Balancer** → Internet-facing → pick **2+ public subnets** → security group `alb-sg` (443/80 from anywhere) → listener HTTP:80 → forward to the target group.
4. **Auto Scaling Group:** EC2 → **Auto Scaling Groups** → Create → choose the launch template → pick **private subnets** in 2+ AZs → attach to the target group → turn on **ELB health checks** → min 2, desired 2, max 4 → **Target tracking**: average CPU 50%.
5. Open the ALB's **DNS name** (`my-alb-123.ap-south-1.elb.amazonaws.com`) in the browser. Refresh: responses come from different instances.
6. In **Route 53**, point your domain to the ALB with an **Alias record** ([Route 53 guide](../05_Networking/route-53.md)).
7. (Optional) Add an HTTPS:443 listener with an **ACM certificate** and redirect HTTP → HTTPS.

Security group chain (see [VPC](../05_Networking/vpc.md)):

```text
alb-sg : inbound 80, 443 from 0.0.0.0/0
app-sg : inbound 80 from alb-sg only
```

## Pricing (quick view)

- **ALB:** ~$0.0225 per hour (≈ $16/month) + **LCU** (Load Balancer Capacity Units: new connections, active connections, processed bytes, rule evaluations).
- **NLB:** similar hourly price + NLCU.
- **Auto Scaling:** free — you pay only for the EC2 instances it launches.
- Free tier (new accounts): 750 hours/month of a Classic or Application Load Balancer for 12 months (check current terms).
- Delete load balancers after practice — they bill every hour even with no traffic.

## Interview Questions

### What is a load balancer?

A component that distributes incoming traffic across multiple servers, performs health checks and removes unhealthy servers, giving high availability and horizontal scalability behind one endpoint.

### ALB vs NLB?

ALB works at Layer 7 (HTTP/HTTPS) and can route by path, host and headers. NLB works at Layer 4 (TCP/UDP/TLS), handles millions of requests per second with very low latency, and offers static IPs per AZ.

### What is a target group?

A set of targets (EC2 instances, IPs, Lambda functions, containers) that a load balancer forwards to, together with its health check settings.

### What is connection draining?

The deregistration delay: when a target is removed, the load balancer stops sending new requests but lets in-flight requests finish for a set time.

### What is an Auto Scaling Group?

An EC2 group that keeps capacity between a minimum and maximum, replaces unhealthy instances and scales out/in automatically based on policies such as target tracking on CPU.

### What is the difference between NGINX and an AWS ALB?

NGINX is self-managed software that can be a web server, reverse proxy and load balancer on your own server; you handle its availability and scaling. ALB is a managed AWS load balancer that is highly available across AZs and integrates with Auto Scaling, ACM and WAF.

### Vertical vs horizontal scaling?

Vertical scaling makes one server bigger; horizontal scaling adds more servers behind a load balancer. Horizontal scaling has no single-machine limit and improves availability.

### How do you get the client's real IP behind an ALB?

From the `X-Forwarded-For` header the ALB adds. An NLB preserves the client IP directly.
