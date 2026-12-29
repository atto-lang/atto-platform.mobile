# Common 32-source mobile parity expansion

Generate the exact 32 arithmetic sources already used by five-backends.mjs.
Java's test overlay runs each source through the real linked Truffle guest;
.NET publishes a real native compiler and native executable for each source
in four eight-case shards. No CIL-only or JIT result substitutes for NET
NativeAOT. Java remains JVM execution, not Native Image. Full-width i64
cases outside portable exit status, actual mobile-device execution, and
general language parity remain separate. Existing five-backend source
evidence uses the same generator expression and order.
