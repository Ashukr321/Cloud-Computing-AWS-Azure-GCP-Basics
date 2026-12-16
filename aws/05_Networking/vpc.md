# Amazon VPC (Virtual Private Cloud)

A **VPC** is your own **private, isolated network** inside AWS. You choose its IP range, split it into **subnets**, and control exactly how traffic gets in and out with **route tables**, **gateways**, **security groups** and **network ACLs**. Every EC2 instance, RDS database, load balancer and Lambda (when attached) lives inside a VPC.

> Analogy: AWS is a huge city. A VPC is your **gated campus** in it. Subnets are the **buildings** (some with a public entrance, some staff-only), route tables are the **signboards**, the Internet Gateway is the **main gate**, and security groups are the **door locks** on each room.

## The big picture

```mermaid
flowchart TB
    INET["🌐 Internet"] <--> IGW["Internet Gateway"]
    subgraph VPC["VPC 10.0.0.0/16 (ap-south-1)"]
        IGW
        subgraph AZA["Availability Zone A"]
            PUBA["Public subnet 10.0.1.0/24<br/>ALB · NAT Gateway · Bastion"]
            PRIVA["Private subnet 10.0.11.0/24<br/>EC2 app servers"]
            DBA["DB subnet 10.0.21.0/24<br/>RDS primary"]
        end
        subgraph AZB["Availability Zone B"]
            PUBB["Public subnet 10.0.2.0/24<br/>ALB"]
            PRIVB["Private subnet 10.0.12.0/24<br/>EC2 app servers"]
            DBB["DB subnet 10.0.22.0/24<br/>RDS standby"]
        end
        IGW <--> PUBA
        IGW <--> PUBB
        PUBA --> PRIVA
        PUBB --> PRIVB
        PRIVA --> DBA
        PRIVB --> DBB
        PRIVA -.->|"outbound only"| NAT["NAT Gateway"]
        PRIVB -.-> NAT
        NAT -.-> IGW
    end
```

This **3-tier layout across 2 AZs** is the standard production pattern: only the load balancer is public; app servers and databases are private.

## Core components

| Component | What it does | Scope |
|---|---|---|
| **VPC** | Isolated network with a CIDR block, e.g. `10.0.0.0/16` (65,536 IPs) | One Region (spans all its AZs) |
| **Subnet** | A slice of the VPC's IP range, e.g. `10.0.1.0/24` (256 IPs) | **One AZ** |
| **Route table** | Rules that decide where traffic from a subnet goes | Attached to subnets |
| **Internet Gateway (IGW)** | Connects the VPC to the internet (both directions) | One per VPC |
| **NAT Gateway** | Lets **private** subnets reach the internet **outbound only** (updates, APIs) | One AZ; lives in a public subnet |
| **Security Group (SG)** | Stateful firewall on each instance/ENI — **allow rules only** | Instance level |
| **Network ACL (NACL)** | Stateless firewall on the subnet — allow **and** deny rules | Subnet level |
| **Elastic IP** | Static public IPv4 address ([guide](./elastic-ip.md)) | Region |
| **ENI** | Elastic Network Interface — a virtual network card | AZ |
| **VPC Endpoint** | Private connection to AWS services (S3, DynamoDB, SQS…) without internet | VPC |
| **VPC Peering / Transit Gateway** | Connect VPCs together | Region / cross-Region |
| **VPC Flow Logs** | Logs of accepted/rejected traffic, for debugging and security | VPC / subnet / ENI |

## CIDR and IP addressing

**CIDR** notation = base IP + how many bits are fixed. Fewer fixed bits → more addresses.

| CIDR | Addresses | Typical use |
|---|---|---|
| `/16` (e.g. `10.0.0.0/16`) | 65,536 | Whole VPC (maximum size) |
| `/20` | 4,096 | Large subnet (EKS nodes) |
| `/24` (e.g. `10.0.1.0/24`) | 256 | Normal subnet |
| `/28` | 16 | Smallest allowed subnet |

