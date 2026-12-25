MAKEFLAGS += --warn-undefined-variables
SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := all
.DELETE_ON_ERROR:
.SUFFIXES:

# include makefiles
export SELF ?= $(MAKE)
PROJECT_PATH ?= $(shell pwd)
include $(PROJECT_PATH)/Makefile.*

REPO_NAME ?= $(shell basename $(CURDIR))

# use the Renovate version pinned in package-lock.json
export PATH := $(PROJECT_PATH)/node_modules/.bin:$(PATH)
RENOVATE_CONFIGS := $(filter-out package%.json,$(wildcard *.json))

#-------------------------------------------------------------------------------
# lint
#-------------------------------------------------------------------------------

## Lint YAML files
lint/yaml:
	@command -v yamllint > /dev/null 2>&1 || (echo "[ERROR] yamllint is not installed." && exit 1)
	@echo "[INFO] Linting YAML files in '$(REPO_NAME)'."
	@yamllint --strict .
.PHONY: lint/yaml

## Lint and audit GitHub Actions workflows
lint/actions:
	@command -v actionlint > /dev/null 2>&1 || (echo "[ERROR] actionlint is not installed." && exit 1)
	@command -v zizmor > /dev/null 2>&1 || (echo "[ERROR] zizmor is not installed." && exit 1)
	@echo "[INFO] Linting GitHub Actions workflows in '$(REPO_NAME)'."
	@actionlint
	@echo "[INFO] Auditing GitHub Actions workflows in '$(REPO_NAME)'."
	@zizmor .
.PHONY: lint/actions

## Validate the presets and this repo's Renovate config
lint/renovate:
	@command -v renovate-config-validator > /dev/null 2>&1 || (echo "[ERROR] renovate-config-validator is not installed. Run 'npm ci'." && exit 1)
	@echo "[INFO] Validating Renovate configs in '$(REPO_NAME)'."
	@renovate-config-validator --strict --no-global $(RENOVATE_CONFIGS)
.PHONY: lint/renovate

## Run all linters
lint: lint/yaml lint/actions lint/renovate
.PHONY: lint

#-------------------------------------------------------------------------------
# test
#-------------------------------------------------------------------------------

## Test the preset rules with Renovate's rule engine
test:
	@test -d node_modules/renovate || (echo "[ERROR] renovate is not installed. Run 'npm ci'." && exit 1)
	@echo "[INFO] Testing presets in '$(REPO_NAME)'."
	@node --test tests/*.test.mjs
.PHONY: test

## Run all linters and tests
all: lint test
.PHONY: all

#-------------------------------------------------------------------------------
# clean
#-------------------------------------------------------------------------------

## Clean everything
clean:
	@echo "[INFO] Removing installed Node packages in '$(REPO_NAME)'."
	@rm -rf node_modules
.PHONY: clean
