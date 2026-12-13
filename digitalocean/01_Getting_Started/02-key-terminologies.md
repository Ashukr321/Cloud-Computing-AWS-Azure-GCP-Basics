# DigitalOcean Key Terminologies

A quick glossary of the words you will meet in the DigitalOcean Control Panel, docs and interviews, with the closest AWS term so you can map what you already know.

## Account and organization

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Control Panel** | The web dashboard at <https://cloud.digitalocean.com> where you create and manage everything | AWS Management Console |
| **Team** | The account that owns resources and billing; you can invite members and give them roles | AWS account |
| **Project** | A folder for grouping resources (e.g. `my-app-prod`); it does not change billing or access | Resource groups / tags |
| **Personal access token** | An API key used by `doctl`, Terraform and scripts to act on your team | IAM access key |
| **`doctl`** | The official DigitalOcean CLI | `aws` CLI |
| **Region / datacenter** | A physical location such as `nyc1`, `blr1`, `sgp1`; the number marks the datacenter in that city | Region (no AZs on DigitalOcean) |
| **Slug** | The short machine name of a region, size or image, used in the API and CLI (e.g. `s-1vcpu-1gb`, `ubuntu-24-04-x64`) | Instance type / AMI ID |
| **Tag** | A label on resources, used to apply firewalls, load balancers or bulk actions | Tag |

## Compute

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Droplet** | A Linux virtual machine | EC2 instance |
| **Image** | The OS or app template a Droplet starts from (distribution, Marketplace app, snapshot or custom image) | AMI |
| **Marketplace / 1-Click App** | Ready-made images with software pre-installed (Docker, WordPress, LAMP...) | AWS Marketplace AMIs |
| **Size / plan** | The vCPU, RAM, disk and transfer a Droplet gets, at a fixed monthly price | Instance type |
| **Shared vs dedicated CPU** | *Basic* Droplets share CPU with neighbors; *General Purpose*, *CPU-* and *Memory-Optimized* get CPU reserved for you | Burstable (t3) vs dedicated instances |
| **GPU Droplet** | A Droplet with GPUs for AI/ML | EC2 P/G instances |
| **User data / cloud-init** | A script that runs on the Droplet's first boot | EC2 user data |
| **Droplet Console** | Browser-based terminal into a Droplet, useful if SSH breaks | EC2 Instance Connect |
| **Recovery ISO** | Boots a Droplet from a rescue image to fix a broken disk or lost access | EC2 rescue |
| **App Platform** | Platform as a service: deploy from a Git repo or container image and DigitalOcean builds, runs and scales it | Elastic Beanstalk / App Runner |
| **Functions** | Serverless functions that run on demand | Lambda |
| **DOKS** | DigitalOcean Kubernetes, a managed Kubernetes cluster with a free control plane | EKS |
| **Node pool** | A group of same-size worker Droplets in a DOKS cluster | EKS node group |
| **Container Registry (DOCR)** | Private registry to store Docker images | ECR |

## Storage

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Volume** | Block storage disk attached to one Droplet in the same region; survives Droplet deletion | EBS volume |
| **Spaces** | Object storage for files, backups and static sites; S3-compatible API | S3 |
| **Spaces bucket** | A container for objects inside Spaces | S3 bucket |
| **Spaces CDN** | Built-in content delivery network for a Spaces bucket | CloudFront |
| **Snapshot** | A manual, on-demand image of a Droplet or Volume | AMI / EBS snapshot |
| **Backups** | Automatic, scheduled Droplet images (paid add-on) | AWS Backup |

## Networking

| Term | Meaning | AWS equivalent |
|---|---|---|
| **VPC** | A private network in a region; Droplets in it talk over private IPs | VPC |
| **Cloud Firewall** | Free network firewall with inbound/outbound rules applied to Droplets by name or tag | Security group |
| **Load Balancer** | Spreads traffic across Droplets or DOKS nodes, with health checks and TLS termination | ELB / ALB |
| **Reserved IP** | A static public IP you can move between Droplets in a region (formerly *Floating IP*) | Elastic IP |
| **DNS / Domains** | Free DNS hosting for your domains (A, CNAME, MX... records) | Route 53 |
| **Bandwidth / transfer** | Each Droplet includes outbound data transfer, pooled across the team; extra is billed per GB | Data transfer out |
| **VPC peering** | Connects two VPCs so their resources talk privately | VPC peering |

## Databases

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Managed Database cluster** | DigitalOcean runs the database engine, backups, updates and failover for you | RDS |
| **Standby node** | A replica in the same cluster that takes over if the primary fails | Multi-AZ standby |
| **Read-only node** | A replica for read traffic, optionally in another region | Read replica |
| **Connection pool** | PgBouncer pooling for PostgreSQL clusters, so many clients share fewer connections | RDS Proxy |
| **Trusted sources** | The list of Droplets, apps or IPs allowed to connect to a database | Security group rule on RDS |

## Operations and billing

| Term | Meaning | AWS equivalent |
|---|---|---|
| **Monitoring** | Free CPU, memory, disk and bandwidth graphs (needs the metrics agent) | CloudWatch metrics |
| **Alert policy** | Emails or Slack messages when a metric crosses a threshold | CloudWatch alarm |
| **Uptime check** | Pings a URL or IP from several regions and alerts when it is down | Route 53 health checks |
| **Billing alert** | Emails when the month's spend passes an amount; does not stop spending | Budgets alert |
| **Credits** | Free balance (e.g. sign-up offers) used before your card is charged | Promotional credits |

## How the pieces fit

```mermaid
flowchart LR
    U["Users"] --> DNS["DNS"] --> LB["Load Balancer"]
    subgraph VPC["VPC (one region)"]
        LB --> D1["Droplet"]
        LB --> D2["Droplet"]
        D1 --> DB["Managed Database"]
        D2 --> DB
        D1 --- V["Volume"]
    end
    FW["Cloud Firewall"] -. protects .-> D1
    FW -. protects .-> D2
    D1 --> S["Spaces + CDN"]
```

## Interview Questions

### What is the difference between a Volume and Spaces?

A Volume is block storage: a disk attached to one Droplet and mounted as a filesystem, good for databases and app data. Spaces is object storage: files accessed over HTTP through an S3-compatible API from anywhere, good for images, backups and static assets.

### What is the difference between a snapshot and a backup?

A snapshot is taken manually whenever you want and kept until you delete it. Backups are taken automatically on a schedule for a fee and older ones are rotated out. Both can be used to create a new Droplet.

### What is a Reserved IP and why use it?

A static public IP that belongs to your team, not to one Droplet. Point DNS at it once, then move it to another Droplet during a failover or upgrade without waiting for DNS to change.

### Does DigitalOcean have availability zones?

No. Each region slug is one datacenter. For high availability you run several Droplets behind a load balancer, use managed databases with standby nodes, and for disaster recovery replicate to another region.

### What is a slug in DigitalOcean?

A short identifier used by the API, `doctl` and Terraform for a region, size or image, such as `blr1`, `s-1vcpu-1gb` or `ubuntu-24-04-x64`.
