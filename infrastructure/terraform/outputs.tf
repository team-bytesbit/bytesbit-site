output "pages_url" {
  value       = "https://${cloudflare_pages_project.bytesbit_site.subdomain}"
  description = "Default Cloudflare Pages URL"
}

output "custom_domain" {
  value       = "https://${cloudflare_pages_domain.root.domain}"
  description = "Production custom domain URL"
}

output "d1_database_id" {
  value       = cloudflare_d1_database.vault_db.id
  description = "D1 Database ID — paste into wrangler.jsonc"
}

output "r2_bucket_name" {
  value       = cloudflare_r2_bucket.vault_bucket.name
  description = "Private R2 Bucket name"
}

output "kv_namespace_id" {
  value       = cloudflare_workers_kv_namespace.session_kv.id
  description = "KV Namespace ID — paste into wrangler.jsonc"
}
