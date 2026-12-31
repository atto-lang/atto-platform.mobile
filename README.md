> **AI agent instructions (organization-wide):** Before working on code, issues, or pull requests, read and follow the [organization `AGENTS.md`](https://github.com/atto-lang/.github/blob/main/AGENTS.md), including its **merge-first stealth-development policy**. Honor any repository-local `AGENTS.md`, explicit holds, and GitHub-enforced rules.

# atto-platform.mobile

Mobile compilation and runtime integration for AttoLang applications.

## iPhone and Android plan

**Planned, not working yet.** Atto code and actors compile to a native library with [atto-source.llvm](https://github.com/atto-lang/atto-source.llvm), for both iPhone and Android. A thin Swift or Kotlin app draws the screens and calls into it. See the [full plan](docs/IPHONE_ANDROID_PLAN.md) for the first step, the compiler choice and what is missing.

## Naming migration and language authority

This repository is maintained at [atto-lang/atto-platform.mobile](https://github.com/atto-lang/atto-platform.mobile); use `https://github.com/atto-lang/atto-platform.mobile.git` for Git remotes and canonical `.atto` source examples. The normative language contract is [atto-spec](https://github.com/atto-lang/atto-spec), with executable guest evidence tracked by [atto-platform-conformance](https://github.com/atto-lang/atto-platform-conformance). Follow current ownership, borrowing, effects, actor, and syntax rules there; do not infer implemented features from a README or unexecuted CI.

## Scope

Mobile target build chains, host APIs, lifecycle integration, and device testing.

## Portability contract

The AttoLang language contract must remain separate from target-specific capabilities. Document supported toolchains, devices, platform APIs, memory limits, runtime constraints, and unsupported features explicitly.

## Verification

Where feasible, use real devices or representative emulators in addition to host-side tests. Record toolchain versions, target profiles, exact commit SHAs, and execution evidence. A successful build alone is not proof of runtime semantics.

## Development status

This is a statement of intended project responsibilities. Consult source files and CI for verified implementation or release status; do not assume all targets are supported.

## Related projects

- [AttoLang](https://github.com/atto-lang)
- [Target profiles](https://github.com/atto-lang/atto-target-profiles)
- [Platform conformance](https://github.com/atto-lang/atto-platform-conformance)

## Repository ownership and contribution routing

**Belongs here:** Mobile OS host integration, Android/iOS app lifecycle, sandbox permissions, packaging/ABI and real-device tests.

**Belongs elsewhere:** Cross-device UI components belong in atto-runtime-ui; compiler lowering in atto-source.*; portable semantics in atto-spec.

**Security and portability boundary:** Do not promise perpetual background servers on stock mobile OSes; constrain device capabilities, signing, native handles and suspension/background lifecycle.

AttoLang is the canonical project name; new source, examples and documentation use `.atto` and the `atto-lang` repository organization. This README defines scope, not feature readiness.

**Acceptance:** name exact source SHA/tree, runtime/toolchain, positive and negative checks and execution receipt before claiming support. Host-only tests and empty CI steps do not prove guest execution.

## Mobile runtime implementation seed

The platform-neutral value-only C UI admission contract is in
[`shared/include/atto_mobile_ui_v1.h`](shared/include/atto_mobile_ui_v1.h),
with implementation and negative tests under `shared/src` and `shared/tests`.
Run `make test` on a C11 host. This verifies **only** scalar preflight checks:
it does not execute an AttoLang guest, UI renderer, actor scheduler or mobile device.

The `ios/` tree separates runtime, Objective-C/C ABI, Swift transport,
UIKit, future SwiftUI, actor-to-main-thread admission, lifecycle,
permissions, packaging and device tests. `android/` documents the JNI/
Kotlin native path and proposed ART alternative. Do not infer production
readiness from directory creation.

AttoXP integration PRs: [iOS #16](https://github.com/atto-xp/atto-xp-ios/pull/16),
[Android #15](https://github.com/atto-xp/atto-xp-android/pull/15),
[conformance #22](https://github.com/atto-xp/atto-xp-conformance/pull/22),
[docs #10](https://github.com/atto-xp/atto-xp-docs/pull/10).

## Legacy migration provenance and gates

The archived predecessor is [ores-truffle-oreslang/oreslang-platform.mobile](https://github.com/ores-truffle-oreslang/oreslang-platform.mobile). The current AttoLang repository has a separate numeric GitHub ID. Historical `.ores` inputs and CLI/package names are compatibility history; new source uses `.atto`. Native iOS/Android target bindings, device lifecycle constraints and secure device capability tests belong here; do not promise unrestricted background execution or managed cloud operations. Host-only checks do not establish guest parity, AOT, zero-GC or safe production use.

[atto-lang](https://github.com/atto-lang) owns the language, compiler/runtime, targets, libraries and conformance; [atto-co](https://github.com/atto-co) is separately scoped to hosted control planes, deployment, tenancy and billing. Future transfers or carve-outs require owner authorization and security review. Inventory exact SHA/tree, numeric ID, permissions, protections, PRs, releases, packages, dependencies, runners, secrets, applications, webhooks, Pages, deploy keys and rollback ownership; verify preservation and retest consumers after an authorized transfer. Never mirror private code without authorization. Zero-step jobs are NOT_EXECUTED; host-only checks do not establish compiled guest execution or production readiness.

Historical planning: [coordination issue #26](https://github.com/ores-truffle-oreslang/.github/issues/26) and [migration runbook #25](https://github.com/ores-truffle-oreslang/.github/pull/25).
