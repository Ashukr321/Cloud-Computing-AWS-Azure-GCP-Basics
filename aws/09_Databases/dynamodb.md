# Amazon DynamoDB

**Amazon DynamoDB** is a fully managed, **serverless NoSQL** database for **key-value and document** data. It gives single-digit-millisecond responses at any scale, with no servers, no patching and no connection limits. It's used for shopping carts, user profiles, sessions, gaming leaderboards, IoT data and serverless apps.

## SQL (RDS) vs NoSQL (DynamoDB)

| | RDS (relational) | DynamoDB (NoSQL) |
|---|---|---|
| Data model | Tables with fixed columns, relations, **joins** | Items (JSON-like) accessed by **key**, flexible attributes |
| Query language | SQL | API (`GetItem`, `Query`, `PutItem`) or PartiQL |
| Schema | Fixed, migrations needed | Only the key is fixed |
| Scaling | Vertical (bigger instance) + read replicas | Horizontal, automatic, virtually unlimited |
| Servers | DB instances you size | **Serverless** |
| Connections | Limited (pooling needed) | HTTP API — no connection limits |
| Design approach | Model data first, query anything | **Design for your access patterns first** |
| Best for | Complex queries, reporting, transactions across tables | High-scale, predictable key-based access |

## Core concepts

```mermaid
flowchart TB
    T["📋 Table: Orders"] --> I1["Item<br/>PK: customerId = C1<br/>SK: orderDate = 2026-12-01<br/>total = 499, status = SHIPPED"]
    T --> I2["Item<br/>PK: customerId = C1<br/>SK: orderDate = 2026-12-10<br/>total = 120, coupon = NEW10"]
    T --> I3["Item<br/>PK: customerId = C2<br/>SK: orderDate = 2026-12-05<br/>total = 899"]
```

| Term | Meaning | SQL equivalent |
|---|---|---|
| **Table** | Collection of items | Table |
| **Item** | One record (max **400 KB**) | Row |
| **Attribute** | A field; items can have different attributes | Column |
| **Partition key (PK)** | Required key; its hash decides which partition stores the item | Primary key (part) |
| **Sort key (SK)** | Optional second key; orders items with the same PK and allows range queries | Composite primary key |
| **Primary key** | PK alone, or PK + SK — must be unique | Primary key |
| **GSI (Global Secondary Index)** | Alternate PK/SK to query by other attributes; can be added anytime | Index |
| **LSI (Local Secondary Index)** | Same PK, different SK; must be created with the table | Index |
| **Query** | Fetch items by PK (+ SK condition) — **fast, efficient** | `WHERE pk = ? AND sk BETWEEN …` |
| **Scan** | Read the **whole table** — slow and expensive, avoid | `SELECT *` without index |
| **TTL** | Auto-delete items after a timestamp (free) | Scheduled cleanup job |
| **Streams** | Ordered change log of item changes → trigger Lambda | CDC / triggers |

**Choosing a partition key:** pick something with **many distinct values** and evenly spread traffic (`userId`, `orderId`). A key like `status` with 3 values creates **hot partitions**.

## Capacity modes

| | On-demand ✅ (default) | Provisioned |
|---|---|---|
| How you pay | Per request (read/write request units) | Per hour for capacity you reserve (RCU/WCU) |
| Scaling | Instant, automatic | Auto scaling between min and max |
| Best for | New apps, spiky or unknown traffic, learning | Steady, predictable traffic (cheaper at scale) |

Units:
- **1 RCU** = 1 strongly consistent read/sec (or 2 eventually consistent) of up to 4 KB.
- **1 WCU** = 1 write/sec of up to 1 KB.

## Consistency

| | Eventually consistent (default) | Strongly consistent |
|---|---|---|
| Returns | May miss a write from the last ~second | Always the latest data |
| Cost | Half the read cost | Full read cost |
| Works on GSIs | Yes | No (GSIs are eventually consistent) |

DynamoDB also supports **ACID transactions** (`TransactWriteItems`) across up to 100 items.

## Features

