output "name_servers" {
  value = var.zone_id == null ? aws_route53_zone.portal[0].name_servers : []
}

output "portal_url" {
  value = "https://${var.domain}"
}

output "turas_url" {
  value = "https://${var.domain}/events/turas"
}

output "turas_name_servers" {
  value = var.enable_turas_domain && var.turas_zone_id == null ? aws_route53_zone.turas[0].name_servers : []
}

output "oauth_callbacks" {
  value = { for provider in ["github", "google"] : provider => "https://${var.domain}/api/auth/callback/${provider}" }
}

output "cluster_arn" {
  value = aws_rds_cluster.portal.arn
}

output "admin_url" {
  value = "https://${var.domain}/admin"
}
