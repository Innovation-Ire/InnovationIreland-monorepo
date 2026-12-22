variable "budget_email" {
  type        = string
  description = "Optional recipient for account-wide AWS spend alerts before credits."
  default     = null
  sensitive   = true
  validation {
    condition     = var.budget_email == null ? true : length(var.budget_email) <= 254 && can(regex("^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$", var.budget_email))
    error_message = "Supply a valid budget notification email address."
  }
}

variable "monthly_budget_usd" {
  type        = number
  description = "Monthly account spend that triggers alerts. This does not cap usage."
  default     = 100
  validation {
    condition     = var.monthly_budget_usd >= 1 && var.monthly_budget_usd == floor(var.monthly_budget_usd)
    error_message = "Use a positive whole-dollar budget."
  }
}

resource "aws_budgets_budget" "account" {
  count        = nonsensitive(var.budget_email != null) ? 1 : 0
  account_id   = var.account_id
  name         = "${var.name}-account-spend"
  budget_type  = "COST"
  time_unit    = "MONTHLY"
  limit_unit   = "USD"
  limit_amount = tostring(var.monthly_budget_usd)

  cost_types {
    include_credit = false
    include_refund = false
  }

  notification {
    notification_type          = "ACTUAL"
    comparison_operator        = "GREATER_THAN"
    threshold_type             = "PERCENTAGE"
    threshold                  = 80
    subscriber_email_addresses = [var.budget_email]
  }

  notification {
    notification_type          = "FORECASTED"
    comparison_operator        = "GREATER_THAN"
    threshold_type             = "PERCENTAGE"
    threshold                  = 100
    subscriber_email_addresses = [var.budget_email]
  }
}
