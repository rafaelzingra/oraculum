resource "random_password" "jwt_secret" {
  length  = 64
  special = false
}

resource "random_password" "origin_secret" {
  length  = 48
  special = false
}

# Chave AES-256 dos tokens do Google Agenda (CalendarTokenCipher): 32 bytes em base64.
resource "random_bytes" "calendar_token_key" {
  length = 32
}

data "aws_iam_policy_document" "lambda_assume" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda" {
  name               = "${local.function_name}-execution"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

resource "aws_iam_role_policy_attachment" "lambda_basic" {
  role       = aws_iam_role.lambda.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${local.function_name}"
  retention_in_days = 14
}

resource "aws_lambda_function" "backend" {
  function_name = local.function_name
  role          = aws_iam_role.lambda.arn
  runtime       = "java21"
  architectures = ["arm64"]
  handler       = "com.oraculum.backend.lambda.StreamLambdaHandler::handleRequest"
  memory_size   = 1024
  timeout       = 30
  publish       = true

  filename         = var.lambda_zip_path
  source_code_hash = filebase64sha256(var.lambda_zip_path)

  # Sem concorrência reservada: com a cota da conta em 10, a AWS recusa reservar (exige 100 livres).
  # A própria cota de 10 execuções simultâneas limita o custo.

  snap_start {
    apply_on = "PublishedVersions"
  }

  environment {
    variables = {
      DB_URL                                     = "${var.neon_pooler_url}${strcontains(var.neon_pooler_url, "?") ? "&" : "?"}connectTimeout=10"
      DB_USERNAME                                = var.neon_user
      DB_PASSWORD                                = var.neon_password
      JWT_SECRET                                 = random_password.jwt_secret.result
      FRONTEND_URL                               = var.public_base_url
      GOOGLE_OIDC_CLIENT_ID                      = var.google_client_id
      GOOGLE_OIDC_CLIENT_SECRET                  = var.google_client_secret
      GOOGLE_OIDC_REDIRECT_URI                   = "${var.public_base_url}/auth/federated/google/callback"
      GOOGLE_CALENDAR_REDIRECT_URI               = "${var.public_base_url}/families/me/calendar/callback"
      CALENDAR_TOKEN_KEY                         = random_bytes.calendar_token_key.base64
      GEMINI_API_KEY                             = var.gemini_api_key
      ALLOWED_EMAILS                             = var.allowed_emails
      ADMIN_EMAILS                               = var.admin_emails
      ADMIN_BUDGET_NAME                          = "oraculum-mensal"
      AWS_ACCOUNT_ID_ADMIN                       = data.aws_caller_identity.current.account_id
      ORIGIN_SECRET                              = random_password.origin_secret.result
      SEFAZ_FETCH_FUNCTION_ARN                   = aws_lambda_function.sefaz_fetch.arn
      MANAGEMENT_HEALTH_DB_ENABLED               = "false"
      MANAGEMENT_HEALTH_DISKSPACE_ENABLED        = "false"
      SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE = "2"
      SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE      = "0"
      JAVA_TOOL_OPTIONS                          = "-XX:+TieredCompilation -XX:TieredStopAtLevel=1"
    }
  }

  # Depois da criação, o código é da feature 024.
  lifecycle {
    ignore_changes = [filename, source_code_hash]
  }

  depends_on = [
    aws_iam_role_policy_attachment.lambda_basic,
    aws_cloudwatch_log_group.lambda,
  ]
}

# Quem move o alias depois da criação é o deploy fora do Terraform (a 024 automatiza).
resource "aws_lambda_alias" "live" {
  name             = "live"
  function_name    = aws_lambda_function.backend.function_name
  function_version = aws_lambda_function.backend.version

  lifecycle {
    ignore_changes = [function_version]
  }
}

resource "aws_lambda_function_url" "live" {
  function_name      = aws_lambda_function.backend.function_name
  qualifier          = aws_lambda_alias.live.name
  authorization_type = "NONE"
}

resource "aws_lambda_permission" "function_url_public" {
  statement_id           = "AllowPublicFunctionUrl"
  action                 = "lambda:InvokeFunctionUrl"
  function_name          = aws_lambda_function.backend.function_name
  qualifier              = aws_lambda_alias.live.name
  principal              = "*"
  function_url_auth_type = "NONE"
}

# Desde out/2025 a AWS exige tambem lambda:InvokeFunction (restrita a chamadas
# via Function URL) para URLs com auth NONE, alem de lambda:InvokeFunctionUrl.
resource "aws_lambda_permission" "function_url_invoke" {
  statement_id             = "AllowPublicFunctionUrlInvoke"
  action                   = "lambda:InvokeFunction"
  function_name            = aws_lambda_function.backend.function_name
  qualifier                = aws_lambda_alias.live.name
  principal                = "*"
  invoked_via_function_url = true
}

# Feature 052: leitura para o painel de administração (métricas, versão publicada e orçamento). Só leitura.
data "aws_iam_policy_document" "admin_read" {
  statement {
    sid       = "ReadMetrics"
    actions   = ["cloudwatch:GetMetricData"]
    resources = ["*"] # a API de métricas não aceita ARN de recurso
  }

  statement {
    sid     = "ReadFunctionVersion"
    actions = ["lambda:GetAlias", "lambda:GetFunction"]
    resources = [
      aws_lambda_function.backend.arn,
      "${aws_lambda_function.backend.arn}:*",
    ]
  }

  statement {
    sid       = "ReadBudget"
    actions   = ["budgets:ViewBudget"]
    resources = ["arn:aws:budgets::${data.aws_caller_identity.current.account_id}:budget/oraculum-mensal"]
  }
}

resource "aws_iam_role_policy" "admin_read" {
  name   = "${local.function_name}-admin-read"
  role   = aws_iam_role.lambda.id
  policy = data.aws_iam_policy_document.admin_read.json
}
