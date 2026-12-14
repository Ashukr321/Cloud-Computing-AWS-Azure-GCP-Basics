# Create a Cloudflare Account

A Cloudflare account is **free** and needs only an **email address**. No credit card is required for the Free plan, DNS, CDN, SSL or the free tier of Workers and Pages. You only add a payment method when you buy a paid plan or turn on some developer products (for example R2).

```mermaid
flowchart LR
    A["1. Sign up<br/>email + password"] --> B["2. Verify email"]
    B --> C["3. Secure it<br/>2FA + backup codes"]
    C --> D["4. Choose a path"]
    D --> E["🌐 Add a domain<br/>(DNS, CDN, security)"]
    D --> F["⚙️ Workers & Pages<br/>(no domain needed)"]
```

## Before you start

- **An email address** you can access (it becomes your login and receives security alerts).
- **A strong, unique password**, or sign in with Google/Apple where the sign-up page offers it.
- **A domain** (optional) — needed to use Cloudflare DNS/CDN, but not to try Workers or Pages.
- **An authenticator app** (Google Authenticator, Microsoft Authenticator, Authy, 1Password…) for two-factor authentication.

## Step-by-step sign-up

1. Open <https://dash.cloudflare.com/sign-up>.
2. Enter your **email** and a **password** (or use a single sign-on option), then click **Sign up**.
3. Open the **verification email** from Cloudflare and click the link. Some features stay locked until the email is verified.
4. The dashboard asks what you want to do first. You can skip it or pick a path:
   - **Add a domain** → continue with [Add your domain to Cloudflare](./01-add-your-domain-to-cloudflare.md).
   - **Workers & Pages** → deploy a site or function on a free `*.workers.dev` / `*.pages.dev` subdomain.
5. You now land in the **Cloudflare dashboard** (<https://dash.cloudflare.com>), with one **account** created under your name.

## Do these right after signing in

### 1. Turn on two-factor authentication (2FA)

Your Cloudflare login controls your **DNS** — whoever gets in can redirect your whole website and email. Protect it:

1. Click the **profile icon** (top right) → **My Profile** → **Authentication**.
2. Under **Two-Factor Authentication**, add a **security key** (YubiKey, passkey) or a **mobile authenticator app** (scan the QR code, enter the 6-digit code).
3. **Save the backup codes** in a password manager or print them. They're the only way back in if you lose your phone.

### 2. Find your Account ID

Needed for Wrangler, Terraform and API calls. Open **Workers & Pages** (or any domain's **Overview** page) — the **Account ID** is shown on the right side. It's an ID, not a secret.

### 3. Create an API token (only if you'll automate)

Use **API tokens** with limited permissions — **not the Global API Key**, which has full access to everything.

1. **My Profile** → **API Tokens** → **Create Token**.
2. Start from a template, e.g. **Edit zone DNS**, and limit it to one zone.
3. Copy the token once and store it securely (password manager or secret store). Never commit it to Git.

```bash
# Verify a token works
curl -s https://api.cloudflare.com/client/v4/user/tokens/verify \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN"
```

### 4. Install Wrangler (optional, for Workers/Pages/R2)

Wrangler is Cloudflare's CLI (needs Node.js):

```bash
npm install -D wrangler
npx wrangler login        # opens the browser to authorize
npx wrangler whoami       # shows your account name and Account ID
```

### 5. Invite team members instead of sharing your login

**Manage Account** → **Members** → **Invite**. Give each person their own login and the smallest role they need (e.g. *Administrator Read Only*, *DNS*, *Billing*). Never share one email/password between people.

### 6. Set up notifications

**Notifications** → **Add** — useful free alerts include:
- **Passive origin monitoring** — tells you when your origin returns errors (521/522).
- **SSL/TLS certificate** events — certificate issued, renewed or failing.
- **Usage-based billing** — warns you before paid products (Workers Paid, R2…) cost more than you expect.

## Account structure

```mermaid
flowchart TB
    U["👤 User (your login)<br/>profile, 2FA, API tokens"] --> A["🏢 Account<br/>billing, members, Workers, R2, Zero Trust"]
    U -.->|"can be a member of"| A2["🏢 Another account<br/>(e.g. your company's)"]
    A --> Z1["🌐 Zone: example.com<br/>DNS, SSL, cache, WAF"]
    A --> Z2["🌐 Zone: myblog.in"]
    A --> W["⚙️ Workers, Pages, R2, KV, D1"]
```

| Level | What lives there | AWS equivalent |
|---|---|---|
| **User** | Your login, password, 2FA, personal API tokens | IAM user / root login |
| **Account** | Billing, members and roles, developer products, Zero Trust | AWS account |
| **Zone** | One domain and all its settings | Route 53 hosted zone + CloudFront settings |

One user can belong to several accounts (personal + company), and one account can hold many zones.

## Common problems

- **Verification email not arriving:** check spam/promotions, then use **Resend verification email** in the dashboard banner.
- **Locked out after losing your phone:** use a **backup code**. Without one, account recovery through Cloudflare support is slow and needs proof of ownership — so save the codes.
- **"Domain already exists in another account":** someone (maybe you, with another email) already added it. Cloudflare lets you add it anyway and verify ownership with a TXT record.
- **Can't use R2 or Workers Paid:** these need a payment method added in **Billing**, even for the free tier of R2.

## Cost safety for learners

- The **Free plan never charges you** — there is no per-GB CDN bill.
- Charges only come from things you explicitly buy: **Pro/Business plans**, **Workers Paid ($5/month)**, **R2 above the free tier**, **Load Balancing**, **Argo**, **Stream**, **Images**, extra **Zero Trust seats**, and **domains** bought through Cloudflare Registrar.
- Check **Manage Account → Billing** occasionally while learning.

## Interview Questions

### What do you need to create a Cloudflare account?

Just an email address and password (or SSO). No credit card is needed for the Free plan; a payment method is only required for paid plans and some developer products such as R2.

### What is the difference between a user, an account and a zone in Cloudflare?

A user is a person's login. An account is the container for billing, members and products, and can have many users. A zone is one domain inside an account, with its DNS records and settings.

### Why use API tokens instead of the Global API Key?

API tokens can be limited to specific permissions and zones and can be revoked individually, following least privilege. The Global API Key has full access to the whole account, so a leak is far more dangerous.

### Why is 2FA especially important on Cloudflare?

Cloudflare controls your DNS. An attacker with access could point your domain or email (MX records) anywhere, take over traffic, or issue certificates, so the login must be strongly protected.
