# Dropzone v0 (spec section 4). The modules follow the tiers:
#
#   edge      CloudFront, the storefront bucket
#   network   VPC, public / app / data subnets in two AZs, one NAT gateway
#   app       ALB, ECS Fargate, ECR, logs
#   data      Aurora PostgreSQL Serverless v2
#   identity  Cognito customer pool and the storefront client

locals {
  name_prefix = "dzs-${var.env}"
  vpc_cidr    = "10.20.0.0/16"
}

module "network" {
  source      = "../../modules/network"
  name_prefix = local.name_prefix
  cidr        = local.vpc_cidr
}

module "data" {
  source                   = "../../modules/data"
  name_prefix              = local.name_prefix
  vpc_id                   = module.network.vpc_id
  subnet_ids               = module.network.data_subnet_ids
  client_security_group_id = module.app.tasks_security_group_id
}

module "app" {
  source            = "../../modules/app"
  name_prefix       = local.name_prefix
  region            = var.region
  vpc_id            = module.network.vpc_id
  vpc_cidr          = local.vpc_cidr
  public_subnet_ids = module.network.public_subnet_ids
  app_subnet_ids    = module.network.app_subnet_ids
  image_tag         = var.image_tag
  desired_count     = var.api_desired_count

  db = {
    endpoint   = module.data.endpoint
    name       = module.data.database_name
    username   = module.data.master_username
    secret_arn = module.data.secret_arn
  }

  cognito = {
    user_pool_id = module.identity.user_pool_id
    client_id    = module.identity.client_id
  }
}

module "edge" {
  source       = "../../modules/edge"
  name_prefix  = local.name_prefix
  alb_dns_name = module.app.alb_dns_name
}

module "identity" {
  source            = "../../modules/identity"
  name_prefix       = local.name_prefix
  region            = var.region
  storefront_domain = module.edge.domain_name
}

# The storefront reads where to sign in from /config.json at runtime, so one build works in any
# environment. `make web-deploy` syncs everything else and leaves this file alone.
resource "aws_s3_object" "runtime_config" {
  bucket        = module.edge.bucket_name
  key           = "config.json"
  content_type  = "application/json"
  cache_control = "no-cache"
  content = jsonencode({
    authMode      = "cognito"
    cognitoDomain = module.identity.domain_url
    clientId      = module.identity.client_id
  })
}
