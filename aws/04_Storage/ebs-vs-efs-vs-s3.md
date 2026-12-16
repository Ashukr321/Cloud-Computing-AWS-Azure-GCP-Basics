# EBS vs EFS vs S3 (AWS Storage Compared)

AWS has three main storage types. They solve different problems:

| | **EBS** — Elastic Block Store | **EFS** — Elastic File System | **S3** — Simple Storage Service |
|---|---|---|---|
| Type | **Block** storage (a virtual hard disk) | **File** storage (shared network folder, NFS) | **Object** storage (files + metadata via HTTP API) |
| Analogy | The SSD inside your laptop | A shared office network drive | Google Drive / Dropbox for apps |
| Attach to | **One EC2** instance (Multi-Attach for some io1/io2) | **Thousands** of EC2, ECS, EKS, Lambda at once | Accessed over HTTPS from anywhere |
| Scope | **One AZ** | **Region** (multi-AZ) or One Zone | **Region** (data in 3+ AZs) |
| Mounted as | Disk (`/dev/xvda` → `/`, `/data`) | Folder (`/mnt/efs`) via NFS | Not mounted (API, SDK, CLI, URL) |
| Size | You provision (1 GiB – 64 TiB) | Grows and shrinks automatically | Unlimited (object up to 5 TB) |
| Performance | Lowest latency, high IOPS | Good, scales with usage | Higher latency per request, massive throughput |
| OS support | Any (Linux, Windows) | Linux (NFS v4) | Any client with HTTP |
| Price (approx., us-east-1) | gp3 **~$0.08/GB-month** (provisioned) | Standard **~$0.30/GB-month** (used) | Standard **~$0.023/GB-month** (used) |
| Best for | Boot disks, databases, apps on one server | Shared content, CMS uploads, home dirs, containers sharing files | Backups, static websites, media, data lakes, logs |

```mermaid
flowchart TB
    subgraph EBS["EBS — block (1 instance, 1 AZ)"]
        E1["🖥️ EC2"] --- V1["💽 EBS volume"]
    end
    subgraph EFS["EFS — shared file system (many instances, many AZs)"]
        A1["🖥️ EC2 AZ-a"] --- F["📁 EFS /mnt/efs"]
        A2["🖥️ EC2 AZ-b"] --- F
        A3["📦 ECS / EKS / λ Lambda"] --- F
    end
    subgraph S3["S3 — object storage (anyone, via HTTPS API)"]
        C1["🖥️ App"] -->|"PUT / GET"| B["🪣 Bucket"]
        C2["🌐 Browser / CloudFront"] -->|"GET"| B
    end
```

## Block vs file vs object storage

| | Block | File | Object |
|---|---|---|---|
| Data unit | Fixed-size blocks | Files in folders (hierarchy) | Objects in a flat namespace (key + data + metadata) |
| Edit part of a file | ✅ Yes | ✅ Yes | ❌ No — upload the whole object again |
| Access | Attached disk | Network share (NFS/SMB) | HTTP API (`PUT`, `GET`, `DELETE`) |
| AWS service | EBS, instance store | EFS, FSx | S3 |

## Amazon EBS in detail

- A network-attached disk for EC2, replicated **within one AZ**.
- **Persists** after the instance stops (unlike **instance store**, which is lost on stop).
- To move to another AZ: take a **snapshot** (stored in S3) → create a volume from it in the new AZ.
- Can be **resized** and change type while in use (Elastic Volumes).
- **Encryption** with KMS; snapshots of encrypted volumes stay encrypted.

| Volume type | Kind | Use for |
|---|---|---|
| **gp3** ✅ default | General-purpose SSD (3,000 IOPS baseline; higher IOPS and throughput can be added — limits were raised in 2025, check current docs) | Boot volumes, most apps, dev/test |
| **gp2** | Older general-purpose SSD (IOPS tied to size) | Legacy — migrate to gp3 |
| **io2 Block Express / io1** | Provisioned IOPS SSD (up to 256,000 IOPS) | Critical databases needing steady high IOPS |
| **st1** | Throughput-optimized HDD | Big sequential data: logs, Kafka, data warehouses |
| **sc1** | Cold HDD | Rarely accessed data, lowest cost |

