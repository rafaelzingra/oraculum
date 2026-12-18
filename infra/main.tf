provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      project = "oraculum"
    }
  }
}

data "aws_caller_identity" "current" {}

locals {
  name          = "oraculum"
  function_name = "oraculum-backend"
  ssm_prefix    = "/oraculum/prod"
}
