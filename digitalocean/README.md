# DigitalOcean

**DigitalOcean** is a developer-focused cloud provider, founded in 2011 and based in New York. It offers fewer services than AWS, Azure or GCP, but they are simpler to use, priced with flat monthly rates, and well suited to startups, side projects, small teams and learning. Its virtual machines are called **Droplets**.

Start with [Create a DigitalOcean account](./01_Getting_Started/00-create-a-digitalocean-account.md), then launch your first server with [Droplets](./01_Getting_Started/01-droplets.md). For a glossary of terms (Volumes, Spaces, Reserved IPs, slugs...) with their AWS equivalents, see [DigitalOcean key terminologies](./01_Getting_Started/02-key-terminologies.md). To find your way around the dashboard and its **Create** menu, see [DigitalOcean Control Panel](./01_Getting_Started/03-digitalocean-control-panel.md).

## What DigitalOcean offers

| Area | Main DigitalOcean services |
|---|---|
| Compute | Droplets (VMs), DigitalOcean Kubernetes (DOKS), App Platform (PaaS), Functions (serverless) |
| Storage | Spaces (S3-compatible object storage with built-in CDN), Volumes (block storage), Backups and Snapshots |
| Databases | Managed Databases: PostgreSQL, MySQL, MongoDB, Valkey/Redis-compatible caching, Kafka, OpenSearch |
| Networking | VPC, Cloud Firewalls, Load Balancers, Reserved IPs, DNS |
| AI | GPU Droplets and an AI agent platform |
| Operations | Monitoring and alerts, Uptime checks |

## How DigitalOcean is organized

You sign in to a **team** (an account with its own billing and members). Inside a team, resources are grouped into **projects**, which are just folders for organizing; unlike GCP projects, they do not have separate billing or permissions.

```mermaid
flowchart TD
    T["Team (billing, members, roles)"] --> P1["Project: my-app-dev"]
    T --> P2["Project: my-app-prod"]
    P1 --> R1["Droplets, Spaces, databases..."]
    P2 --> R2["Droplets, Spaces, databases..."]
```

**Regions** are datacenters such as `nyc1`, `sfo3`, `ams3`, `lon1`, `fra1`, `sgp1`, `blr1` (Bangalore) and `syd1`. DigitalOcean has no availability zones inside a region, so for high availability you spread Droplets behind a load balancer or across regions.

## DigitalOcean vs AWS

| Topic | AWS | DigitalOcean |
|---|---|---|
| Catalog | 200+ services | A focused set of core services |
| Pricing | Many dimensions, often hard to predict | Flat monthly price per Droplet with a large free data transfer allowance |
| Unit that holds resources | Account | Team, with projects as folders |
| High availability | Multiple AZs per region | One datacenter per region; spread across regions |
| VMs | EC2 | Droplets |
| PaaS | Elastic Beanstalk, Amplify | App Platform |
| Serverless | Lambda | Functions |
| Kubernetes | EKS (control plane is billed) | DOKS (control plane is free) |
| Object storage | S3 | Spaces (uses the S3 API, so S3 tools work) |
| Block storage | EBS | Volumes |
| Relational DB | RDS, Aurora | Managed Databases |
| Firewall | Security groups, NACLs | Cloud Firewalls |
| Static public IP | Elastic IP | Reserved IP |
| DNS | Route 53 (paid) | DNS (free) |
| Monitoring | CloudWatch | Built-in Monitoring (free metrics agent) |
| CLI | `aws` | `doctl` |
| Free offer | Free plan with credits | Credit for new accounts (no long-term free tier) |

**In short:** pick AWS, Azure or GCP for big enterprise systems and a wide catalog; DigitalOcean is a good fit when you want a simple, predictable bill and just need servers, Kubernetes, a database and storage.

## Interview Questions

### What is a Droplet?

A Droplet is DigitalOcean's virtual machine, the equivalent of an AWS EC2 instance. You pick an image (Ubuntu, Debian...), a size (vCPU, RAM, disk) and a region, and you get a Linux server with a public IP you can SSH into.

### What are DigitalOcean Spaces?

Spaces is DigitalOcean's object storage. It is compatible with the Amazon S3 API, so tools such as the AWS CLI, `s3cmd` or S3 SDKs work with it by changing the endpoint URL. It includes a CDN at no extra cost.

### What is the difference between a team and a project in DigitalOcean?

A team is the account: it owns billing and has members with roles. A project is only a way to group resources inside a team for organization; it does not change billing or access.

### When would you choose DigitalOcean over AWS?

For small to medium apps, startups and learning, where simple setup and a predictable monthly bill matter more than a huge catalog. For complex enterprise needs (many regions with zones, compliance, advanced data and AI services), AWS, Azure or GCP fit better.
