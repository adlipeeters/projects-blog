variable "name_prefix" {
  type = string
}

variable "region" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "vpc_cidr" {
  type = string
}

variable "public_subnet_ids" {
  type = list(string)
}

variable "app_subnet_ids" {
  type = list(string)
}

variable "image_tag" {
  description = "Tag of the API image in ECR, set by make deploy"
  type        = string
}

variable "desired_count" {
  type    = number
  default = 2
}

variable "db_pool_max" {
  description = "Connections per task. Times the task count, this is what Aurora sees"
  type        = number
  default     = 10
}

variable "db" {
  type = object({
    endpoint   = string
    name       = string
    username   = string
    secret_arn = string
  })
}

variable "cognito" {
  type = object({
    user_pool_id = string
    client_id    = string
  })
}
