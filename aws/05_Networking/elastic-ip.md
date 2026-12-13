# AWS Elastic IP Address

An **Elastic IP (EIP)** is a static, public IPv4 address that you own in your AWS account until you release it. You attach it to an EC2 instance (or a network interface) so the server keeps the same public IP forever.

## Why you need it

A normal EC2 public IP is **temporary**: it changes every time the instance is stopped and started. That breaks anything pointing at it — DNS A records, firewall allow-lists, SSH configs, webhooks.

| | Auto-assigned public IP | Elastic IP |
|---|---|---|
| Changes on stop/start | Yes | No |
| Belongs to | The instance | Your account |
| Can move to another instance | No | Yes, in seconds |
| Survives instance termination | No | Yes (until you release it) |

## Key terms

- **Allocate** — reserve a new Elastic IP from Amazon's pool (or your own BYOIP pool) into your account, in one Region.
- **Associate** — attach the EIP to an EC2 instance or an Elastic Network Interface (ENI).
- **Disassociate** — detach it; you still own it.
- **Release** — give it back to AWS; you lose that address.
- **Region-scoped** — an EIP lives in one Region and can only attach to resources in that Region.

## Pricing (important)

Since February 2024 AWS charges for **every public IPv4 address**, including Elastic IPs, whether attached or idle — about **$0.005 per hour (~$3.60/month)** per IP. Idle EIPs you forgot to release are a common surprise on the bill.

- Release EIPs you no longer use.
- Default limit: **5 Elastic IPs per Region** (can be raised with a Service Quotas request).

## Create and attach an Elastic IP (Console)

1. Open **EC2** → left menu **Network & Security** → **Elastic IPs**.
2. Click **Allocate Elastic IP address** → keep **Amazon's pool of IPv4 addresses** → **Allocate**.
3. Select the new IP → **Actions** → **Associate Elastic IP address**.
4. Resource type **Instance** → choose your instance (and private IP if it has several) → **Associate**.
5. Open the instance — its **Public IPv4 address** now shows the Elastic IP.

## Same thing with the AWS CLI

```bash
# 1. Allocate
aws ec2 allocate-address --domain vpc
# → note the AllocationId, e.g. eipalloc-0abc123...

# 2. Associate with an instance
aws ec2 associate-address --instance-id i-0123456789abcdef0 --allocation-id eipalloc-0abc123

# 3. List your Elastic IPs
aws ec2 describe-addresses

# 4. Detach (you still own it, and it still bills)
aws ec2 disassociate-address --association-id eipassoc-0def456

# 5. Release (gone for good, billing stops)
aws ec2 release-address --allocation-id eipalloc-0abc123
```

## Common use cases

- Point a domain at a single EC2 server: Route 53 **A record** → Elastic IP (see [Route 53 in-depth guide](./route-53-in-depth-devops-guide.md)).
- Fast failover: move the EIP from a broken instance to a healthy standby.
- Give a NAT Gateway a fixed outbound IP so third-party APIs can allow-list it.
- Keep a stable IP for SSH or a client's firewall rules.

## When NOT to use it

- Behind a **load balancer** (ALB) — point DNS at the ALB with a Route 53 Alias record instead.
- For many servers — use a load balancer or IPv6 rather than one EIP per instance.
- Just to "save" an IP you don't need — it costs money even while idle.

## Interview quick answers

- **What is an Elastic IP?** A static public IPv4 address owned by your account that you can attach to and move between EC2 instances in one Region.
- **Does the public IP change on reboot?** No. It changes on **stop/start**. With an Elastic IP it never changes.
- **Is an Elastic IP free?** No. Every public IPv4 address, attached or not, is billed hourly.
- **Can you move an EIP to another Region?** No, EIPs are Region-specific.
