#!/bin/bash
# Build and push both images, apply Terraform (asks for confirmation), then restart the API.
set -euo pipefail
cd "$(dirname "$0")/../../.."
export AWS_PROFILE=${AWS_PROFILE:-tc-terraform-operator} AWS_REGION=us-east-1
export BUILDX_NO_DEFAULT_ATTESTATIONS=1 # Lambda rejects images with attestations

if [ -n "$(git status --porcelain)" ]; then
    echo "Commit your changes first: images are tagged with the commit." >&2
    exit 1
fi
TAG=$(git rev-parse --short=12 HEAD)
REGISTRY=006635111131.dkr.ecr.us-east-1.amazonaws.com

aws ecr get-login-password | docker login --username AWS --password-stdin "$REGISTRY"
push() {
    # Tags are immutable, so skip images that were already pushed for this commit
    if aws ecr describe-images --repository-name "$1" --image-ids imageTag="$TAG" >/dev/null 2>&1; then return; fi
    docker build --platform linux/amd64 --target prod -f "$2" -t "$REGISTRY/$1:$TAG" .
    docker push "$REGISTRY/$1:$TAG"
}
push tc-journal-api apps/journal/services/api/Dockerfile
push tc-journal-render apps/journal/services/render/lambda/Dockerfile

terraform -chdir=apps/journal/infra init -input=false
OLD_ID=$(terraform -chdir=apps/journal/infra output -raw instance_id 2>/dev/null || true)
terraform -chdir=apps/journal/infra apply -var "image_tag=$TAG"
ID=$(terraform -chdir=apps/journal/infra output -raw instance_id)

if [ "$ID" != "$OLD_ID" ]; then
    echo "New instance $ID deploys itself on first boot; allow a few minutes."
else
    CMD=$(aws ssm send-command --instance-ids "$ID" --document-name AWS-RunShellScript \
        --parameters 'commands=["/opt/journal/deploy.sh"]' --query Command.CommandId --output text)
    aws ssm wait command-executed --command-id "$CMD" --instance-id "$ID" || true
    aws ssm get-command-invocation --command-id "$CMD" --instance-id "$ID" \
        --query '[Status,StandardOutputContent,StandardErrorContent]' --output text
fi
terraform -chdir=apps/journal/infra output api_url
