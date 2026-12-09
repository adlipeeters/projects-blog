# Dropzone store: every command the project needs.
#
#   make              this list
#   make check        what a change has to pass: types, lint, tests, format, terraform
#   make up           first deploy: ECR, the image, everything else, migrations, the storefront
#   make deploy       ship a new API image
#   make destroy      remove the whole stack
#
# The stack costs money every hour it exists. Nothing here applies without terraform asking.

ENV ?= dev
REGION ?= eu-central-1
TF := terraform -chdir=infra/envs/$(ENV)
TAG_FILE := .image-tag

# Recursive (=) on purpose: `make help` must not call AWS or terraform.
IMAGE_TAG = $(shell cat $(TAG_FILE) 2>/dev/null || echo bootstrap)
TF_VARS = -var image_tag=$(IMAGE_TAG)
out = $(shell $(TF) output -raw $(1))

.DEFAULT_GOAL := help

##@ Getting around

help: ## Show this list
	@awk 'BEGIN {FS = ":.*?## "} /^##@/ {printf "\n%s\n", substr($$0, 5)} /^[a-zA-Z0-9_-]+:.*?## / {printf "  %-14s %s\n", $$1, $$2}' $(MAKEFILE_LIST)
	@echo ""

##@ Local

install: ## Install dependencies
	pnpm install

db-up: ## Start the local Postgres (Docker)
	docker compose up -d --wait

db-local: db-up ## Migrate and seed the local database
	cd api && pnpm exec prisma migrate deploy && pnpm db:seed

dev-api: ## API on :3001 against the local database
	cd api && pnpm dev

dev-web: ## Storefront on :5173, proxying /api to :3001
	cd web && pnpm dev

##@ Checks

typecheck: ## tsc in every package
	pnpm typecheck

lint: ## eslint
	pnpm lint

format: ## Rewrite with prettier and terraform fmt
	pnpm format
	terraform fmt -recursive infra

test: ## Unit tests
	pnpm test

test-db: db-up ## API tests against the local Postgres
	cd api && DB_TESTS=1 pnpm test

check: typecheck lint test ## Everything a change has to pass
	pnpm format:check
	terraform fmt -check -recursive infra
	$(TF) validate

##@ Infrastructure

tf-init: ## terraform init, after adding a module or provider
	$(TF) init -input=false

plan: ## What apply would change
	$(TF) plan $(TF_VARS)

apply: ## Apply with the current image tag (terraform asks first)
	$(TF) apply $(TF_VARS)

up: ## First deploy: ECR, image, stack, migrations, storefront
	$(TF) apply -target=module.app.aws_ecr_repository.api
	$(MAKE) image
	$(TF) apply $(TF_VARS)
	$(MAKE) db-migrate web-deploy smoke

destroy: ## Remove everything (terraform asks first)
	$(TF) destroy $(TF_VARS)
	rm -f $(TAG_FILE)

##@ Shipping

image: ## Build the API image for arm64 and push it with a new tag
	$(eval REPO := $(call out,ecr_repository_url))
	$(eval NEW_TAG := $(shell date -u +%Y%m%d-%H%M%S))
	aws ecr get-login-password --region $(REGION) | docker login --username AWS --password-stdin $(firstword $(subst /, ,$(REPO)))
	docker build --platform linux/arm64 -f api/Dockerfile -t $(REPO):$(NEW_TAG) .
	docker push $(REPO):$(NEW_TAG)
	echo $(NEW_TAG) > $(TAG_FILE)

deploy: image ## New API image, then roll the service
	$(TF) apply $(TF_VARS)

db-migrate: ## Run migrations and the seed as a one-off task inside the VPC
	@set -e; \
	SUBNETS=$$($(TF) output -json app_subnet_ids | tr -d '[] "'); \
	TASK=$$(aws ecs run-task --region $(REGION) --cluster $(call out,cluster_name) \
	  --task-definition $(call out,migrate_task_definition) --launch-type FARGATE \
	  --network-configuration "awsvpcConfiguration={subnets=[$$SUBNETS],securityGroups=[$(call out,tasks_security_group_id)],assignPublicIp=DISABLED}" \
	  --query 'tasks[0].taskArn' --output text); \
	echo "migrate task $$TASK"; \
	aws ecs wait tasks-stopped --region $(REGION) --cluster $(call out,cluster_name) --tasks $$TASK; \
	CODE=$$(aws ecs describe-tasks --region $(REGION) --cluster $(call out,cluster_name) --tasks $$TASK \
	  --query 'tasks[0].containers[0].exitCode' --output text); \
	echo "exit code $$CODE"; test "$$CODE" = 0

web-deploy: ## Build the storefront, upload it, invalidate CloudFront
	cd web && pnpm build
	aws s3 sync web/dist s3://$(call out,web_bucket) --delete --exclude config.json
	aws cloudfront create-invalidation --distribution-id $(call out,distribution_id) --paths '/*' --query 'Invalidation.Id' --output text

smoke: ## Health, catalog and an unauthenticated cart call through CloudFront
	@URL=$(call out,url); \
	echo "$$URL"; \
	curl -fsS $$URL/api/health && echo; \
	curl -fsS "$$URL/api/products?category=ropes" | head -c 160 && echo; \
	test "$$(curl -s -o /dev/null -w '%{http_code}' $$URL/api/cart)" = 401 && echo "cart without token: 401"

logs: ## Tail the API logs
	aws logs tail $(call out,log_group_name) --follow --region $(REGION)

.PHONY: help install db-up db-local dev-api dev-web typecheck lint format test test-db check tf-init plan apply up destroy image deploy db-migrate web-deploy smoke logs
