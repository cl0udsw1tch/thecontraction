resource "aws_security_group" "app" {
  name        = "tc-journal-app"
  description = "journal-api and postgres"
  vpc_id      = data.aws_vpc.default.id
}

resource "aws_security_group" "render" {
  name        = "tc-journal-render"
  description = "journal-render lambda"
  vpc_id      = data.aws_vpc.default.id
}

# No SSH: use Session Manager. Port 80 is for certificate issuance and the HTTPS redirect.
resource "aws_vpc_security_group_ingress_rule" "web" {
  for_each          = toset(["80", "443"])
  security_group_id = aws_security_group.app.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = tonumber(each.key)
  to_port           = tonumber(each.key)
}

resource "aws_vpc_security_group_ingress_rule" "postgres" {
  security_group_id            = aws_security_group.app.id
  referenced_security_group_id = aws_security_group.render.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

resource "aws_vpc_security_group_egress_rule" "app" {
  security_group_id = aws_security_group.app.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

resource "aws_vpc_security_group_egress_rule" "render_postgres" {
  security_group_id            = aws_security_group.render.id
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

resource "aws_vpc_security_group_egress_rule" "render_s3" {
  security_group_id = aws_security_group.render.id
  prefix_list_id    = data.aws_vpc_endpoint.s3.prefix_list_id
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
}

# Separate from the instance so both addresses survive replacing it.
resource "aws_network_interface" "app" {
  subnet_id       = data.aws_subnet.app.id
  security_groups = [aws_security_group.app.id]
}

resource "aws_eip" "app" {
  domain = "vpc"
}

resource "aws_eip_association" "app" {
  allocation_id        = aws_eip.app.id
  network_interface_id = aws_network_interface.app.id
}
