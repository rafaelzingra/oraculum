# O nome do bucket de estado não é versionado: informe com
# terraform init -backend-config="bucket=<nome>" (ver docs/aws-infrastructure.md).
terraform {
  backend "s3" {
    key          = "oraculum/prod/terraform.tfstate"
    region       = "us-east-1"
    use_lockfile = true
    encrypt      = true
  }
}
