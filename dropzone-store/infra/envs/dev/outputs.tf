output "url" {
  value = "https://${module.edge.domain_name}"
}

output "distribution_id" {
  value = module.edge.distribution_id
}

output "web_bucket" {
  value = module.edge.bucket_name
}

output "ecr_repository_url" {
  value = module.app.ecr_repository_url
}

output "cluster_name" {
  value = module.app.cluster_name
}

output "service_name" {
  value = module.app.service_name
}

output "migrate_task_definition" {
  value = module.app.migrate_task_definition
}

output "app_subnet_ids" {
  value = module.network.app_subnet_ids
}

output "tasks_security_group_id" {
  value = module.app.tasks_security_group_id
}

output "log_group_name" {
  value = module.app.log_group_name
}

output "user_pool_id" {
  value = module.identity.user_pool_id
}
