# Infrastructure

- `iam/`: applied by hand from the AWS console as root. No CLI profile can change these; edit the file and the live policy together.
  - `tc-terraform-operator-policy.json`: the `tc-terraform-operator` role, used only for deploys.
  - `tc-repo-admin-policy.json`: the `tc-repo-admin` role, for everyday work. Read-only for now. Add permissions here as needed;
    IAM writes would undo the split.
  - `tc-boundary.json`: the `tc-boundary` policy, a cap on the `tc-app` and `tc-render` roles. New kinds of access for
    those roles must be allowed here as well as in Terraform.
- `terraform/bootstrap`: state bucket and image repositories. Applied once; its state stays local.
- `terraform/app`: everything else.

## First deploy

```sh
export AWS_PROFILE=tc-terraform-operator
terraform -chdir=infra/terraform/bootstrap init
terraform -chdir=infra/terraform/bootstrap apply
scripts/deploy-prod.sh
```

Later deploys only need `scripts/deploy-prod.sh`.

The server has no SSH. Connect with `aws --profile tc-terraform-operator ssm start-session --target <instance_id>`;
first-boot output is in `/var/log/cloud-init-output.log`.
