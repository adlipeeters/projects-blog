# Aurora PostgreSQL Serverless v2, one writer (spec section 4).
#
# v0 has no reader: if the writer instance fails, Aurora recreates it and the store is down for
# minutes. The storage layer already keeps six copies across three AZs, so no committed order is
# lost. That gap against 99.9% is named in spec section 8 and closed in a later article.

resource "aws_db_subnet_group" "this" {
  name       = var.name_prefix
  subnet_ids = var.subnet_ids
}

resource "aws_security_group" "db" {
  name        = "${var.name_prefix}-db"
  description = "Aurora: PostgreSQL from the API tasks only"
  vpc_id      = var.vpc_id
  tags        = { Name = "${var.name_prefix}-db" }
}

resource "aws_vpc_security_group_ingress_rule" "postgres" {
  security_group_id            = aws_security_group.db.id
  description                  = "PostgreSQL from the API tasks"
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
  referenced_security_group_id = var.client_security_group_id
}

resource "aws_rds_cluster" "this" {
  cluster_identifier = var.name_prefix
  engine             = "aurora-postgresql"
  engine_version     = var.engine_version
  database_name      = var.database_name

  # RDS creates the password and keeps it in Secrets Manager. ECS injects it into the task at
  # start, so it never appears in Terraform state, the task definition or the image.
  master_username             = var.master_username
  manage_master_user_password = true

  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = [aws_security_group.db.id]
  storage_encrypted      = true

  serverlessv2_scaling_configuration {
    # 0.5 rather than 0: scale-to-zero would put a cold start into the latency targets.
    min_capacity = var.min_acu
    max_capacity = var.max_acu
  }

  # A dev stack that is destroyed after every article: no deletion protection, no final
  # snapshot, one day of backups.
  backup_retention_period = 1
  deletion_protection     = false
  skip_final_snapshot     = true
  apply_immediately       = true

  lifecycle {
    ignore_changes = [availability_zones]
  }
}

resource "aws_rds_cluster_instance" "writer" {
  identifier          = "${var.name_prefix}-writer"
  cluster_identifier  = aws_rds_cluster.this.id
  engine              = aws_rds_cluster.this.engine
  engine_version      = aws_rds_cluster.this.engine_version
  instance_class      = "db.serverless"
  publicly_accessible = false
  apply_immediately   = true

  auto_minor_version_upgrade = false
}