- Use **private ranges** (RFC 1918): `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.
- AWS **reserves 5 IPs in every subnet**: the network address, `.1` (VPC router), `.2` (DNS), `.3` (future use) and the broadcast address. A `/24` gives **251** usable IPs.
- Plan ranges that **don't overlap** with other VPCs or your office network — overlapping CIDRs can't be peered or connected by VPN.

## Public vs private subnet

There's no "public" checkbox. A subnet is **public** only because of its **route table**:

| | Public subnet | Private subnet |
|---|---|---|
| Route `0.0.0.0/0` → | **Internet Gateway** | **NAT Gateway** (or none) |
| Instances get public IPs | Yes (auto-assign on) | No |
| Reachable from internet | Yes (if SG allows) | **No** |
| Can reach the internet | Yes | Outbound only, via NAT |
| Put here | ALB, NAT Gateway, bastion host | App servers, databases, caches |

Example route tables:

```text
Public route table                 Private route table
Destination     Target             Destination     Target
10.0.0.0/16     local              10.0.0.0/16     local
0.0.0.0/0       igw-0abc...        0.0.0.0/0       nat-0def...
```

`local` is automatic: every subnet in a VPC can talk to every other subnet in it.

## Security Groups vs Network ACLs

```mermaid
flowchart LR
    I["Internet"] --> NACL["🧱 NACL<br/>(subnet boundary)<br/>stateless, allow + deny"]
    NACL --> SG["🔒 Security Group<br/>(instance)<br/>stateful, allow only"]
    SG --> EC2["EC2"]
```

| | Security Group | Network ACL |
|---|---|---|
| Level | Instance / ENI | Subnet |
| State | **Stateful** — reply traffic is automatically allowed | **Stateless** — must allow return traffic (ephemeral ports 1024–65535) explicitly |
| Rules | Allow only | Allow **and** Deny |
| Rule order | All rules evaluated | Lowest number first; first match wins |
| Default | Deny all in, allow all out | Default NACL allows all |
| Can reference | Other security groups (e.g. "allow from ALB's SG") | Only CIDR ranges |
| Typical use | Main firewall for every resource | Extra layer: block a bad IP range for a whole subnet |

Best practice: chain security groups by **reference**, not by IP:

```text
alb-sg : inbound 443 from 0.0.0.0/0
app-sg : inbound 8080 from alb-sg
db-sg  : inbound 5432 from app-sg
```

## NAT Gateway vs Internet Gateway

| | Internet Gateway | NAT Gateway |
|---|---|---|
| Direction | Inbound + outbound | **Outbound only** |
| Used by | Public subnets | Private subnets |
| Cost | Free | ~$0.045/hour + ~$0.045/GB processed (≈ $32+/month each) |
| High availability | Built in | One per AZ for HA |

> 💸 NAT Gateways are a common surprise on learners' bills. For practice, use only public subnets or delete the NAT Gateway when done. Use **VPC endpoints** for S3/DynamoDB so that traffic doesn't go through NAT.

## Connecting VPCs and networks

```mermaid
flowchart TB
    subgraph Peering["VPC Peering (1-to-1)"]
        V1["VPC A"] <--> V2["VPC B"]
    end
    subgraph TGW["Transit Gateway (hub and spoke)"]
        T["Transit Gateway"]
        T <--> A1["VPC 1"]
        T <--> A2["VPC 2"]
        T <--> A3["VPC 3"]
        T <--> ON["🏢 Office (VPN / Direct Connect)"]
    end
