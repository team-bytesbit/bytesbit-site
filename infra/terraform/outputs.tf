output "pages_url" {
  value       = "https://${cloudflare_pages_project.bytesbit_site.subdomain}"
  description = "Default Cloudflare Pages URL"
}

output "custom_domain" {
  value       = "https://${cloudflare_pages_domain.root.domain}"
  description = "Production custom domain URL"
}
