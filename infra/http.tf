resource "aws_route53_zone" "portal" {
  count = var.zone_id == null ? 1 : 0
  name  = var.domain
}

resource "aws_route53_zone" "turas" {
  count = var.enable_turas_domain && var.turas_zone_id == null ? 1 : 0
  name  = "hackturas.ie"
}

locals {
  zone_id = var.zone_id == null ? aws_route53_zone.portal[0].zone_id : var.zone_id
  domains = merge(
    { portal = { host = var.domain, zone = local.zone_id } },
    var.enable_turas_domain ? {
      turas = { host = "hackturas.ie", zone = var.turas_zone_id == null ? aws_route53_zone.turas[0].zone_id : var.turas_zone_id }
    } : {}
  )
}

resource "aws_acm_certificate" "portal" {
  for_each          = local.domains
  domain_name       = each.value.host
  validation_method = "DNS"
  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "certificate" {
  for_each = local.domains
  zone_id  = each.value.zone
  name     = one(aws_acm_certificate.portal[each.key].domain_validation_options).resource_record_name
  type     = one(aws_acm_certificate.portal[each.key].domain_validation_options).resource_record_type
  ttl      = 300
  records  = [one(aws_acm_certificate.portal[each.key].domain_validation_options).resource_record_value]
}

resource "aws_acm_certificate_validation" "portal" {
  for_each                = local.domains
  certificate_arn         = aws_acm_certificate.portal[each.key].arn
  validation_record_fqdns = [aws_route53_record.certificate[each.key].fqdn]
}

resource "aws_apigatewayv2_api" "portal" {
  name                         = var.name
  protocol_type                = "HTTP"
  disable_execute_api_endpoint = true
}

resource "aws_apigatewayv2_integration" "web" {
  api_id                 = aws_apigatewayv2_api.portal.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.web.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
  timeout_milliseconds   = 30000
}

resource "aws_apigatewayv2_integration" "admin" {
  api_id                 = aws_apigatewayv2_api.portal.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.admin.invoke_arn
  integration_method     = "POST"
  payload_format_version = "2.0"
  timeout_milliseconds   = 30000
}

resource "aws_apigatewayv2_route" "admin" {
  for_each  = toset(["ANY /admin", "ANY /admin/{proxy+}"])
  api_id    = aws_apigatewayv2_api.portal.id
  route_key = each.key
  target    = "integrations/${aws_apigatewayv2_integration.admin.id}"
}

resource "aws_apigatewayv2_route" "portal" {
  api_id    = aws_apigatewayv2_api.portal.id
  route_key = "$default"
  target    = "integrations/${aws_apigatewayv2_integration.web.id}"
}

resource "aws_apigatewayv2_route" "assets" {
  api_id    = aws_apigatewayv2_api.portal.id
  route_key = "GET /assets/{proxy+}"
  target    = "integrations/${aws_apigatewayv2_integration.web.id}"
}

resource "aws_apigatewayv2_stage" "portal" {
  api_id      = aws_apigatewayv2_api.portal.id
  name        = "$default"
  auto_deploy = true

  default_route_settings {
    throttling_burst_limit = 2100
    throttling_rate_limit  = 200
  }

  route_settings {
    route_key              = aws_apigatewayv2_route.assets.route_key
    throttling_burst_limit = 4000
    throttling_rate_limit  = 1000
  }
}

resource "aws_lambda_permission" "gateway" {
  statement_id   = "InvokePortal"
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.web.function_name
  principal      = "apigateway.amazonaws.com"
  source_account = var.account_id
  source_arn     = "${aws_apigatewayv2_api.portal.execution_arn}/*/*"
}

resource "aws_lambda_permission" "admin" {
  statement_id   = "InvokeAdmin"
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.admin.function_name
  principal      = "apigateway.amazonaws.com"
  source_account = var.account_id
  source_arn     = "${aws_apigatewayv2_api.portal.execution_arn}/*/*/admin*"
}

resource "aws_apigatewayv2_domain_name" "portal" {
  for_each    = local.domains
  domain_name = each.value.host

  domain_name_configuration {
    certificate_arn = aws_acm_certificate_validation.portal[each.key].certificate_arn
    endpoint_type   = "REGIONAL"
    security_policy = "TLS_1_2"
  }
}

resource "aws_apigatewayv2_api_mapping" "portal" {
  for_each    = local.domains
  api_id      = aws_apigatewayv2_api.portal.id
  domain_name = aws_apigatewayv2_domain_name.portal[each.key].domain_name
  stage       = aws_apigatewayv2_stage.portal.id
}

resource "aws_route53_record" "portal" {
  for_each = local.domains
  zone_id  = each.value.zone
  name     = each.value.host
  type     = "A"

  alias {
    name                   = aws_apigatewayv2_domain_name.portal[each.key].domain_name_configuration[0].target_domain_name
    zone_id                = aws_apigatewayv2_domain_name.portal[each.key].domain_name_configuration[0].hosted_zone_id
    evaluate_target_health = false
  }

  depends_on = [aws_apigatewayv2_api_mapping.portal, aws_lambda_permission.gateway, aws_lambda_permission.admin, aws_apigatewayv2_route.portal, aws_apigatewayv2_route.admin]
}
