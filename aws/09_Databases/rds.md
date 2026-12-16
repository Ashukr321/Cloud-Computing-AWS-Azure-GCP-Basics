# Amazon RDS (Relational Database Service)

**Amazon RDS** is a **managed relational (SQL) database** service. You choose an engine and size; AWS handles installation, patching, backups, failover and monitoring. You just connect with your normal SQL client or app.

Supported engines: **PostgreSQL, MySQL, MariaDB, Oracle, SQL Server, IBM Db2**, and **Amazon Aurora** (AWS's own MySQL/PostgreSQL-compatible engine).

## Self-managed (EC2) vs RDS

| Task | Database on EC2 | Amazon RDS |
|---|---|---|
| Install and configure DB | You | AWS |
| OS and DB patching | You | AWS (in a maintenance window you choose) |
| Backups and point-in-time restore | You script it | Automatic |
| High availability / failover | You build replication | One checkbox: **Multi-AZ** |
| Scaling storage | Manual | Storage autoscaling |
| SSH / OS access | Yes | **No** |
| Your job | Everything | Schema, queries, indexes, users, sizing |

## Architecture

```mermaid
flowchart TB
    APP["🖥️ App servers<br/>(private subnets)"] -->|"writes + reads"| P["🟢 Primary<br/>AZ-a"]
    P -->|"synchronous replication"| S["🟡 Standby (Multi-AZ)<br/>AZ-b — no traffic"]
    P -->|"asynchronous replication"| R1["🔵 Read replica 1"]
    P -->|"asynchronous replication"| R2["🔵 Read replica 2<br/>(can be another Region)"]
    APP -.->|"read-only queries"| R1
    APP -.->|"read-only queries"| R2
    P --> B["💾 Automated backups<br/>+ snapshots in S3"]
```

### Multi-AZ vs Read Replicas (classic interview question)

| | Multi-AZ (standby) | Read Replica |
|---|---|---|
| Purpose | **High availability / disaster recovery** | **Read scaling / performance** |
| Replication | **Synchronous** | **Asynchronous** (slight lag) |
| Serves traffic? | No (standby only)* | Yes, read-only queries |
| Failover | **Automatic**, ~1–2 minutes, same endpoint | Manual promotion to standalone DB |
| Location | Another AZ, same Region | Same AZ, other AZ or **other Region** |
| Endpoint | Same DB endpoint | Its own endpoint |

\* The newer **Multi-AZ DB cluster** option has two readable standbys.

## Key concepts

| Term | Meaning |
|---|---|
| **DB instance** | One database server with a class (size), e.g. `db.t4g.micro`, `db.r6g.large` |
| **Endpoint** | Hostname your app connects to, e.g. `mydb.abc123.ap-south-1.rds.amazonaws.com:5432` |
| **DB subnet group** | The private subnets (2+ AZs) RDS may use |
| **Parameter group** | DB engine settings (like `my.cnf` / `postgresql.conf`) |
| **Option group** | Extra engine features (Oracle/SQL Server) |
| **Automated backups** | Daily snapshot + transaction logs; **point-in-time restore** within the retention period (1–35 days) |
| **Manual snapshot** | Backup you take yourself; kept until you delete it |
| **Storage types** | gp3 (general SSD), io1/io2 (provisioned IOPS), magnetic (legacy) |
| **Storage autoscaling** | Grows disk automatically when it's nearly full |
| **Encryption at rest** | KMS encryption — must be chosen **at creation** |
| **RDS Proxy** | Connection pooling, great for Lambda and many short connections |
| **Performance Insights** | Shows which queries are slow / consuming load |
| **IAM DB authentication** | Log in with IAM tokens instead of passwords (MySQL/PostgreSQL) |

## Amazon Aurora

Aurora is AWS's cloud-native engine, compatible with MySQL and PostgreSQL.

| | RDS (MySQL/PostgreSQL) | Aurora |
|---|---|---|
| Storage | EBS volume per instance | Shared distributed storage, **6 copies across 3 AZs** |
| Performance | Standard | Up to ~5× MySQL / ~3× PostgreSQL (AWS claim) |
| Read replicas | Up to 15 (engine dependent) | Up to 15, very low lag, share the same storage |
| Failover | ~1–2 min | Usually < 30 s |
| Storage growth | You size it (or autoscale) | Grows automatically up to 128 TiB |
| Serverless | No | **Aurora Serverless v2** — scales capacity automatically |
| Global | Cross-Region replicas | **Aurora Global Database** (< 1 s replication) |
| Cost | Lower | ~20% higher per instance-hour |

## Create an RDS PostgreSQL database (Console)

1. Open **RDS** → **Create database** → **Standard create**.
2. Engine: **PostgreSQL**. Template: **Free tier** (for learning).
3. DB instance identifier: `mydb`. Master username: `postgres`. Choose **Manage master credentials in AWS Secrets Manager** (or set a strong password).
4. Instance class: `db.t4g.micro` (or `db.t3.micro`). Storage: 20 GB gp3.
5. **Connectivity:** choose your [VPC](../05_Networking/vpc.md), **Public access: No**, security group `db-sg` allowing **5432 only from `app-sg`**.
6. Additional configuration: initial database name `appdb`, backups 7 days, encryption enabled.
7. **Create database** (takes ~5–10 minutes). Copy the **endpoint**.

Connect from an EC2 instance in the same VPC:

```bash
psql -h mydb.abc123.ap-south-1.rds.amazonaws.com -U postgres -d appdb
```

## Useful AWS CLI commands

```bash
aws rds describe-db-instances --query "DBInstances[].{Id:DBInstanceIdentifier,Status:DBInstanceStatus,Endpoint:Endpoint.Address}"
aws rds create-db-snapshot --db-instance-identifier mydb --db-snapshot-identifier mydb-before-upgrade
aws rds create-db-instance-read-replica --db-instance-identifier mydb-replica --source-db-instance-identifier mydb
aws rds stop-db-instance --db-instance-identifier mydb   # stops for up to 7 days, then auto-starts
```

## Pricing (quick view)

- You pay for **instance hours** + **storage (GB-month)** + **backup storage beyond DB size** + **data transfer** + **Multi-AZ doubles instance cost**.
- **Free tier** (eligible accounts): 750 hours/month of a micro instance (Single-AZ) + 20 GB storage + 20 GB backups for 12 months (check current terms).
- A **stopped** RDS instance still bills for storage, and it **auto-starts after 7 days**. Delete it (take a final snapshot) when done learning.
- Reserved Instances (1 or 3 years) save up to ~60–70% for steady workloads.

## Best practices

- Put RDS in **private subnets**; never enable public access in production.
- Use **Multi-AZ** for production; **read replicas** for read-heavy apps.
- Enable **encryption**, **automated backups**, **deletion protection**.
- Store credentials in **Secrets Manager**, not in code.
- Use **RDS Proxy** with Lambda to avoid exhausting connections.

## Interview Questions

### What is Amazon RDS?

A managed relational database service that runs engines like PostgreSQL, MySQL, MariaDB, Oracle, SQL Server and Aurora, handling provisioning, patching, backups and failover for you.

### Multi-AZ vs Read Replica?

Multi-AZ is for high availability: a synchronous standby in another AZ with automatic failover. Read replicas are for scaling reads: asynchronous copies that serve read-only queries and can be in other Regions.

### Can you SSH into an RDS instance?

No. RDS is managed; you only access the database engine through its endpoint. (RDS Custom for Oracle/SQL Server is the exception.)

### What is point-in-time recovery?

Restoring the database to any second within the backup retention period, using automated daily snapshots plus transaction logs. It creates a new DB instance.

### What is Aurora and how is it different from RDS MySQL?

Aurora is AWS's MySQL/PostgreSQL-compatible engine with a distributed storage layer (6 copies across 3 AZs), faster failover, up to 15 low-lag replicas, automatic storage growth and options like Serverless v2 and Global Database.

### How do you encrypt an existing unencrypted RDS database?

Take a snapshot, copy the snapshot with encryption enabled, then restore a new DB instance from the encrypted snapshot.

### When would you use DynamoDB instead of RDS?

When you need massive scale with predictable single-digit-millisecond key-value access and flexible schema, rather than complex joins and transactions across tables. See [DynamoDB](./dynamodb.md).
