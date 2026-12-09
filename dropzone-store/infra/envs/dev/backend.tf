# State lives in the account's existing state bucket (created by the flash-sale project's
# bootstrap stack) under this project's own key, with S3 native locking.
terraform {
  backend "s3" {
    bucket       = "dropzone-tfstate-adlipeeters"
    key          = "dropzone-store/dev/terraform.tfstate"
    region       = "eu-central-1"
    encrypt      = true
    use_lockfile = true
  }
}
