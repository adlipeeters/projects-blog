# Customer sign-in (spec section 4): one Cognito user pool, the managed login pages on a Cognito
# domain, and a public app client for the storefront using the authorization code flow with
# PKCE. Staff get their own pool in the security article.

resource "aws_cognito_user_pool" "customers" {
  name                     = "${var.name_prefix}-customers"
  username_attributes      = ["email"]
  auto_verified_attributes = ["email"]
  deletion_protection      = "INACTIVE"

  password_policy {
    minimum_length = 12
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }
}

resource "random_id" "domain" {
  byte_length = 3
}

resource "aws_cognito_user_pool_domain" "this" {
  domain                = "${var.name_prefix}-${random_id.domain.hex}"
  user_pool_id          = aws_cognito_user_pool.customers.id
  managed_login_version = 2
}

# A browser app cannot keep a secret, so the client has none and relies on PKCE instead.
resource "aws_cognito_user_pool_client" "storefront" {
  name            = "storefront"
  user_pool_id    = aws_cognito_user_pool.customers.id
  generate_secret = false

  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = ["openid", "email"]
  supported_identity_providers         = ["COGNITO"]
  callback_urls                        = ["https://${var.storefront_domain}/"]
  logout_urls                          = ["https://${var.storefront_domain}/"]

  explicit_auth_flows           = ["ALLOW_REFRESH_TOKEN_AUTH"]
  prevent_user_existence_errors = "ENABLED"
  enable_token_revocation       = true

  access_token_validity  = 60
  id_token_validity      = 60
  refresh_token_validity = 1
  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }
}

resource "aws_cognito_managed_login_branding" "storefront" {
  user_pool_id                = aws_cognito_user_pool.customers.id
  client_id                   = aws_cognito_user_pool_client.storefront.id
  use_cognito_provided_values = true
}
