variable "region" {
  type    = string
  default = "eu-central-1"
}

variable "env" {
  type    = string
  default = "dev"
}

variable "image_tag" {
  description = "API image tag in ECR. make deploy passes the one it just pushed"
  type        = string
  default     = "bootstrap"
}

variable "api_desired_count" {
  type    = number
  default = 2
}
