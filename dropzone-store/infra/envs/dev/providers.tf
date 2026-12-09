# Every resource carries these tags. `Project` is the cost allocation tag article 1 reads its
# cost from (spec section 9).
provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project   = "dropzone-store"
      Env       = var.env
      ManagedBy = "terraform"
    }
  }
}
