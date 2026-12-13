# Droplets

A **Droplet** is a Linux virtual machine on DigitalOcean, like an EC2 instance on AWS or a Compute Engine VM on GCP. You choose an image, a size and a region, and in about a minute you get a server with a public IP address.

## Droplet types

| Type | What it is | Good for |
|---|---|---|
| Basic | Shared vCPU, lowest price | Learning, small websites, dev servers |
| General Purpose | Dedicated vCPU, balanced CPU and RAM | Production web apps and APIs |
| CPU-Optimized | Dedicated vCPU, more CPU per GB of RAM | Builds, video encoding, CPU-heavy work |
| Memory-Optimized | More RAM per vCPU | Caches, in-memory databases |
| Storage-Optimized | Fast local NVMe storage | Databases, large data sets |
| GPU | NVIDIA/AMD GPUs | AI/ML training and inference |

## Create your first Droplet

1. Control Panel → **Create** (top right) → **Droplets**.
2. **Region:** pick one close to your users (for example `blr1` Bangalore or `sgp1` Singapore for India).
3. **Image:** *Ubuntu* LTS is the usual choice. The **Marketplace** tab has one-click images (Docker, WordPress, LAMP...).
4. **Size:** *Basic* → *Regular* → the smallest plan is enough to learn.
5. **Authentication:** choose **SSH Key** and select the key you added (safer than a password).
6. Optional: enable **Monitoring** (free metrics) and **Backups** (paid, a percentage of the Droplet price).
7. Give it a hostname and choose **Create Droplet**. Copy its public IP when it is ready.

## Connect and set it up

```powershell
ssh root@<droplet-ip>
```

On the Droplet, a minimal secure setup:

```bash
apt update && apt upgrade -y
adduser deploy && usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy   # let the new user use your key
ufw allow OpenSSH && ufw enable
```

Then log in as `deploy` and avoid using `root` for daily work. Instead of (or in addition to) `ufw`, you can attach a **Cloud Firewall** in the Control Panel (**Networking** → **Firewalls**); it filters traffic before it reaches the Droplet and is free.

## Lifecycle

```mermaid
flowchart LR
    A["Create"] --> B["Running"]
    B -- "Power off" --> C["Off (still billed)"]
    C -- "Power on" --> B
    B -- "Snapshot" --> S["Snapshot image"]
    S -- "Create from snapshot" --> A
    B -- "Resize" --> B
    B -- "Destroy" --> D["Deleted (billing stops)"]
```

- **Resize:** power off, then choose a bigger plan. A *CPU and RAM only* resize can be undone; growing the disk cannot.
- **Snapshot:** a saved image of the Droplet, used to make copies or keep a backup before destroying it.
- **Reserved IP:** a static public IP you can move between Droplets, useful for failover.

## Interview Questions

### What is the difference between Basic and General Purpose Droplets?

Basic Droplets use shared vCPUs, so performance can vary with neighbors, and they are the cheapest. General Purpose (and other dedicated types) give you vCPUs reserved only for you, with steady performance for production.

### How do you stop paying for a Droplet?

Destroy it. Powering it off still reserves its resources, so it keeps billing. Take a snapshot first if you may need it again.

### What is a Cloud Firewall in DigitalOcean?

A free, network-level firewall managed in the Control Panel. You define inbound and outbound rules (ports, IPs, tags) and apply them to Droplets by name or tag, similar to AWS security groups. Traffic is filtered before it reaches the Droplet.

### What is a Reserved IP?

A static public IP address that belongs to your account, not to a single Droplet. You can reassign it to another Droplet in the same region, for example to fail over to a standby server without changing DNS.
