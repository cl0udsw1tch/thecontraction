resource "aws_iam_role" "app" {
  name                 = "tc-journal-app"
  path                 = local.role_path
  permissions_boundary = local.boundary
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "app_ssm" {
  role       = aws_iam_role.app.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

resource "aws_iam_role_policy" "app" {
  name = "app"
  role = aws_iam_role.app.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "TriggerRender"
        Effect   = "Allow"
        Action   = ["lambda:InvokeFunctionUrl", "lambda:InvokeFunction"]
        Resource = aws_lambda_function.render.arn
      },
      {
        Sid      = "ReadRendered"
        Effect   = "Allow"
        Action   = "s3:GetObject"
        Resource = "${aws_s3_bucket.render_output.arn}/articles/*"
      },
      {
        Sid      = "ReadConfig"
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = "arn:aws:ssm:${local.region}:${local.account_id}:parameter${local.ssm_prefix}/*"
      },
      {
        Sid      = "PullLogin"
        Effect   = "Allow"
        Action   = "ecr:GetAuthorizationToken"
        Resource = "*"
      },
      {
        Sid      = "PullImage"
        Effect   = "Allow"
        Action   = ["ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer", "ecr:BatchCheckLayerAvailability"]
        Resource = "arn:aws:ecr:${local.region}:${local.account_id}:repository/tc-journal-api"
      },
    ]
  })
}

resource "aws_iam_instance_profile" "app" {
  name = "tc-journal-app"
  path = local.role_path
  role = aws_iam_role.app.name
}

data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

# Holds the database, so it must outlive the instance.
resource "aws_ebs_volume" "data" {
  availability_zone = var.availability_zone
  size              = 10
  type              = "gp3"
  encrypted         = true
  tags              = { Name = "tc-journal-postgres-data" }
  lifecycle {
    prevent_destroy = true
  }
}

# The instance is disposable: editing the templates replaces it and reattaches the volume and addresses.
resource "aws_instance" "app" {
  ami                         = data.aws_ssm_parameter.al2023.insecure_value
  instance_type               = "t3.micro"
  iam_instance_profile        = aws_iam_instance_profile.app.name
  user_data_replace_on_change = true
  user_data = templatefile("${path.module}/templates/user_data.sh", {
    region     = local.region
    registry   = local.registry
    ssm_prefix = local.ssm_prefix
    volume     = replace(aws_ebs_volume.data.id, "-", "")
    compose = templatefile("${path.module}/templates/compose.yml", {
      registry   = local.registry
      region     = local.region
      bucket     = aws_s3_bucket.render_output.id
      api_domain = local.api_domain
    })
  })

  primary_network_interface {
    network_interface_id = aws_network_interface.app.id
  }

  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 2 # the API container reads the instance role
  }

  root_block_device {
    volume_type = "gp3"
    volume_size = 10
    encrypted   = true
  }

  tags = { Name = "tc-journal-app" }

  lifecycle {
    ignore_changes = [ami]
  }

  depends_on = [
    aws_eip_association.app,
    aws_iam_role_policy.app,
    aws_iam_role_policy_attachment.app_ssm,
    aws_ssm_parameter.secret,
    aws_ssm_parameter.config,
  ]
}

resource "aws_volume_attachment" "data" {
  device_name                    = "/dev/sdf"
  volume_id                      = aws_ebs_volume.data.id
  instance_id                    = aws_instance.app.id
  stop_instance_before_detaching = true
}

output "api_url" {
  description = "Set as API_URL for journal-web"
  value       = "https://${local.api_domain}"
}

output "api_ip" {
  value = aws_eip.app.public_ip
}

output "instance_id" {
  value = aws_instance.app.id
}
