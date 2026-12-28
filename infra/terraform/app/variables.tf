variable "image_tag" {
  description = "Tag of the tc-api and tc-render images to run. scripts/deploy-prod.sh sets this."
  type        = string
}

variable "api_domain" {
  description = "Domain for the API, with an A record pointing at the api_ip output. Empty uses a free sslip.io name."
  type        = string
  default     = ""
}

variable "availability_zone" {
  description = "Zone for the instance and its data volume. Changing it replaces the database volume."
  type        = string
  default     = "us-east-1a"
}
