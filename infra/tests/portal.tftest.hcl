mock_provider "aws" {
  mock_data "aws_availability_zones" {
    defaults = { names = ["eu-west-1a", "eu-west-1b", "eu-west-1c"] }
  }
  mock_data "aws_rds_engine_version" {
    defaults = { version = "17.6" }
  }
}

variables {
  account_id = "123456789012"
}

run "always_on_portal" {
  command = plan
  assert {
    condition = (
      aws_rds_cluster.portal.serverlessv2_scaling_configuration[0].min_capacity == 0.5 &&
      aws_rds_cluster.portal.serverlessv2_scaling_configuration[0].max_capacity == 8 &&
      length(aws_budgets_budget.account) == 0
    )
    error_message = "The database must stay online and scale without a manual change."
  }
  assert {
    condition = (
      aws_rds_cluster.portal.storage_encrypted &&
      aws_rds_cluster.portal.deletion_protection &&
      aws_rds_cluster.portal.backup_retention_period >= 7 &&
      aws_rds_cluster.portal.manage_master_user_password &&
      aws_rds_cluster.portal.enable_http_endpoint &&
      !aws_rds_cluster_instance.writer.publicly_accessible
    )
    error_message = "Keep the writer private and protected."
  }
  assert {
    condition = (
      aws_apigatewayv2_api.portal.disable_execute_api_endpoint &&
      aws_apigatewayv2_integration.web.payload_format_version == "2.0" &&
      aws_apigatewayv2_stage.portal.default_route_settings[0].throttling_rate_limit == 200 &&
      aws_apigatewayv2_stage.portal.default_route_settings[0].throttling_burst_limit >= 3 * 700 &&
      one(aws_apigatewayv2_stage.portal.route_settings).throttling_burst_limit >= 3500 &&
      length(aws_route53_zone.portal) == 1 &&
      length(aws_route53_zone.turas) == 0 &&
      length(aws_apigatewayv2_domain_name.portal) == 1 &&
      length(aws_acm_certificate.portal) == 1 &&
      aws_lambda_function.web.environment[0].variables.TURAS_DOMAIN == "" &&
      output.turas_url == "https://portal.innovationireland.org/events/turas" &&
      length(aws_route53_record.dkim) == 3
    )
    error_message = "Require portal-only HTTPS, an API throttle and DKIM."
  }
  assert {
    condition = (
      !contains(keys(aws_lambda_function.web.environment[0].variables), "ADMIN_SECRET_ARN") &&
      !contains(keys(aws_lambda_function.web.environment[0].variables), "CONSOLE_SECRET_ARN") &&
      aws_lambda_function.web.environment[0].variables.PORTAL_SURFACE == "web" &&
      aws_lambda_function.admin.environment[0].variables.PORTAL_OWNER_IDS == "" &&
      aws_lambda_function.admin.environment[0].variables.PORTAL_SURFACE == "admin" &&
      !contains(keys(aws_lambda_function.admin.environment[0].variables), "ADMIN_SECRET_ARN") &&
      !contains(keys(aws_lambda_function.admin.environment[0].variables), "OAUTH_SECRET_ARN") &&
      length(aws_apigatewayv2_route.admin) == 2 &&
      length(aws_secretsmanager_secret.database) == 2 &&
      length(aws_iam_role.lambda) == 3 &&
      output.admin_url == "https://portal.innovationireland.org/admin" &&
      aws_lambda_function.web.timeout < 30 &&
      length(aws_secretsmanager_secret.auth) == 2 &&
      !contains(keys(aws_lambda_function.web.environment[0].variables), "BETTER_AUTH_SECRET")
    )
    error_message = "Keep the web function separate from review and migration access."
  }
}

run "future_turas_domain" {
  command = plan
  variables {
    enable_turas_domain = true
  }
  assert {
    condition = (
      length(aws_route53_zone.turas) == 1 &&
      length(aws_apigatewayv2_api_mapping.portal) == 2 &&
      aws_acm_certificate.portal["turas"].domain_name == "hackturas.ie" &&
      aws_route53_record.portal["turas"].name == "hackturas.ie" &&
      aws_lambda_function.web.environment[0].variables.TURAS_DOMAIN == "hackturas.ie" &&
      aws_lambda_function.web.environment[0].variables.ORIGIN == output.portal_url &&
      output.oauth_callbacks.google == "https://portal.innovationireland.org/api/auth/callback/google"
    )
    error_message = "The future domain must redirect to the existing portal and keep the original OAuth origin."
  }
}

run "hackathon" {
  command = plan
  variables {
    owner_user_ids      = ["verified-user-2", "verified-user-1"]
    zone_id             = "Z123EXAMPLE"
    event_mode          = true
    enable_turas_domain = true
    turas_zone_id       = "Z456EXAMPLE"
    budget_email        = "costs@example.test"
    events = {
      turas = {
        name         = "Turas"
        information  = "Event information for applicants"
        apply_until  = "2027-01-10T12:00:00Z"
        submit_until = "2027-01-12T12:00:00Z"
      }
    }
  }
  assert {
    condition = (
      aws_rds_cluster.portal.serverlessv2_scaling_configuration[0].min_capacity == 2 &&
      aws_rds_cluster.portal.serverlessv2_scaling_configuration[0].max_capacity == 8 &&
      length(aws_route53_zone.portal) == 0 &&
      length(aws_route53_zone.turas) == 0 &&
      aws_route53_record.portal["turas"].zone_id == "Z456EXAMPLE" &&
      jsondecode(aws_lambda_invocation.migrate.input).events.turas.information == "Event information for applicants" &&
      jsondecode(aws_lambda_invocation.migrate.input).events.turas.name == "Turas" &&
      aws_lambda_function.admin.environment[0].variables.PORTAL_OWNER_IDS == "verified-user-1,verified-user-2" &&
      aws_lambda_function.web.environment[0].variables.PORTAL_OWNER_IDS == aws_lambda_function.admin.environment[0].variables.PORTAL_OWNER_IDS
    )
    error_message = "Raise the event floor without changing the scaling ceiling and reuse the configured DNS zone."
  }
  assert {
    condition = (
      aws_budgets_budget.account[0].limit_amount == "100" &&
      !aws_budgets_budget.account[0].cost_types[0].include_credit &&
      length(aws_budgets_budget.account[0].notification) == 2
    )
    error_message = "Send forecast and actual spend alerts before credits."
  }
}

run "invalid_owner" {
  command = plan
  variables {
    owner_user_ids = ["wrong@example.test"]
  }
  expect_failures = [var.owner_user_ids]
}

run "invalid_deadline" {
  command = plan
  variables {
    events = {
      pilot = {
        name         = "Pilot"
        apply_until  = "2027-01-10T12:00:00Z"
        submit_until = "2027-01-09T12:00:00Z"
      }
    }
  }
  expect_failures = [var.events]
}
