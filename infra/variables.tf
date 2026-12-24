variable "public_base_url" {
  description = "URL pública (https://<id>.cloudfront.net). Vazia no primeiro apply; alimenta FRONTEND_URL e o redirect do Google."
  type        = string
  default     = ""
}

variable "neon_pooler_url" {
  description = "URL JDBC do Neon pelo endpoint -pooler (jdbc:postgresql://...)."
  type        = string
}

variable "neon_user" {
  description = "Usuário do banco no Neon."
  type        = string
  sensitive   = true
}

variable "neon_password" {
  description = "Senha do banco no Neon."
  type        = string
  sensitive   = true
}

variable "google_client_id" {
  description = "Client ID do OAuth do Google."
  type        = string
}

variable "google_client_secret" {
  description = "Client secret do OAuth do Google."
  type        = string
  sensitive   = true
}

variable "allowed_emails" {
  description = "Array JSON com os e-mails que podem ter conta no app (uso pessoal). Vem do secret ALLOWED_EMAILS; nunca escrever os e-mails no repositório."
  type        = string
  sensitive   = true

  validation {
    condition     = can(jsondecode(var.allowed_emails)) && length(try(jsondecode(var.allowed_emails), [])) > 0
    error_message = "allowed_emails precisa ser um array JSON com pelo menos um e-mail, por exemplo [\"voce@exemplo.com\"]."
  }
}

variable "gemini_api_key" {
  description = "Chave do Gemini (Google AI Studio) para a leitura de cupom com IA."
  type        = string
  sensitive   = true
}

variable "github_repository" {
  description = "Repositório no formato owner/repo, usado na confiança OIDC."
  type        = string
}

variable "lambda_zip_path" {
  description = "Caminho do zip do backend (backend/target/oraculum-lambda.zip) usado na criação da função."
  type        = string
}

variable "github_oidc_sub_prefix" {
  description = "Prefixo do sub do token OIDC no formato com IDs (repo:owner@id/repo@id). Vazio aceita só repo:owner/repo."
  type        = string
  default     = ""
}

variable "github_oidc_provider_arn" {
  description = "ARN de um provider OIDC do GitHub já existente na conta. Vazio cria o provider."
  type        = string
  default     = ""
}

variable "admin_emails" {
  description = "Array JSON com os e-mails que veem o painel de administração (feature 052). Vem do secret ADMIN_EMAILS; vazio libera todo usuário logado."
  type        = string
  default     = "[]"
  sensitive   = true

  validation {
    condition     = can(jsondecode(var.admin_emails)) && can(tolist(jsondecode(var.admin_emails)))
    error_message = "admin_emails precisa ser um array JSON de e-mails, por exemplo [\"voce@exemplo.com\"] ou []."
  }
}
