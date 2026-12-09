# Three tiers of subnets in two AZs (spec section 4).
#
#   public   ALB and the NAT gateway; the only subnets with a route from the internet
#   app      Fargate tasks; out through the NAT, nothing in
#   data     Aurora; no route out of the VPC at all

data "aws_availability_zones" "available" {
  state = "available"
}

locals {
  azs = slice(data.aws_availability_zones.available.names, 0, 2)

  tiers = {
    public = 0
    app    = 10
    data   = 20
  }

  # 10.20.0.0/24, 10.20.1.0/24, 10.20.10.0/24, ...
  subnets = {
    for pair in setproduct(keys(local.tiers), range(length(local.azs))) :
    "${pair[0]}-${pair[1]}" => {
      tier = pair[0]
      az   = local.azs[pair[1]]
      cidr = cidrsubnet(var.cidr, 8, local.tiers[pair[0]] + pair[1])
    }
  }
}

resource "aws_vpc" "this" {
  cidr_block           = var.cidr
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = { Name = var.name_prefix }
}

resource "aws_subnet" "this" {
  for_each = local.subnets

  vpc_id            = aws_vpc.this.id
  cidr_block        = each.value.cidr
  availability_zone = each.value.az

  tags = { Name = "${var.name_prefix}-${each.key}", Tier = each.value.tier }
}

resource "aws_internet_gateway" "this" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = var.name_prefix }
}

# One NAT gateway, in the first AZ. A second one would double the cost of this tier; the price is
# that losing that AZ also cuts the other AZ's tasks off from ECR, logs and Secrets Manager.
# Named as a known gap in spec section 8.
resource "aws_eip" "nat" {
  domain = "vpc"
  tags   = { Name = "${var.name_prefix}-nat" }
}

resource "aws_nat_gateway" "this" {
  allocation_id = aws_eip.nat.id
  subnet_id     = aws_subnet.this["public-0"].id
  tags          = { Name = var.name_prefix }

  depends_on = [aws_internet_gateway.this]
}

resource "aws_route_table" "public" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${var.name_prefix}-public" }
}

resource "aws_route" "public_internet" {
  route_table_id         = aws_route_table.public.id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.this.id
}

resource "aws_route_table" "app" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${var.name_prefix}-app" }
}

resource "aws_route" "app_nat" {
  route_table_id         = aws_route_table.app.id
  destination_cidr_block = "0.0.0.0/0"
  nat_gateway_id         = aws_nat_gateway.this.id
}

# No routes beyond the VPC's own: the database tier cannot reach or be reached from outside.
resource "aws_route_table" "data" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${var.name_prefix}-data" }
}

resource "aws_route_table_association" "this" {
  for_each = local.subnets

  subnet_id = aws_subnet.this[each.key].id
  route_table_id = {
    public = aws_route_table.public.id
    app    = aws_route_table.app.id
    data   = aws_route_table.data.id
  }[each.value.tier]
}
