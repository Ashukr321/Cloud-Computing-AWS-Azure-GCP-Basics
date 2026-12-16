# Amazon SQS (Simple Queue Service)

**Amazon SQS** is a fully managed **message queue**. One part of your system (the **producer**) puts messages into a queue, and another part (the **consumer**) takes them out and processes them **later, at its own pace**. This **decouples** services so a slow or failed component doesn't break the whole app.

> Analogy: a restaurant order rail. Waiters (producers) clip order tickets on the rail; cooks (consumers) take them one by one. If the kitchen is busy, tickets wait on the rail instead of being lost.

```mermaid
flowchart LR
    P1["🛒 Web app<br/>(producer)"] -->|"SendMessage"| Q["📬 SQS queue<br/>orders-queue"]
    P2["📱 Mobile API<br/>(producer)"] -->|"SendMessage"| Q
    Q -->|"ReceiveMessage"| C1["⚙️ Worker 1<br/>(consumer)"]
    Q -->|"ReceiveMessage"| C2["⚙️ Worker 2<br/>(consumer)"]
    C1 -->|"DeleteMessage<br/>when done"| Q
    Q -.->|"failed 5 times"| DLQ["☠️ Dead-letter queue"]
```

## Why use a queue?

- **Decoupling** — the producer doesn't need the consumer to be online.
- **Absorb spikes** — 10,000 orders arrive at once; workers process them steadily.
- **Reliability** — messages are stored redundantly across multiple AZs until processed.
- **Scale consumers independently** — add workers (or Lambda concurrency) when the queue grows.
- **Retry failed work** — unprocessed messages reappear; poison messages go to a DLQ.

## Standard vs FIFO queues

| | Standard | FIFO (`.fifo` suffix) |
|---|---|---|
| Ordering | **Best-effort** (may arrive out of order) | **Strict order** within a message group |
| Delivery | **At-least-once** (rarely, duplicates) | **Exactly-once processing** (deduplication) |
| Throughput | Nearly unlimited | 300 msg/s per API action (3,000 with batching; much higher in high-throughput mode) |
| Use for | Most workloads: emails, image processing, jobs | Payments, order state changes, anything where order matters |

Because standard queues can deliver a message twice, consumers should be **idempotent** (processing the same message twice gives the same result).

## Message lifecycle

```mermaid
sequenceDiagram
    participant P as Producer
    participant Q as SQS queue
    participant C as Consumer
    P->>Q: SendMessage (order #42)
    C->>Q: ReceiveMessage (long poll 20 s)
    Q-->>C: order #42 + receipt handle
    Note over Q: Message hidden for the<br/>visibility timeout (e.g. 30 s)
    alt Processed OK
        C->>Q: DeleteMessage (receipt handle)
        Note over Q: Gone for good ✅
    else Consumer crashed / timed out
        Note over Q: Timeout ends → message visible again<br/>→ another consumer retries
    end
```

## Key settings and terms

| Term | Meaning | Default / limit |
|---|---|---|
| **Visibility timeout** | How long a received message is hidden from other consumers | 30 s (0 s – 12 h). Set it longer than your processing time |
| **Message retention** | How long unprocessed messages are kept | 4 days (1 min – 14 days) |
| **Max message size** | Payload limit | 1 MiB (was 256 KB until 2025). For larger payloads store them in S3 and send a pointer (extended client library) |
| **Long polling** | `ReceiveMessage` waits up to 20 s for messages instead of returning empty | Set `WaitTimeSeconds=20` — fewer empty calls, lower cost |
| **Short polling** | Returns immediately, even if empty | Default (0 s) |
| **Delay queue / delay seconds** | Hide new messages for a while before delivery | 0 s (max 15 min) |
| **Dead-letter queue (DLQ)** | Queue that receives messages that failed `maxReceiveCount` times | You configure it (e.g. 5) |
| **Redrive** | Move messages from DLQ back to the source queue after fixing the bug | Console / API |
| **Batching** | Send/receive/delete up to 10 messages per call | Cheaper and faster |
| **Message group ID** (FIFO) | Messages with the same group are processed in order | — |
| **Deduplication ID** (FIFO) | Identical IDs within 5 minutes are delivered once | — |

## Common patterns

### SQS + Lambda

Lambda polls the queue for you and runs your function with batches of messages. It scales out automatically when the queue grows.

