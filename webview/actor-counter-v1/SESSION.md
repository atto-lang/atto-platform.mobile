# Persistent actor session candidate
A single trusted Wasm actor instance owns the counter throughout its lifetime.
The host delivers only a sequential command ID and command, validates a single
bounded output and newline, and publishes only after normal receive completion.
Invalid or duplicate requests are rejected before admission. One loading or
receiving operation at a time; busy requests are rejected, not queued.
A trap or incomplete output after admission poisons the session: never retry an
uncertain command or silently reinitialize from a UI copy. The worker entry is
a candidate for a later mobile profile; it is not packaged or installed yet.
No durability, arbitrary guest safety, concurrent receive, native widgets, or
JavaScript actor parity is claimed. Existing mobile profiles stay unchanged.

Scalar actor ABI includes one exported 64 KiB memory. Admission requires its initial size and non-shared buffer; no host access is exposed. The pinned compiler emits fixed memory; the host does not prove arbitrary module limits. The new compiled invalid-output control verifies terminal poisoning. The abstract session model checks seven obligations and two weakened admission controls; it models serialized logical admissions, not the complete worker or browser.
