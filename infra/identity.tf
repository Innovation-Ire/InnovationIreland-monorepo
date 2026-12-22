ephemeral "random_password" "signing" {
  length  = 64
  special = false
}

resource "aws_secretsmanager_secret" "auth" {
  for_each = toset(["signing", "oauth"])
  name     = "${var.name}/auth/${each.key}"
}

resource "aws_secretsmanager_secret_version" "signing" {
  secret_id                = aws_secretsmanager_secret.auth["signing"].id
  secret_string_wo         = ephemeral.random_password.signing.result
  secret_string_wo_version = 1
}

resource "aws_secretsmanager_secret_version" "oauth" {
  secret_id                = aws_secretsmanager_secret.auth["oauth"].id
  secret_string_wo         = jsonencode(var.oauth)
  secret_string_wo_version = var.oauth_revision
}

resource "aws_sesv2_email_identity" "portal" {
  email_identity = var.domain
  dkim_signing_attributes {
    next_signing_key_length = "RSA_2048_BIT"
  }
}

resource "aws_route53_record" "dkim" {
  count   = 3
  zone_id = local.zone_id
  name    = "${aws_sesv2_email_identity.portal.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${var.domain}"
  type    = "CNAME"
  ttl     = 300
  records = ["${aws_sesv2_email_identity.portal.dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
}

resource "aws_route53_record" "dmarc" {
  zone_id = local.zone_id
  name    = "_dmarc.${var.domain}"
  type    = "TXT"
  ttl     = 300
  records = ["v=DMARC1; p=quarantine"]
}
