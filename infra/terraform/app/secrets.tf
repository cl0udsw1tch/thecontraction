# Generated here, so the old prod values are not reused. They also live in the (private, encrypted) state.
resource "random_password" "postgres" {
  length  = 32
  special = false
}

resource "random_password" "jwt" {
  length  = 64
  special = false
}

resource "aws_ssm_parameter" "secret" {
  for_each = {
    postgres_password = random_password.postgres.result
    jwt_secret        = random_password.jwt.result
  }
  name  = "${local.ssm_prefix}/${each.key}"
  type  = "SecureString"
  value = each.value
}

resource "aws_ssm_parameter" "config" {
  for_each = {
    image_tag       = var.image_tag
    render_endpoint = aws_lambda_function_url.render.function_url
  }
  name  = "${local.ssm_prefix}/${each.key}"
  type  = "String"
  value = each.value
}
