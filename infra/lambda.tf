locals {
  mail_from = "access@${var.domain}"
  functions = toset(["web", "admin", "migrate"])
  portal_environment = {
    ORIGIN           = "https://${var.domain}"
    AUTH_SECRET_ARN  = aws_secretsmanager_secret_version.signing.secret_id
    PORTAL_OWNER_IDS = join(",", sort(tolist(var.owner_user_ids)))
    MAIL_FROM        = local.mail_from
  }
  cluster_access = {
    Effect   = "Allow"
    Action   = ["rds-data:BeginTransaction", "rds-data:CommitTransaction", "rds-data:RollbackTransaction", "rds-data:ExecuteStatement"]
    Resource = aws_rds_cluster.portal.arn
  }
  database_environment = {
    CLUSTER_ARN         = aws_rds_cluster.portal.arn
    DATABASE_SECRET_ARN = aws_secretsmanager_secret.database["app"].arn
  }
}

data "archive_file" "package" {
  for_each    = toset(["web", "migrate"])
  type        = "zip"
  source_dir  = "${path.module}/../portal/dist/${each.key}"
  output_path = "${path.module}/.terraform/${each.key}.zip"
}

resource "aws_cloudwatch_log_group" "lambda" {
  for_each          = local.functions
  name              = "/aws/lambda/${var.name}-${each.key}"
  retention_in_days = 7
}

resource "aws_iam_role" "lambda" {
  for_each = local.functions
  name     = "${var.name}-${each.key}"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "lambda.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "lambda" {
  for_each = local.functions
  name     = "portal"
  role     = aws_iam_role.lambda[each.key].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      local.cluster_access,
      {
        Effect   = "Allow"
        Action   = ["logs:CreateLogStream", "logs:PutLogEvents"]
        Resource = "${aws_cloudwatch_log_group.lambda[each.key].arn}:*"
      },
      {
        Effect = "Allow"
        Action = "secretsmanager:GetSecretValue"
        Resource = {
          web = [aws_secretsmanager_secret.database["app"].arn]
          admin = [
            aws_secretsmanager_secret.database["console"].arn,
            aws_secretsmanager_secret.auth["signing"].arn
          ]
          migrate = [
            aws_secretsmanager_secret.database["app"].arn,
            aws_secretsmanager_secret.database["console"].arn,
            aws_rds_cluster.portal.master_user_secret[0].secret_arn
          ]
        }[each.key]
      }
    ]
  })
}

resource "aws_iam_role_policy" "auth" {
  name = "authentication"
  role = aws_iam_role.lambda["web"].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = [for secret in aws_secretsmanager_secret.auth : secret.arn]
      },
      {
        Effect    = "Allow"
        Action    = "ses:SendEmail"
        Resource  = aws_sesv2_email_identity.portal.arn
        Condition = { StringEquals = { "ses:FromAddress" = local.mail_from } }
      }
    ]
  })
}

resource "aws_lambda_function" "migrate" {
  function_name    = "${var.name}-migrate"
  role             = aws_iam_role.lambda["migrate"].arn
  handler          = "scripts/index.handler"
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  memory_size      = 256
  timeout          = 120
  filename         = data.archive_file.package["migrate"].output_path
  source_code_hash = data.archive_file.package["migrate"].output_base64sha256

  environment {
    variables = merge(local.database_environment, {
      ADMIN_SECRET_ARN   = aws_rds_cluster.portal.master_user_secret[0].secret_arn
      CONSOLE_SECRET_ARN = aws_secretsmanager_secret.database["console"].arn
    })
  }
  depends_on = [aws_iam_role_policy.lambda]
}

resource "aws_lambda_invocation" "migrate" {
  function_name = aws_lambda_function.migrate.function_name
  input         = jsonencode({ events = var.events })
  triggers = {
    code     = data.archive_file.package["migrate"].output_base64sha256
    database = aws_rds_cluster.portal.cluster_resource_id
    app      = aws_secretsmanager_secret_version.database["app"].version_id
    console  = aws_secretsmanager_secret_version.database["console"].version_id
  }

  lifecycle {
    postcondition {
      condition     = try(jsondecode(self.result).migrated == true, false)
      error_message = "The database migration did not complete successfully."
    }
  }
  depends_on = [aws_rds_cluster_instance.writer]
}

resource "aws_lambda_function" "web" {
  function_name    = "${var.name}-web"
  role             = aws_iam_role.lambda["web"].arn
  handler          = "index.handler"
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  memory_size      = 512
  timeout          = 29
  filename         = data.archive_file.package["web"].output_path
  source_code_hash = data.archive_file.package["web"].output_base64sha256

  environment {
    variables = merge(local.database_environment, local.portal_environment, {
      PORTAL_SURFACE   = "web"
      TURAS_DOMAIN     = try(local.domains.turas.host, "")
      OAUTH_SECRET_ARN = aws_secretsmanager_secret_version.oauth.secret_id
      OAUTH_REVISION   = aws_secretsmanager_secret_version.oauth.version_id
    })
  }
  depends_on = [aws_lambda_invocation.migrate, aws_iam_role_policy.lambda, aws_iam_role_policy.auth]
}

resource "aws_lambda_function" "admin" {
  function_name    = "${var.name}-admin"
  role             = aws_iam_role.lambda["admin"].arn
  handler          = "index.handler"
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  memory_size      = 512
  timeout          = 29
  filename         = data.archive_file.package["web"].output_path
  source_code_hash = data.archive_file.package["web"].output_base64sha256

  environment {
    variables = merge(local.portal_environment, {
      PORTAL_SURFACE      = "admin"
      CLUSTER_ARN         = aws_rds_cluster.portal.arn
      DATABASE_SECRET_ARN = aws_secretsmanager_secret.database["console"].arn
    })
  }
  depends_on = [aws_lambda_invocation.migrate, aws_iam_role_policy.lambda]
}