> ⚠️ An EBS volume left **unattached** still bills every month. Delete old volumes and snapshots after deleting instances.

## Amazon EFS in detail

- Fully managed **NFS** file system; mount it on many Linux instances at once.
- **Elastic:** no size to choose — pay only for what you store.
- **Storage classes:** Standard, **Infrequent Access** (IA), **Archive** — with **lifecycle policies** that move unused files automatically (big savings).
- **Throughput modes:** Elastic (recommended, scales automatically), Provisioned, Bursting.
- **Regional** (multi-AZ, high durability) or **One Zone** (cheaper, one AZ).
- Mount with **mount targets** (one per AZ) and security groups allowing NFS port **2049**.

```bash
sudo dnf install -y amazon-efs-utils          # Amazon Linux
sudo mkdir -p /mnt/efs
sudo mount -t efs -o tls fs-0123456789abcdef:/ /mnt/efs
```

For Windows file shares use **FSx for Windows File Server**; for HPC use **FSx for Lustre**.

## Amazon S3 in detail

See the full [Amazon S3 guide](./s3.md). Key points for the comparison:
- Objects in **buckets**, accessed by key (`photos/2026/cat.jpg`) over HTTPS.
- **11 nines (99.999999999%) durability** — data copied across at least 3 AZs.
- **Storage classes:** Standard, Intelligent-Tiering, Standard-IA, One Zone-IA, Glacier Instant/Flexible/Deep Archive.
- Can host **static websites** ([guide](./static-website-hosting-on-s3.md)) and sit behind [CloudFront](../05_Networking/cloudfront.md).
- Not a disk: you can't install an OS or run a database on it.

## Which one should I use?

```mermaid
flowchart TB
    Q{"What do you need?"} -->|"Disk for one EC2<br/>(OS, database)"| EBS["💽 EBS (gp3)"]
    Q -->|"Shared folder for<br/>many servers / containers"| EFS["📁 EFS"]
    Q -->|"Store files, backups, media,<br/>static site, data lake"| S3["🪣 S3"]
    Q -->|"Temporary scratch space,<br/>super fast, OK to lose"| IS["⚡ Instance store"]
    Q -->|"Windows file share"| FSX["FSx for Windows"]
```

| Scenario | Choose |
|---|---|
| Root disk of an EC2 instance | **EBS** |
| MySQL/PostgreSQL installed on EC2 | **EBS** (io2/gp3) |
| WordPress on 3 servers behind a load balancer sharing `wp-content/uploads` | **EFS** (or offload uploads to S3) |
| Kubernetes pods that need the same files (ReadWriteMany) | **EFS** |
| User-uploaded images and videos for a web app | **S3** (+ CloudFront) |
| Database backups and log archives | **S3** (+ Glacier lifecycle) |
| Static React website | **S3** + CloudFront |
| Machine-learning training data lake | **S3** |

## Interview Questions

### EBS vs EFS vs S3 in one line each?

EBS is a block disk for a single EC2 instance in one AZ; EFS is a shared, elastic NFS file system for many instances across AZs; S3 is unlimited, highly durable object storage accessed over an HTTP API.

### Can you attach one EBS volume to multiple instances?

Normally no — an EBS volume attaches to one instance in the same AZ. io1/io2 support Multi-Attach to up to 16 Nitro instances in the same AZ, but the application must handle concurrent writes (a cluster-aware file system).

### How do you move an EBS volume to another AZ or Region?

Create a snapshot, then create a new volume from that snapshot in the target AZ (or copy the snapshot to another Region first).

### What is the difference between EBS and instance store?

EBS is network storage that persists independently of the instance. Instance store is physically attached to the host — very fast, but data is lost when the instance stops or terminates.

### Why is S3 cheaper than EFS?

S3 is object storage optimized for durability and scale with simple HTTP access, while EFS provides a POSIX file system with low-latency shared access and file locking across many clients, which costs more to deliver.

### Can EFS be used with Windows?

No, EFS uses NFS and supports Linux. For Windows shared storage, use Amazon FSx for Windows File Server.
