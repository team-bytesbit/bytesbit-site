variable "cloudflare_api_token" {
  type        = string
  description = "Cloudflare API token with Pages Edit & DNS Edit permissions"
  sensitive   = true
}

variable "cloudflare_account_id" {
  type        = string
  description = "Cloudflare account ID"
}

variable "cloudflare_zone_id" {
  type        = string
  description = "Cloudflare Zone ID for bytesbit.tech"
}

variable "pages_project_name" {
  type        = string
  default     = "bytesbit-site"
  description = "Cloudflare Pages project name"
}

variable "domain" {
  type        = string
  default     = "bytesbit.tech"
  description = "Custom domain for the CTF team website"
}
