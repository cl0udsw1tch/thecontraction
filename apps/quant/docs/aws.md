# AWS setup

The project stores historical market data (Parquet) in S3 in **its own AWS account**. Other AWS accounts may be configured on a developer's machine (e.g. a default `~/.aws` profile for work), so the project never uses the default credential chain.

## Rules

- **Credentials live only in `services/backend/.env`** (gitignored), under `AWS__*` names. They are never read from `~/.aws` or exported `AWS_*` variables.
- **Run AWS CLI commands through the wrapper:** `.venv/bin/bayes-broker-aws <aws arguments>`. It hides `~/.aws` from the CLI, checks the caller's account, and refuses to run unless it is `AWS__ACCOUNT_ID`.
- **Use least privilege:** the access key belongs to a dedicated IAM user whose policy only reaches the market-data bucket.

## One-time setup

1. **Create an IAM user** in the project's AWS account, e.g. `bayes-broker-dev`, without console access.
2. **Attach this inline policy.** If `bayes-broker-market-data` is already taken (S3 bucket names are global), pick another name and use it everywhere below.

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       {
         "Sid": "MarketDataBucket",
         "Effect": "Allow",
         "Action": [
           "s3:CreateBucket",
           "s3:ListBucket",
           "s3:GetBucketLocation",
           "s3:GetBucketPublicAccessBlock",
           "s3:PutBucketPublicAccessBlock",
           "s3:GetEncryptionConfiguration"
         ],
         "Resource": "arn:aws:s3:::bayes-broker-market-data"
       },
       {
         "Sid": "MarketDataObjects",
         "Effect": "Allow",
         "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
         "Resource": "arn:aws:s3:::bayes-broker-market-data/*"
       }
     ]
   }
   ```

3. **Create an access key** for that user (use case: local code / CLI) and add it to `services/backend/.env`:

   ```sh
   AWS__ACCOUNT_ID="<12-digit project account id>"
   AWS__ACCESS_KEY_ID="<access key id>"
   AWS__SECRET_ACCESS_KEY="<secret access key>"
   AWS__REGION="us-east-1"
   # AWS__BUCKET="bayes-broker-market-data"   (the default)
   ```

4. **Verify:** `.venv/bin/bayes-broker-aws sts get-caller-identity` should print the project account.
5. **Create the bucket** in us-east-1, either in the console (S3 → Create bucket; the defaults are right) or with the CLI. New buckets block public access and encrypt at rest (SSE-S3) by default. In us-east-1, S3 rejects an explicit `LocationConstraint`, so leave it out:

   ```sh
   .venv/bin/bayes-broker-aws s3api create-bucket --bucket bayes-broker-market-data
   ```

## Storage class and cost

Use **S3 Standard**. Backtests re-read the same Parquet files constantly, and DuckDB fetches byte ranges directly.

- **Infrequent Access and Glacier Instant Retrieval** charge per GB read ($0.01–0.03/GB), on every backtest.
- **Glacier Flexible Retrieval and Deep Archive** need a restore lasting minutes to 48 hours before any read.

Reference prices (us-east-1, checked 2026-12-01):

| Item | Price |
| --- | --- |
| Standard storage | $0.023 / GB-month |
| GET requests | $0.0004 / 1,000 |
| PUT / LIST requests | $0.005 / 1,000 |
| Transfer out to the internet | First 100 GB/month free (shared across AWS), then $0.09/GB |

At our sizes, 0.1–20 GB, that's between a cent and about 50¢ a month.

S3-compatible alternatives, if needed later; switching is a change of storage URI and credentials:

- **Backblaze B2:** 10 GB always free, no card required, $6.95/TB-month, free egress up to 3× stored.
- **Cloudflare R2:** 10 GB free, zero egress fees, $0.015/GB-month.