```

| Option | Use for |
|---|---|
| **VPC Peering** | Connect two VPCs privately. Not transitive (A↔B and B↔C does not give A↔C) |
| **Transit Gateway** | Central hub for many VPCs and on-premises networks |
| **Site-to-Site VPN** | Encrypted tunnel over the internet to your office/data center |
| **Direct Connect** | Dedicated private fiber line to AWS (stable, high bandwidth) |
| **VPC Endpoints** | Reach AWS services privately: **Gateway endpoint** (S3, DynamoDB — free) or **Interface endpoint / PrivateLink** (most other services — hourly cost) |

## Default VPC

Every Region comes with a **default VPC** (`172.31.0.0/16`) with a public subnet in each AZ, an Internet Gateway and auto-assigned public IPs — so a new EC2 instance works immediately. It's fine for learning, but **production should use a custom VPC** with private subnets.

## Create a VPC (Console)

1. Open **VPC** → **Create VPC** → choose **VPC and more** (creates everything at once).
2. Name: `my-app`, IPv4 CIDR: `10.0.0.0/16`.
3. **Number of AZs:** 2. **Public subnets:** 2. **Private subnets:** 2.
4. **NAT gateways:** *None* for learning (or *1 per AZ* for production).
5. **VPC endpoints:** *S3 Gateway* (free).
6. Keep **DNS hostnames** and **DNS resolution** enabled → **Create VPC**.
7. The preview diagram shows the subnets, route tables and gateways it creates.

## Same thing with the AWS CLI

```bash
# VPC and subnets
VPC=$(aws ec2 create-vpc --cidr-block 10.0.0.0/16 --query Vpc.VpcId --output text)
PUB=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.0.1.0/24 --availability-zone ap-south-1a --query Subnet.SubnetId --output text)
PRIV=$(aws ec2 create-subnet --vpc-id $VPC --cidr-block 10.0.11.0/24 --availability-zone ap-south-1a --query Subnet.SubnetId --output text)

# Internet Gateway + public route
IGW=$(aws ec2 create-internet-gateway --query InternetGateway.InternetGatewayId --output text)
aws ec2 attach-internet-gateway --vpc-id $VPC --internet-gateway-id $IGW
RT=$(aws ec2 create-route-table --vpc-id $VPC --query RouteTable.RouteTableId --output text)
aws ec2 create-route --route-table-id $RT --destination-cidr-block 0.0.0.0/0 --gateway-id $IGW
aws ec2 associate-route-table --route-table-id $RT --subnet-id $PUB
aws ec2 modify-subnet-attribute --subnet-id $PUB --map-public-ip-on-launch
```

## Troubleshooting checklist: "I can't reach my EC2"

1. Is the instance in a **public subnet** (route `0.0.0.0/0 → igw-…`)?
2. Does it have a **public IP / Elastic IP**?
3. Does the **security group** allow the port (22, 80, 443) from your IP?
4. Does the **NACL** allow the port inbound **and** ephemeral ports outbound?
5. Is the OS firewall / web server actually listening?
6. Check **VPC Flow Logs** for `REJECT` entries.

## Interview Questions

### What is a VPC?

A logically isolated virtual network in an AWS Region where you define the IP range, subnets, routing and firewalls for your resources.

### What makes a subnet public?

Its route table has a route `0.0.0.0/0` pointing to an Internet Gateway. Instances also need a public IP to be reachable.

### Security Group vs NACL?

Security groups are stateful, instance-level, allow-only firewalls. NACLs are stateless, subnet-level, support allow and deny rules, and are evaluated in rule-number order.

### Why use a NAT Gateway?

So instances in private subnets can make outbound connections to the internet (software updates, external APIs) without being reachable from the internet.

### How many IPs are usable in a /24 subnet on AWS?

251 — AWS reserves 5 of the 256 addresses in every subnet.

### VPC Peering vs Transit Gateway?

Peering is a direct 1-to-1, non-transitive link between two VPCs. Transit Gateway is a central hub that connects many VPCs and on-premises networks with transitive routing.

### How do private instances access S3 without the internet?

Through a **Gateway VPC endpoint** for S3 added to the private route table. It's free and keeps traffic on the AWS network.

### Is a VPC regional or zonal?

A VPC is regional and spans all AZs in the Region. Each subnet belongs to exactly one AZ.
