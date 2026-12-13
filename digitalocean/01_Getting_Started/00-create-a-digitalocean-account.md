# Create a DigitalOcean Account

To use DigitalOcean you need an **email (or a Google/GitHub login)** and a **payment method**. New accounts usually get **free credit for a limited time** (for example US$200 for 60 days); check <https://www.digitalocean.com/pricing> for the current offer, as it changes.

## Before you start

- **An email address**, or a Google or GitHub account to sign in with.
- **A debit/credit card or PayPal** that allows international/online payments. DigitalOcean may place a small temporary charge to verify it.
- In India, card payments may need an e-mandate (auto-pay) approval from your bank.

## Step-by-step sign-up

1. Open <https://www.digitalocean.com> and choose **Sign up**.
2. Sign up with email, Google or GitHub, and verify your email address.
3. Answer the short questions about what you plan to build (they only customize the dashboard).
4. Add a **payment method**. This verifies your identity and activates the free credit.
5. You land in the **Control Panel** (<https://cloud.digitalocean.com>) with a default team and a first project.

## Do these right after signing in

1. **Turn on two-factor authentication:** avatar (top right) → **My Account** → **Security** → *Enable two-factor authentication*. This login controls your servers and billing.
2. **Add an SSH key:** **Settings** → **Security** → *Add SSH Key*. Generate one on Windows with:

   ```powershell
   ssh-keygen -t ed25519
   ```

   Then paste the contents of `~/.ssh/id_ed25519.pub`. Droplets created with this key accept SSH logins without a password.
3. **Set a billing alert:** **Billing** → *Billing alerts* → set an amount (for example US$5). Alerts only email you; they do not stop spending.
4. **Install the `doctl` CLI** (optional). Create a personal access token under **API** → *Generate New Token*, then:

   ```powershell
   doctl auth init
   doctl account get
   ```

## Common problems

- **Card declined:** enable international/online transactions, try another card, or use PayPal.
- **Account under review or locked:** new accounts are sometimes held for manual checks. Answer the support email; using a real name and address that match your card avoids most holds.
- **Free credit not showing:** the offer is for new customers only and is applied after a valid payment method is added.

## Cost safety for learners

- A **powered-off Droplet is still billed**, because its CPU, RAM and disk stay reserved. **Destroy** it when you are done (take a snapshot first if you want to keep it).
- Snapshots, Volumes, Reserved IPs not attached to a Droplet, load balancers and databases also bill while they exist.
- Check **Billing** weekly while learning; the current month's usage is shown there.

## Interview Questions

### What do you need to create a DigitalOcean account?

An email (or Google/GitHub login) and a payment method such as a card or PayPal. New customers usually get free credit for a limited time.

### Is a powered-off Droplet free?

No. Powering off keeps the Droplet's resources reserved, so it is billed the same. To stop paying you must destroy it; a snapshot lets you recreate it later at a small storage cost.

### What is `doctl`?

The official DigitalOcean command-line tool. After `doctl auth init` with an API token, you can create and manage Droplets, Kubernetes clusters, databases and more from the terminal or scripts.
