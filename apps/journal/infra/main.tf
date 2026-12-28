terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
  backend "s3" {
    bucket       = "tc-terraform-state-006635111131"
    key          = "journal/prod.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region              = local.region
  allowed_account_ids = [local.account_id]
  default_tags {
    tags = { Project = "tc", App = "journal" }
  }
}

locals {
  region     = "us-east-1"
  account_id = "006635111131"
  registry   = "${local.account_id}.dkr.ecr.${local.region}.amazonaws.com"
  ssm_prefix = "/tc/journal/prod"
  # Caps what the roles below can ever do; managed by hand in infra/iam.
  # Runtime roles of every app live under this path; the operator can only manage roles there.
  role_path  = "/tc-runtime/"
  boundary   = "arn:aws:iam::${local.account_id}:policy/tc-boundary"
  api_domain = var.api_domain != "" ? var.api_domain : "${replace(aws_eip.app.public_ip, ".", "-")}.sslip.io"
}

data "aws_vpc" "default" {
  default = true
}

data "aws_subnet" "app" {
  vpc_id            = data.aws_vpc.default.id
  availability_zone = var.availability_zone
  default_for_az    = true
}

# Existing gateway endpoint: lets the Lambda reach S3 without a NAT gateway.
data "aws_vpc_endpoint" "s3" {
  vpc_id       = data.aws_vpc.default.id
  service_name = "com.amazonaws.${local.region}.s3"
}
