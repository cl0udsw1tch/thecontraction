# Infrastructure

This folder holds what every app shares. Each app's own stack lives with the app, for example `apps/journal/infra`.

- `iam/`: applied by hand from the AWS console as root. No CLI profile can change these; edit the file and the live policy together.
  - `tc-terraform-operator-policy.json`: the `tc-terraform-operator` role, used only for deploys. It can only manage
    IAM roles under the `/tc-runtime/` path, and only with the `tc-boundary` boundary attached.
  - `tc-repo-admin-policy.json`: the `tc-repo-admin` role, for everyday work. Read-only for now. Add permissions here as needed;
    IAM writes would undo the split.
  - `tc-boundary.json`: the `tc-boundary` policy, a cap on every app's runtime roles. New kinds of access for
    those roles must be allowed here as well as in Terraform.
- `terraform/bootstrap`: state bucket and image repositories. Applied once; its state stays local.

## Naming

AWS resources are named `tc-<app>-<thing>` (for example `tc-journal-render`), runtime roles use the path
`/tc-runtime/`, and SSM parameters live under `/tc/<app>/`. The IAM policies above rely on these patterns.

## First deploy

```sh
export AWS_PROFILE=tc-terraform-operator
terraform -chdir=infra/terraform/bootstrap init
terraform -chdir=infra/terraform/bootstrap apply
# journal has no deploy script at the moment
```



Journal was rebuilt on 2026-12-29: its stack in `apps/journal/infra` and the deploy script it had are for the old version, and wait for a new plan.

The journal server has no SSH. Connect with `aws --profile tc-terraform-operator ssm start-session --target <instance_id>`;
first-boot output is in `/var/log/cloud-init-output.log`.
