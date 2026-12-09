variable "name_prefix" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "client_security_group_id" {
  description = "The API tasks' security group, the only one allowed to connect"
  type        = string
}

variable "engine_version" {
  type    = string
  default = "17.11"
}

variable "database_name" {
  type    = string
  default = "dropzone"
}

variable "master_username" {
  type    = string
  default = "dropzone"
}

variable "min_acu" {
  type    = number
  default = 0.5
}

variable "max_acu" {
  type    = number
  default = 4
}
