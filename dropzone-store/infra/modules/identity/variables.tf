variable "name_prefix" {
  type = string
}

variable "region" {
  type = string
}

variable "storefront_domain" {
  description = "The CloudFront domain the storefront is served from"
  type        = string
}
