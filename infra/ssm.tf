locals {
  ssm_parameters = {
    "db-url"               = "${var.neon_pooler_url}${strcontains(var.neon_pooler_url, "?") ? "&" : "?"}connectTimeout=10"
    "db-username"          = var.neon_user
    "db-password"          = var.neon_password
    "jwt-secret"           = random_password.jwt_secret.result
    "google-client-id"     = var.google_client_id
    "google-client-secret" = var.google_client_secret
    "origin-secret"        = random_password.origin_secret.result
    "calendar-token-key"   = random_bytes.calendar_token_key.base64
    "gemini-api-key"       = var.gemini_api_key
  }
}

# Cópia canônica dos valores (a Lambda os recebe como variáveis de ambiente, ADR-002).
resource "aws_ssm_parameter" "prod" {
  for_each = nonsensitive(toset(keys(local.ssm_parameters)))

  name  = "${local.ssm_prefix}/${each.key}"
  type  = "SecureString"
  value = local.ssm_parameters[each.key]
}
