output "cloudfront_domain" {
  value = aws_cloudfront_distribution.main.domain_name
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.main.id
}

output "frontend_bucket" {
  value = aws_s3_bucket.frontend.bucket
}

output "lambda_function_name" {
  value = aws_lambda_function.backend.function_name
}

output "lambda_alias" {
  value = aws_lambda_alias.live.name
}

output "backup_bucket" {
  value = aws_s3_bucket.backup.bucket
}

output "backup_role_arn" {
  value = aws_iam_role.backup.arn
}

output "function_url" {
  value = aws_lambda_function_url.live.function_url
}

output "sefaz_fetch_function_name" {
  value = aws_lambda_function.sefaz_fetch.function_name
}
