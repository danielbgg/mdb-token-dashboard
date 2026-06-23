<!--
Sync Impact Report
Version change: template -> 1.0.0
Modified principles:
- [PRINCIPLE_1_NAME] -> I. Code Quality Is a Release Gate
- [PRINCIPLE_2_NAME] -> II. Tests Prove Behavior
- [PRINCIPLE_3_NAME] -> III. UX Consistency Is Product Quality
- [PRINCIPLE_4_NAME] -> IV. Performance Budgets Are Non-Negotiable
Added sections:
- Engineering Standards
- Delivery Workflow & Quality Gates
Removed sections:
- [PRINCIPLE_5_NAME] placeholder
- [SECTION_2_NAME] placeholder
- [SECTION_3_NAME] placeholder
Templates requiring updates:
- ✅ .specify/templates/plan-template.md
- ✅ .specify/templates/spec-template.md
- ✅ .specify/templates/tasks-template.md
Follow-up TODOs:
- None
-->

# MDB Token Dashboard Constitution

## Core Principles

### I. Code Quality Is a Release Gate
All production code MUST be readable, modular, and maintainable. Every change MUST include
clear naming, bounded function/class responsibilities, and static analysis compliance (lint,
type checks, formatting) with no unresolved errors. Pull requests MUST not merge with
unreviewed TODOs in modified production paths.

Rationale: Sustainable delivery depends on reducing defect injection and keeping change cost
predictable as the codebase grows.

### II. Tests Prove Behavior
Every behavior change MUST be covered by automated tests at the appropriate level
(unit/integration/end-to-end) and MUST fail before implementation when introducing new
behavior. Bug fixes MUST include a regression test that reproduces the issue. Flaky tests MUST
be fixed or removed before merge; retry-only strategies are not acceptable evidence.

Rationale: Test evidence is the primary proof that shipped behavior matches intended behavior
and remains stable over time.

### III. UX Consistency Is Product Quality
User-facing experiences MUST follow shared interaction patterns, terminology, accessibility
baselines, and visual hierarchy across screens and flows. New UI work MUST align with existing
design tokens/components or explicitly define and document new tokens before use. Core flows
MUST be usable on mobile and desktop viewports supported by the project.

Rationale: Consistency reduces user errors, lowers cognitive load, and improves trust in the
product.

### IV. Performance Budgets Are Non-Negotiable
Features MUST define measurable performance budgets during planning and validate them before
release. At minimum, each feature MUST identify latency targets for key interactions and the
expected impact on memory/network utilization where relevant. Changes that exceed agreed
budgets MUST not ship without an approved exception and a remediation plan.

Rationale: Explicit budgets prevent gradual performance regressions and protect user experience
as feature complexity increases.

## Engineering Standards

- Code MUST pass linting, formatting, and type checks in CI before merge.
- Dependencies MUST be actively maintained; adding unmaintained packages is prohibited unless
	risk is documented and accepted.
- Accessibility for user-facing changes MUST include keyboard navigation, semantic structure,
	and contrast checks appropriate to the UI surface.
- Performance-sensitive paths SHOULD include instrumentation or benchmark coverage when practical.

## Delivery Workflow & Quality Gates

- Specification, plan, and tasks MUST explicitly address code quality, tests, UX consistency,
	and performance requirements.
- PR review MUST verify test coverage sufficiency, UX consistency, and performance impact notes.
- Release candidates MUST pass all automated checks and critical-path manual UX validation.
- Exceptions to any principle MUST be documented in the PR with owner, scope, expiry date,
	and rollback/remediation strategy.

## Governance

This constitution supersedes conflicting local practices for this repository. Amendments require:
1) a documented proposal, 2) reviewer approval from maintainers, and 3) updates to dependent
templates and process docs in the same change. Versioning follows semantic versioning:
MAJOR for incompatible governance changes, MINOR for new principles or materially expanded
requirements, and PATCH for clarifications that do not alter enforcement intent. Compliance is
checked during planning, code review, and pre-release verification.

**Version**: 1.0.0 | **Ratified**: 2026-06-23 | **Last Amended**: 2026-06-23
