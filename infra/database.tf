data "aws_availability_zones" "ireland" {
  state = "available"
}

resource "aws_vpc" "database" {
  cidr_block           = "10.80.0.0/24"
  enable_dns_support   = true
  enable_dns_hostnames = true
}

resource "aws_subnet" "database" {
  count             = 3
  vpc_id            = aws_vpc.database.id
  cidr_block        = cidrsubnet(aws_vpc.database.cidr_block, 2, count.index)
  availability_zone = data.aws_availability_zones.ireland.names[count.index]
}

resource "aws_security_group" "database" {
  name        = var.name
  description = "No network clients. PostgreSQL access uses the IAM-authorised Data API."
  vpc_id      = aws_vpc.database.id
}

resource "aws_db_subnet_group" "database" {
  name       = var.name
  subnet_ids = aws_subnet.database[*].id
}

data "aws_rds_engine_version" "postgres" {
  engine  = "aurora-postgresql"
  version = "17"
  latest  = true
}

resource "aws_rds_cluster" "portal" {
  cluster_identifier          = var.name
  engine                      = "aurora-postgresql"
  engine_version              = data.aws_rds_engine_version.postgres.version
  database_name               = "portal"
  master_username             = "portal_admin"
  manage_master_user_password = true
  enable_http_endpoint        = true
  storage_encrypted           = true
  db_subnet_group_name        = aws_db_subnet_group.database.name
  vpc_security_group_ids      = [aws_security_group.database.id]
  backup_retention_period     = 7
  copy_tags_to_snapshot       = true
  deletion_protection         = true
  skip_final_snapshot         = false
  final_snapshot_identifier   = "${var.name}-final"
  apply_immediately           = true
  engine_lifecycle_support    = "open-source-rds-extended-support-disabled"

  serverlessv2_scaling_configuration {
    min_capacity = var.event_mode ? 2 : 0.5
    max_capacity = 8
  }
}

resource "aws_rds_cluster_instance" "writer" {
  identifier          = "${var.name}-writer"
  cluster_identifier  = aws_rds_cluster.portal.id
  instance_class      = "db.serverless"
  engine              = aws_rds_cluster.portal.engine
  engine_version      = aws_rds_cluster.portal.engine_version
  publicly_accessible = false
}

locals {
  db_users = toset(["app", "console"])
}

ephemeral "random_password" "database" {
  for_each = local.db_users
  length   = 48
  special  = false
}

resource "aws_secretsmanager_secret" "database" {
  for_each = local.db_users
  name     = "${var.name}/database/${each.key}"
}

resource "aws_secretsmanager_secret_version" "database" {
  for_each                 = local.db_users
  secret_id                = aws_secretsmanager_secret.database[each.key].id
  secret_string_wo_version = var.database_password_revision
  secret_string_wo = jsonencode({
    engine   = "postgres"
    host     = aws_rds_cluster.portal.endpoint
    port     = 5432
    dbname   = "portal"
    username = "portal_${each.key}"
    password = ephemeral.random_password.database[each.key].result
  })
}
