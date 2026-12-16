<p align="center">
  <img src="banner.svg" alt="Cloud Computing Basics: AWS, Azure, GCP and DevOps notes" width="100%">
</p>

<p align="center">
  <img alt="AWS" src="https://img.shields.io/badge/AWS-notes-FF9900?logo=amazonwebservices&logoColor=white">
  <img alt="GCP" src="https://img.shields.io/badge/GCP-notes-34A853?logo=googlecloud&logoColor=white">
  <img alt="DigitalOcean" src="https://img.shields.io/badge/DigitalOcean-notes-0080FF?logo=digitalocean&logoColor=white">
  <img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-notes-F38020?logo=cloudflare&logoColor=white">
  <img alt="Azure" src="https://img.shields.io/badge/Azure-coming%20soon-0078D4">
  <img alt="Next.js" src="https://img.shields.io/badge/docs%20site-Next.js-000000?logo=nextdotjs&logoColor=white">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-brightgreen">
</p>

# Cloud Computing Basics

Beginner-friendly notes for learning the cloud from zero: **cloud fundamentals, AWS, Google Cloud, DigitalOcean, Cloudflare and (soon) Azure**. Every topic is written in plain English with tables, Mermaid diagrams and **interview questions**, plus free certification and YouTube study guides for a DevOps / cloud job switch.

The notes also run as a **searchable docs website** (Next.js) with a sidebar, search, diagrams and Q&A accordions.

## What's inside

| Section | Topics |
|---|---|
| ☁️ [Fundamentals of Cloud](./fundamental%20of%20cloud/README.md) | What cloud is, IaaS / PaaS / SaaS, virtualization, web services, economics, security and migration |
| 🟠 **AWS** | [Account setup](./aws/01_Getting_Started/00-create-an-aws-account.md), [AWS CLI](./aws/01_Getting_Started/aws-cli-on-windows.md), [Regions & AZs](./aws/01_Getting_Started/regions-and-availability-zones.md), [EC2](./aws/02_Compute/ec2.md), [Elastic Beanstalk](./aws/02_Compute/elastic-beanstalk.md), [Load Balancing & Auto Scaling](./aws/02_Compute/load-balancing-and-auto-scaling.md), [Lambda](./aws/03_Serverless/lambda.md), [API Gateway](./aws/03_Serverless/api-gateway.md), [Amplify](./aws/03_Serverless/amplify.md), [S3](./aws/04_Storage/s3.md), [Static hosting on S3](./aws/04_Storage/static-website-hosting-on-s3.md), [EBS vs EFS vs S3](./aws/04_Storage/ebs-vs-efs-vs-s3.md), [VPC](./aws/05_Networking/vpc.md), [Route 53](./aws/05_Networking/route-53.md), [CloudFront](./aws/05_Networking/cloudfront.md), [Elastic IP](./aws/05_Networking/elastic-ip.md), [Domain vs IP](./aws/05_Networking/domain-vs-ip-address.md), [IAM](./aws/06_Security_and_Identity/iam.md), [Cognito](./aws/06_Security_and_Identity/cognito.md), [SNS](./aws/07_Messaging_and_Streaming/sns.md), [SQS](./aws/07_Messaging_and_Streaming/sqs.md), [Kinesis](./aws/07_Messaging_and_Streaming/kinesis.md), [CloudWatch](./aws/08_Monitoring/cloudwatch.md), [RDS](./aws/09_Databases/rds.md), [DynamoDB](./aws/09_Databases/dynamodb.md) |
| 🟢 [Google Cloud (GCP)](./gcp/README.md) | GCP overview and AWS comparison, [account setup](./gcp/01_Getting_Started/00-create-a-gcp-account.md), [Cloud Console](./gcp/01_Getting_Started/01-google-cloud-console.md), [folders](./gcp/01_Getting_Started/02-folders-and-resource-hierarchy.md), [beginner questions](./gcp/01_Getting_Started/03-gcp-beginner-questions.md), [free tier services](./gcp/gcp-free-tier-services/gcp-free-tier-services.md) |
| 🌊 [DigitalOcean](./digitalocean/README.md) | Overview and AWS comparison, [account setup](./digitalocean/01_Getting_Started/00-create-a-digitalocean-account.md), [Droplets](./digitalocean/01_Getting_Started/01-droplets.md), [key terminologies](./digitalocean/01_Getting_Started/02-key-terminologies.md), [Control Panel](./digitalocean/01_Getting_Started/03-digitalocean-control-panel.md) |
| 🟧 [Cloudflare](./cloudflare/README.md) | Overview and AWS comparison, [account setup](./cloudflare/01_Getting_Started/00-create-a-cloudflare-account.md), [add your domain](./cloudflare/01_Getting_Started/01-add-your-domain-to-cloudflare.md), [how Cloudflare works (deep dive)](./cloudflare/01_Getting_Started/02-how-cloudflare-works.md), [key terminologies](./cloudflare/01_Getting_Started/03-key-terminologies.md), [S3 + Cloudflare CDN](./cloudflare/01_Getting_Started/04-s3-with-cloudflare-cdn.md) |
| 🔵 [Azure](./azure/README.md) | Coming soon |