| Feature | What it does |
|---|---|
| **Global Tables** | Multi-Region, multi-active replication (active-active) |
| **DAX** | In-memory cache in front of DynamoDB → microsecond reads |
| **Point-in-time recovery (PITR)** | Restore to any second in the last 35 days |
| **On-demand backups** | Full backups with no performance impact |
| **Streams + Lambda** | React to every insert/update/delete |
| **TTL** | Expire sessions, logs, temporary data automatically |
| **Encryption** | Always encrypted at rest (AWS-owned or KMS keys) |
| **Export to S3** | Analyze with Athena without touching the table |

```mermaid
flowchart LR
    API["API Gateway"] --> L["λ Lambda"]
    L -->|"PutItem / Query"| D["🗄️ DynamoDB table"]
    D -->|"Streams"| L2["λ Lambda<br/>send email, update search"]
    D -->|"Global Tables"| D2["🗄️ Replica in another Region"]
```

## Create a table and use it (CLI)

```bash
# Create a table: PK = customerId, SK = orderDate, on-demand
aws dynamodb create-table \
  --table-name Orders \
  --attribute-definitions AttributeName=customerId,AttributeType=S AttributeName=orderDate,AttributeType=S \
  --key-schema AttributeName=customerId,KeyType=HASH AttributeName=orderDate,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST

# Insert an item
aws dynamodb put-item --table-name Orders \
  --item '{"customerId":{"S":"C1"},"orderDate":{"S":"2026-12-01"},"total":{"N":"499"},"status":{"S":"SHIPPED"}}'

# Get one item by full key
aws dynamodb get-item --table-name Orders \
  --key '{"customerId":{"S":"C1"},"orderDate":{"S":"2026-12-01"}}'

# Query all December orders for customer C1
aws dynamodb query --table-name Orders \
  --key-condition-expression "customerId = :c AND begins_with(orderDate, :m)" \
  --expression-attribute-values '{":c":{"S":"C1"},":m":{"S":"2026-12"}}'
```

Console: **DynamoDB** → **Create table** → enter table name, partition key, sort key → keep **On-demand** → **Create**. Then **Explore items** to add and query data.

## Pricing (quick view)

- **On-demand:** pay per million read/write request units, plus **storage per GB-month** (first 25 GB free).
- **Always free tier:** 25 GB storage + 25 provisioned RCU and 25 WCU (enough for ~200 million requests/month on provisioned mode).
- Extra costs: backups, PITR, Global Tables replication, DAX nodes, Streams reads beyond free tier.

## When to use / not use DynamoDB

✅ Use it for: serverless apps, high-traffic key-value lookups, sessions, carts, leaderboards, IoT, event data, anything needing massive scale with simple access patterns.

❌ Avoid it for: ad-hoc reporting and complex joins, unknown future query patterns, heavy analytics (use RDS/Aurora, Redshift or Athena instead).

## Interview Questions

### What is DynamoDB?

A fully managed, serverless NoSQL key-value and document database that delivers single-digit-millisecond performance at any scale.

### Partition key vs sort key?

The partition key is hashed to decide where an item is stored and must be given for every query. The sort key is optional and orders items sharing a partition key, enabling range queries like "orders between two dates".

### Query vs Scan?

Query reads only items with a given partition key (efficient). Scan reads every item in the table and filters afterward (slow and costly) — avoid it in production paths.

### GSI vs LSI?

A GSI has a different partition and sort key, can be created anytime and is eventually consistent. An LSI keeps the same partition key with a different sort key and must be created with the table.

### On-demand vs provisioned capacity?

On-demand charges per request and scales instantly — best for unpredictable traffic. Provisioned charges for reserved RCU/WCU per hour with auto scaling — cheaper for steady, predictable workloads.

### What is a hot partition?

When one partition key value gets far more traffic than others, overloading the partition that holds it. Avoid it by choosing high-cardinality keys or adding a random suffix (write sharding).

### What is DAX?

DynamoDB Accelerator: a managed in-memory cache that reduces read latency from milliseconds to microseconds for read-heavy workloads.

### What is the maximum item size?

400 KB. Store larger objects in S3 and keep the S3 key in DynamoDB.
