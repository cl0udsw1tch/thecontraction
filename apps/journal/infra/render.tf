resource "aws_s3_bucket" "render_output" {
  bucket = "tc-journal-render-output"
}

resource "aws_s3_bucket_public_access_block" "render_output" {
  bucket                  = aws_s3_bucket.render_output.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_iam_role" "render" {
  name                 = "tc-journal-render"
  path                 = local.role_path
  permissions_boundary = local.boundary
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Principal = { Service = "lambda.amazonaws.com" }
      Action    = "sts:AssumeRole"
    }]
  })
}

resource "aws_iam_role_policy_attachment" "render_vpc" {
  role       = aws_iam_role.render.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

resource "aws_iam_role_policy" "render" {
  name = "write-output"
  role = aws_iam_role.render.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "s3:PutObject"
      Resource = "${aws_s3_bucket.render_output.arn}/articles/*"
    }]
  })
}

resource "aws_cloudwatch_log_group" "render" {
  name              = "/aws/lambda/tc-journal-render"
  retention_in_days = 14
}

resource "aws_lambda_function" "render" {
  function_name = "tc-journal-render"
  role          = aws_iam_role.render.arn
  package_type  = "Image"
  image_uri     = "${local.registry}/tc-journal-render:${var.image_tag}"
  timeout       = 120
  memory_size   = 1024

  vpc_config {
    subnet_ids         = [data.aws_subnet.app.id]
    security_group_ids = [aws_security_group.render.id]
  }

  environment {
    variables = {
      # The VPC has no route to SSM, so the connection string is passed directly.
      DATABASE_URL                  = "postgresql://journal:${random_password.postgres.result}@${aws_network_interface.app.private_ip}:5432/journal"
      JOURNAL_RENDER_OUTPUT_S3_NAME = aws_s3_bucket.render_output.id
    }
  }

  depends_on = [
    aws_iam_role_policy_attachment.render_vpc,
    aws_cloudwatch_log_group.render,
  ]
}

resource "aws_lambda_function_url" "render" {
  function_name      = aws_lambda_function.render.function_name
  authorization_type = "AWS_IAM"
}
