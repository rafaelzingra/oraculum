# Feature 017: consulta à SEFAZ-SP a partir de São Paulo. Sem URL pública; só a role do backend a invoca.
locals {
  sefaz_function_name = "${local.name}-sefaz-fetch"
}

data "archive_file" "sefaz_fetch" {
  type        = "zip"
  source_file = "${path.module}/sefaz-fetch/index.mjs"
  output_path = "${path.module}/.terraform/sefaz-fetch.zip"
}

resource "aws_cloudwatch_log_group" "sefaz_fetch" {
  provider = aws.sao_paulo

  name              = "/aws/lambda/${local.sefaz_function_name}"
  retention_in_days = 14
}

resource "aws_iam_role" "sefaz_fetch" {
  name               = "${local.sefaz_function_name}-execution"
  assume_role_policy = data.aws_iam_policy_document.lambda_assume.json
}

data "aws_iam_policy_document" "sefaz_fetch_logs" {
  statement {
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.sefaz_fetch.arn}:*"]
  }
}

resource "aws_iam_role_policy" "sefaz_fetch_logs" {
  name   = "logs"
  role   = aws_iam_role.sefaz_fetch.id
  policy = data.aws_iam_policy_document.sefaz_fetch_logs.json
}

resource "aws_lambda_function" "sefaz_fetch" {
  provider = aws.sao_paulo

  function_name    = local.sefaz_function_name
  role             = aws_iam_role.sefaz_fetch.arn
  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  memory_size      = 128
  timeout          = 12
  filename         = data.archive_file.sefaz_fetch.output_path
  source_code_hash = data.archive_file.sefaz_fetch.output_base64sha256

  depends_on = [
    aws_iam_role_policy.sefaz_fetch_logs,
    aws_cloudwatch_log_group.sefaz_fetch,
  ]
}

data "aws_iam_policy_document" "invoke_sefaz_fetch" {
  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.sefaz_fetch.arn]
  }
}

resource "aws_iam_role_policy" "invoke_sefaz_fetch" {
  name   = "${local.function_name}-invoke-sefaz-fetch"
  role   = aws_iam_role.lambda.id
  policy = data.aws_iam_policy_document.invoke_sefaz_fetch.json
}
