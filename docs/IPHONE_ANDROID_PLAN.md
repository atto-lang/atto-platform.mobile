# iPhone and Android plan

**Status: planned. Atto actor programs do not run on phones today.** Decided 2026-12-31.

Use [atto-source.llvm](https://github.com/atto-lang/atto-source.llvm) for both iPhone and Android. Apple's Swift compiler and Android's native toolchain (the NDK) are both built on LLVM, so one Atto compiler can cover both.

## How it works

1. Atto code, including its actors, is compiled ahead of time to a native library.
2. A thin app in Swift (iPhone) or Kotlin (Android) draws the screens and calls into the library through a C interface. Android reaches it through JNI.
3. The app owns the main thread, permissions and lifecycle. Atto actors run on their own background threads and send results back to the main thread.

| | iPhone | Android |
| --- | --- | --- |
| Target | `arm64-apple-ios` | `aarch64-linux-android` |
| Library | Static library or XCFramework | `.so` inside the app |
| App shell | Swift | Kotlin and JNI |
| First test | iPhone simulator | Android emulator |

## Which compiler

| Compiler | Phones | Why |
| --- | --- | --- |
| [atto-source.llvm](https://github.com/atto-lang/atto-source.llvm) | **Both** | Compiles ahead of time to native code |
| [atto-source.graal](https://github.com/atto-lang/atto-source.graal) | Not a fit | It relies on Graal's JIT, which iPhone apps can't use, and on a JVM or GraalVM image, which Android apps don't run on |
| [atto-source.java](https://github.com/atto-lang/atto-source.java) | Android only, maybe later | Android can convert Java bytecode, but the Atto runtime would need porting. Useful for calling Android APIs directly |

### Why no JIT on iPhone

iOS lets an app write and then run new machine code only if it has an Apple-only entitlement ([Apple Platform Security](https://support.apple.com/guide/security/security-of-runtime-process-sec15bfe098e/web)). Apple offers JIT access to approved alternative browser engines, not to ordinary apps ([Apple](https://developer.apple.com/support/alternative-browser-engines/)). Separately, [App Review Guideline 2.5.2](https://developer.apple.com/app-store/review/guidelines/) bars downloading code that changes an app's features. So all Atto code ships inside the signed app, with no hot code loading.

### What stops atto-source.java on Android today

The bytecode version is not the main problem. Android's converter, D8, accepts Java 22 class files: its [8.7 branch](https://r8.googlesource.com/r8/+/refs/heads/8.7/src/main/java/com/android/tools/r8/utils/InternalOptions.java) already accepts Java 24. The runtime is the problem:

- It uses virtual threads and, in two classes, `java.lang.foreign`. [Android's `Thread` API](https://developer.android.com/reference/java/lang/Thread) has no virtual threads. Google's [Java version table](https://developer.android.com/build/jdks) lists Java 17 for Android 14.
- Its small C library provides actor memory, the preferred actor threads and a mailbox between processes. It would have to be built for Android.

## What already runs

[AttoXP](https://github.com/atto-xp/atto-xp-docs/blob/main/docs/STATUS.md) already runs two small Atto apps, a counter and a navigation demo, on an iPhone simulator and an Android emulator in CI. Their Atto code was compiled by atto-source.llvm. **They have no actors:** the Atto code runs on the app's main thread and keeps its state in one integer. Nothing has run on a physical phone.

## First step

One small Atto **actor** program, compiled by atto-source.llvm, running on an iPhone simulator and an Android emulator. It starts after the compiler demos pass and the pending merges land.

It is done when, on both:

- the app starts the Atto library, sends an actor messages and shows its replies;
- the actor runs off the main thread and keeps its state between messages;
- an actor timer fires;
- the app goes to the background and returns without losing actor state or crashing;
- the exact compiler commit, tool versions and output are recorded.

Physical phones, app signing and store submission come later. The full bar for calling a phone "supported" is in [TARGET_CONTRACT.md](TARGET_CONTRACT.md).

## What atto-source.llvm needs

From reading the source at `87bbd32`. Nothing here has been built or tested for a phone.

| Area | Today | Needed |
| --- | --- | --- |
| Compiler target | The Android target accepts only simple integer functions and rejects actors. There is no iOS target | Let both targets compile actors |
| Library output | Actor programs are built around a `main` function | Start, send and stop functions that a Swift or Kotlin app can call |
| Actor scheduler | Uses POSIX threads. CPU pinning is compiled only for glibc Linux, and other Linux systems refuse it | Build it for both phones with pinning off, and choose a small thread count |
| Timers | Use the monotonic clock. It keeps counting during sleep on Apple systems and stops on Linux | Choose one rule for timers that come due while the phone sleeps |
| Networking | Socket readiness supports Apple and Linux, but two TCP and actor networking files are Linux-only | Port or replace those files for iPhone, and test both |
| App pausing | No pause or resume support found | Stop taking new work, save state, then resume. iOS and Android can suspend or end a background app |
| Failures | Internal errors call `abort()`, which would close the whole app | Report failures to the app where that is safe |
| Android packaging | Not covered | Align libraries to [16 KB pages](https://developer.android.com/guide/practices/page-sizes), which Google Play requires for apps targeting Android 15 or newer |

## Other approaches in this repository

Open pull requests here also explore running Atto as JavaScript or WebAssembly inside a web view, and [PORTABLE_MOBILE_PROFILES.md](PORTABLE_MOBILE_PROFILES.md) proposes keeping that option. This plan makes native code from atto-source.llvm the main route. It does not decide whether the web view work continues.
