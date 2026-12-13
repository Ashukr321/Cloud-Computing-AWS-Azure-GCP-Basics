# DigitalOcean Control Panel

The **Control Panel** (<https://cloud.digitalocean.com>) is the web dashboard where you create, view and manage everything in DigitalOcean. It is the equivalent of the AWS Management Console or the Google Cloud Console. This page walks through the home screen you see right after signing in, then explains the **Create** button in detail.

![DigitalOcean Control Panel home screen with numbered callouts](./images/digitalocean-control-panel-01.svg)

## Top bar

| # | Element | What it does |
|---|---|---|
| 1 | **DigitalOcean logo** | Takes you back to this home dashboard from any page. |
| 2 | **Search** | Finds resources (a Droplet by name or IP, a database, a domain), Control Panel pages and public docs. The quickest way to jump anywhere. |
| 3 | **Create** | Opens a menu to create any new resource: Droplet, Kubernetes cluster, database, Spaces bucket and more. Explained in detail in *The Create button* below. |
| 4 | **Help (?)** | Links to documentation, community tutorials, support tickets and the platform status page. |
| 5 | **Announcements** | Product news and release notes; the red dot means there is something unread. |
| 6 | **Theme toggle** | Switches between dark and light mode. |
| 7 | **Signup Credit** | Your remaining free credit. Usage is taken from this balance before your card is charged. Click it to open **Billing**. |
| 8 | **Team menu** (*My Team* + avatar) | Switch between teams you belong to, open **My Account** (profile, 2FA, security), **Team settings** (members, roles), **Billing**, and sign out. |
| 9 | **AI Assistant** | A chat helper that answers questions about DigitalOcean and your resources. |

## Left sidebar

| # | Section | What it holds |
|---|---|---|
| 10 | **Projects** | Your projects (folders for grouping resources). Expand to open one, or create a new project. Every new resource goes into a project; the first one is your default project. |
| 11 | **Favorites** | Pages you starred for quick access. Click the star on any page to pin it here. |
| 12 | **Managed Agents, Inference Engine, Data & Learning** | DigitalOcean's AI products: building AI agents, running AI models (serverless inference, model endpoints) and the data/knowledge bases they use. You can ignore these while learning core cloud. |
| 13 | **Core Cloud** | The classic infrastructure services: Droplets, GPU Droplets, MicroVMs, Kubernetes, App Platform, Functions, Networking, Volumes Block Storage, Backups & Snapshots, Container Registry, Spaces Object Storage, Network File Storage and, further down, Databases, Monitoring, API, Billing and Settings. Click a service to list what you already have and to create more. |

## Home page content

| # | Element | What it shows |
|---|---|---|
| 14 | **Welcome + team name** | The current date and the team you are working in. Everything you create belongs to this team. |
| 15 | **Credit banner** | Promotions, here free credits for AI inference products. Banners change over time. |
| 16 | **Product carousel** | Highlights of features and new products, with arrows to page through them. |
| 17 | **Quick Actions** | Shortcuts to common first tasks such as deploying a Droplet, an app or a database. Below it you will see your recent resources once you have some. |

## The Create button

**Create** (callout 3) is the fastest way to start any resource, from any page. Click it and a drop-down menu lists the resource types you can make. The exact list changes as DigitalOcean adds products, but it mirrors the sidebar:

| Menu item | Creates | AWS equivalent |
|---|---|---|
| **Droplets** | A Linux virtual machine | EC2 instance |
| **GPU Droplets** | A VM with GPUs for AI/ML | EC2 GPU instance |
| **Kubernetes** | A managed Kubernetes (DOKS) cluster | EKS cluster |
| **App Platform** | An app deployed from a Git repo or container image | Elastic Beanstalk / App Runner |
| **Functions** | A serverless functions namespace | Lambda |
| **Databases** | A managed PostgreSQL, MySQL, MongoDB, Valkey, Kafka or OpenSearch cluster | RDS / ElastiCache |
| **Spaces Object Storage** | A bucket for files and static assets | S3 bucket |
| **Volumes Block Storage** | A disk to attach to a Droplet | EBS volume |
| **Load Balancers** | A load balancer in front of Droplets or Kubernetes | ELB |
| **Reserved IPs** | A static public IP | Elastic IP |
| **Domains / DNS** | DNS records for a domain you own | Route 53 hosted zone |
| **VPC Network** | A private network in a region | VPC |
| **Cloud Firewalls** | Firewall rules for Droplets | Security group |
| **Container Registry** | A private Docker image registry | ECR |
| **Uptime / Alerts** | Uptime checks and alert policies | CloudWatch alarms |
| **Projects** | A new project to group resources | Resource group |
| **AI items** (agents, model endpoints...) | AI agents and inference endpoints | Bedrock |

### What happens after you pick an item

Every Create page is one long form that you fill top to bottom, then confirm with a button at the bottom. Most forms share the same parts:

```mermaid
flowchart LR
    A["Click Create"] --> B["Pick a resource type"]
    B --> C["Choose region / datacenter"]
    C --> D["Choose image, engine or source"]
    D --> E["Choose size / plan<br/>(price shown live)"]
    E --> F["Options: VPC, auth, backups,<br/>monitoring, tags"]
    F --> G["Name it and pick a project"]
    G --> H["Click the final Create button"]
    H --> I["Resource is provisioned<br/>and appears in its list"]
```

1. **Region:** where the resource runs (for example `blr1` Bangalore). Pick the same region for resources that talk to each other, so they share a VPC and avoid latency.
2. **Image or source:** an OS image for a Droplet, a database engine and version, or a GitHub repo for App Platform.
3. **Size / plan:** vCPU, RAM and storage. The monthly and hourly price updates as you choose, so you know the cost before creating anything.
4. **Options:** VPC network, SSH key or password, backups, monitoring, tags.
5. **Name and project:** a hostname or resource name, and the project it goes into.
6. **Create:** the button at the bottom of the form (for example *Create Droplet*). The resource is ready in seconds to a few minutes and shows up under its sidebar item and in the project.

For a full example, see [Droplets](./01-droplets.md) (section *Create your first Droplet*).

**Tip:** the same resources can be created with `doctl` or the API. For example, `doctl compute droplet create` does what *Create → Droplets* does in the browser.

## Interview Questions

### What is the DigitalOcean Control Panel?

The web dashboard at `cloud.digitalocean.com` for creating and managing DigitalOcean resources, billing and team settings, like the AWS Management Console.

### How do you create a new resource in DigitalOcean?

Click **Create** in the top bar and choose the resource type (Droplet, Kubernetes, database, Spaces bucket...), or open the service in the sidebar and use its create button. You then choose a region, image or source, size and options, and confirm. The same can be done with `doctl` or the API.

### Where do you switch teams or enable two-factor authentication?

In the team menu at the top right (team name and avatar). It lets you switch teams and opens **My Account**, where two-factor authentication is set up under security.

### Where can you see how much free credit you have left?

On the **Signup Credit** badge in the top bar, or under **Billing**, which also shows the current month's usage.