### 🎓 Certification and learning guides

| | Free certification courses | YouTube resources |
|---|---|---|
| **AWS** | [Free AWS certification courses](./aws/certifications/free-aws-certification-courses.md) | [YouTube for learning AWS](./aws/learning-resources/youtube-for-learning-aws.md) |
| **GCP** | [Free GCP certification courses](./gcp/certifications/free-gcp-certification-courses.md) | [YouTube for learning GCP](./gcp/learning-resources/youtube-for-learning-gcp.md) |

## Suggested learning path

```mermaid
flowchart LR
    A["Cloud fundamentals"] --> B["AWS core:<br/>IAM, EC2, S3, VPC"]
    B --> C["Serverless & networking:<br/>Lambda, API Gateway, Route 53"]
    C --> D["Monitoring & messaging:<br/>CloudWatch, SNS, Kinesis"]
    D --> E["GCP & compare clouds"]
    E --> F["Certification:<br/>AWS SAA / GCP ACE"]
```

1. Start with **Fundamentals of Cloud** to learn the vocabulary.
2. Create a free account and set a **billing alert** before touching any service.
3. Work through AWS folder by folder (`01_Getting_Started` → `09_Databases`), doing each hands-on step.
4. Read the GCP and DigitalOcean sections to see how other clouds do the same things, and the Cloudflare section to put a CDN and security in front of your apps.
5. Pick a certification and follow its free study plan.

Each note ends with an **Interview Questions** section for quick revision.

## Run the docs website locally

Requires Node.js (see `website/.nvmrc`).

```bash
cd website
npm install
npm run dev
```

Open <http://localhost:3000>. The site reads the Markdown folders in this repo at build time, so any new `.md` file under `aws/`, `gcp/`, `digitalocean/`, `cloudflare/`, `azure/` or `fundamental of cloud/` appears in the sidebar automatically.

```bash
npm run build && npm run start   # production build
```

## Project structure

```text
.
├── fundamental of cloud/   # Cloud basics, syllabus-based notes
├── aws/                    # AWS notes, grouped by area (01_Getting_Started … 09_Databases)
│   ├── certifications/     # Free AWS certification study guide
│   └── learning-resources/ # YouTube channels and courses
├── gcp/                    # Google Cloud notes, free tier, certifications, YouTube
├── digitalocean/           # DigitalOcean notes: account, Droplets, AWS comparison
├── cloudflare/             # Cloudflare notes: DNS, CDN, SSL, security, Workers, key terms
├── azure/                  # Azure notes (coming soon)
└── website/                # Next.js docs site that renders these notes
```

## Contributing

Found a mistake or want to add a topic? Pull requests are welcome.

- Keep the style: plain English, short sections, tables, a Mermaid diagram where it helps, and an `## Interview Questions` section with `###` questions.
- Put new notes in the matching provider folder; number folders (`09_...`) to control the sidebar order.
- Free tier limits, exam prices and course links change often, so link to the official page for anything time-sensitive.

## License

[MIT](./LICENSE) © 2026 Ashutosh Kumar

If these notes help you, consider giving the repo a ⭐.