```mermaid
flowchart LR
    API["API Gateway / app"] --> Q["SQS"] --> L["λ Lambda<br/>batch of up to 10"] --> DB["DynamoDB / RDS"]
```

### SNS + SQS fan-out

One event, many independent consumers. See [Amazon SNS](./sns.md).

```mermaid
flowchart LR
    E["Order placed"] --> T["📣 SNS topic"]
    T --> Q1["SQS: email-queue"] --> W1["Send confirmation email"]
    T --> Q2["SQS: inventory-queue"] --> W2["Update stock"]
    T --> Q3["SQS: analytics-queue"] --> W3["Record analytics"]
```

### Auto Scaling workers on queue depth

Scale an EC2 [Auto Scaling Group](../02_Compute/load-balancing-and-auto-scaling.md) or ECS service using the CloudWatch metric `ApproximateNumberOfMessagesVisible` (backlog per instance).

## SQS vs SNS vs Kinesis vs EventBridge

| | SQS | SNS | Kinesis Data Streams | EventBridge |
|---|---|---|---|---|
| Model | Queue (pull) | Pub/sub (push) | Stream (pull, replayable) | Event bus (push, rules) |
| Consumers per message | **One** consumer processes it | **All** subscribers get a copy | Many consumers, each reads the stream | Many targets via rules |
| Message kept after read | Deleted when processed | Not stored | Kept for 24 h – 365 days (replay) | Not stored (archive optional) |
| Ordering | FIFO option | FIFO topics option | Per shard | No |
| Use for | Background jobs, decoupling, buffering | Notifications, fan-out | Real-time analytics, logs, clickstreams | Routing events between AWS services and SaaS |

## Try it with the AWS CLI

```bash
# Create a queue and a DLQ
aws sqs create-queue --queue-name orders-dlq
aws sqs create-queue --queue-name orders-queue

# Send a message
QURL=$(aws sqs get-queue-url --queue-name orders-queue --query QueueUrl --output text)
aws sqs send-message --queue-url $QURL --message-body '{"orderId":42,"total":499}'

# Receive with long polling
aws sqs receive-message --queue-url $QURL --wait-time-seconds 20 --max-number-of-messages 10

# Delete after processing (use the ReceiptHandle from the receive output)
aws sqs delete-message --queue-url $QURL --receipt-handle "AQEB..."

# How many messages are waiting?
aws sqs get-queue-attributes --queue-url $QURL --attribute-names ApproximateNumberOfMessages
```

Console: **SQS** → **Create queue** → Standard → name → (optional) set a dead-letter queue with max receives 5 → **Create**. Use **Send and receive messages** to test.

## Pricing (quick view)

- **Free tier:** 1 million requests per month, every month.
- After that: about **$0.40 per million** requests (Standard) and **$0.50 per million** (FIFO).
- Each 64 KB chunk of a payload counts as one request; batching 10 messages in one call counts as one request.
- Long polling reduces empty receives and cost.

## Interview Questions

### What is Amazon SQS?

A fully managed message queue service that lets producers send messages that consumers process asynchronously, decoupling components and buffering load.

### Standard vs FIFO queue?

Standard offers nearly unlimited throughput with at-least-once delivery and best-effort ordering. FIFO guarantees strict order within a message group and exactly-once processing, with lower throughput.

### What is the visibility timeout?

The period a received message stays hidden from other consumers. If the consumer doesn't delete it before the timeout ends, it becomes visible again and is retried.

### What is a dead-letter queue?

A queue that receives messages that failed processing more than `maxReceiveCount` times, so they can be inspected and redriven instead of blocking or looping forever.

### Long polling vs short polling?

Short polling returns immediately, often empty. Long polling waits up to 20 seconds for messages to arrive, reducing empty responses and cost. Long polling is recommended.

### SQS vs SNS?

SQS is a queue: consumers pull messages and each message is processed by one consumer. SNS is pub/sub: it pushes each message to all subscribers. They're often combined (SNS → multiple SQS queues) for fan-out.

### How do you handle duplicate messages in a standard queue?

Make consumers idempotent, for example by storing processed message IDs (or a business ID like `orderId`) and skipping ones already handled, or use a FIFO queue with deduplication.

### What is the maximum message size and retention?

1 MiB per message (256 KB before 2025), retained for 4 days by default and up to 14 days.
