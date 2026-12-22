variable "owner_user_ids" {
  type        = set(string)
  default     = []
  description = "Verified portal account IDs allowed to manage staff access."
  validation {
    condition     = length(var.owner_user_ids) <= 8 && alltrue([for id in var.owner_user_ids : can(regex("^[A-Za-z0-9_-]{1,128}$", id))])
    error_message = "Use up to eight account IDs from the portal."
  }
}

variable "account_id" {
  type        = string
  description = "AWS account that owns the portal and credits."
  validation {
    condition     = can(regex("^[0-9]{12}$", var.account_id))
    error_message = "Supply the 12-digit AWS account ID."
  }
}

variable "name" {
  type    = string
  default = "innovation-ireland-portal"
  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,35}[a-z0-9]$", var.name)) && !strcontains(var.name, "--")
    error_message = "Use a short lowercase AWS resource name with single hyphens."
  }
}

variable "domain" {
  type    = string
  default = "portal.innovationireland.org"
  validation {
    condition     = can(regex("^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?){2,}$", var.domain)) && length(var.domain) <= 190
    error_message = "Supply a dedicated portal hostname."
  }
}

variable "zone_id" {
  type        = string
  default     = null
  description = "Existing authoritative Route 53 zone ID. When omitted, delegate a new portal subdomain zone."
}

variable "enable_turas_domain" {
  type        = bool
  default     = false
  description = "Enable the HTTPS redirect from hackturas.ie only after registration."
}

variable "turas_zone_id" {
  type        = string
  default     = null
  description = "Existing authoritative hackturas.ie Route 53 zone. When enabled without this ID Terraform creates the zone."
}

variable "oauth" {
  type = object({
    GITHUB_CLIENT_ID     = optional(string, "")
    GITHUB_CLIENT_SECRET = optional(string, "")
    GOOGLE_CLIENT_ID     = optional(string, "")
    GOOGLE_CLIENT_SECRET = optional(string, "")
  })
  default   = {}
  sensitive = true
  ephemeral = true
  validation {
    condition = (
      (var.oauth.GITHUB_CLIENT_ID == "") == (var.oauth.GITHUB_CLIENT_SECRET == "") &&
      (var.oauth.GOOGLE_CLIENT_ID == "") == (var.oauth.GOOGLE_CLIENT_SECRET == "") &&
      length(jsonencode(var.oauth)) <= 4096
    )
    error_message = "Supply each provider's client ID and secret together, within 4096 characters."
  }
}

variable "oauth_revision" {
  type        = number
  default     = 1
  description = "Increment when changing the write-only OAuth credentials."
}

variable "database_password_revision" {
  type        = number
  default     = 1
  description = "Increment to replace the application and admin panel DB credentials."
}

variable "event_mode" {
  type        = bool
  default     = false
  description = "Raise the always-on writer floor from 0.5 to 2 ACUs before a busy event. Both modes scale up to 8 ACUs."
}

variable "events" {
  type = map(object({
    name         = string
    information  = optional(string)
    apply_until  = string
    submit_until = string
  }))
  default = {}
  validation {
    condition = alltrue([for slug, event in var.events :
      can(regex("^[a-z0-9][a-z0-9-]{0,62}$", slug)) &&
      length(trimspace(event.name)) > 0 && length(event.name) <= 120 &&
      (event.information == null ? true : length(trimspace(event.information)) > 0 && length(event.information) <= 4000) &&
      try(timecmp(event.apply_until, event.submit_until) <= 0, false)
    ])
    error_message = "Supply a slug, name, optional information up to 4000 characters and ordered RFC 3339 deadlines."
  }
}
