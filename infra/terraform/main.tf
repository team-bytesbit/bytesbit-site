terraform {
  required_version = ">= 1.6.0"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.40"
    }
  }
}

provider "cloudflare" {
  api_token = var.cloudflare_api_token
}

# Private Obsidian Vault Storage (D1 + R2 + KV)
resource "cloudflare_d1_database" "vault_db" {
  account_id = var.cloudflare_account_id
  name       = "bytesbit-vault-db"
}

resource "cloudflare_r2_bucket" "vault_bucket" {
  account_id = var.cloudflare_account_id
  name       = "bytesbit-private-vault"
}

resource "cloudflare_workers_kv_namespace" "session_kv" {
  account_id = var.cloudflare_account_id
  title      = "bytesbit-session-kv"
}

resource "cloudflare_pages_project" "bytesbit_site" {
  account_id        = var.cloudflare_account_id
  name              = var.pages_project_name
  production_branch = "main"

  build_config {
    build_command   = "pnpm run build"
    destination_dir = "dist"
  }
}

resource "cloudflare_pages_domain" "root" {
  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.bytesbit_site.name
  domain       = var.domain
}

resource "cloudflare_record" "root_cname" {
  zone_id = var.cloudflare_zone_id
  name    = "@"
  content = "${cloudflare_pages_project.bytesbit_site.name}.pages.dev"
  type    = "CNAME"
  proxied = true
  ttl     = 1
}

resource "cloudflare_record" "www_cname" {
  zone_id = var.cloudflare_zone_id
  name    = "www"
  content = var.domain
  type    = "CNAME"
  proxied = true
  ttl     = 1
}
