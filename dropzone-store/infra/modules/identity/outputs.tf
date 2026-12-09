output "user_pool_id" {
  value = aws_cognito_user_pool.customers.id
}

output "client_id" {
  value = aws_cognito_user_pool_client.storefront.id
}

output "domain_url" {
  value = "https://${aws_cognito_user_pool_domain.this.domain}.auth.${var.region}.amazoncognito.com"
}
