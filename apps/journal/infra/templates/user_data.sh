#!/bin/bash
set -euxo pipefail

# t3.micro has 1 GB of memory
fallocate -l 1G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# The volume is attached after the instance starts
dev=/dev/disk/by-id/nvme-Amazon_Elastic_Block_Store_${volume}
for _ in $(seq 60); do [ -e "$dev" ] && break; sleep 5; done
[ -e "$dev" ]
udevadm settle
# Only format a volume that has never been used. blkid exits 2 for "no filesystem";
# any other failure stops here, so a read error can never lead to formatting the database.
rc=0; blkid -p "$dev" || rc=$?
case $rc in 0) ;; 2) mkfs.xfs "$dev" ;; *) exit 1 ;; esac
mkdir -p /data
echo "$dev /data xfs defaults,nofail 0 2" >> /etc/fstab
mount /data
# Never let Docker start against an unmounted /data
mkdir -p /etc/systemd/system/docker.service.d
printf '[Unit]\nRequiresMountsFor=/data\n' > /etc/systemd/system/docker.service.d/data.conf

dnf install -y docker
mkdir -p /usr/local/lib/docker/cli-plugins
curl -fsSL -o /usr/local/lib/docker/cli-plugins/docker-compose \
  https://github.com/docker/compose/releases/download/v2.39.4/docker-compose-linux-x86_64
chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
systemctl daemon-reload
systemctl enable --now docker

mkdir -p /opt/journal
cat > /opt/journal/compose.yml <<'COMPOSE'
${compose}
COMPOSE

# Also run by apps/journal/scripts/deploy-prod.sh through SSM
cat > /opt/journal/deploy.sh <<'DEPLOY'
#!/bin/bash
set -euo pipefail
cd /opt/journal
param() { aws ssm get-parameter --region ${region} --with-decryption --name "${ssm_prefix}/$1" --query Parameter.Value --output text; }
postgres_password=$(param postgres_password)
jwt_secret=$(param jwt_secret)
image_tag=$(param image_tag)
render_endpoint=$(param render_endpoint)
umask 077
cat > .env <<ENV
POSTGRES_PASSWORD=$postgres_password
JWT_SECRET=$jwt_secret
IMAGE_TAG=$image_tag
JOURNAL_RENDER_ENDPOINT=$render_endpoint
ENV
aws ecr get-login-password --region ${region} | docker login --username AWS --password-stdin ${registry}
docker compose pull --quiet
docker compose run --rm journal-api npm run db:deploy:migration
docker compose up -d --remove-orphans
docker image prune -af
DEPLOY
chmod 700 /opt/journal/deploy.sh
/opt/journal/deploy.sh
