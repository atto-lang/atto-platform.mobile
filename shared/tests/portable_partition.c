/* Exhaustive finite partition of the host reference, not a compiler guest. */
#include "../include/atto_mobile_ui_v1.h"
#include <stdint.h>
#ifndef MOBILE_WASM
#include <stdio.h>
#endif

uint32_t mobile_case(uint32_t mask, uint32_t b, uint32_t o, uint32_t rev) {
    atto_mobile_ui_intent_v1 i = {
        1, 2, 3, 4, 5, b, o
    };
    atto_mobile_ui_host_v1 h = {
        1, 2, 3, 4, 5, 1, 1, 1, 1, 1, 1
    };
    uint64_t *ids[] = {&i.app, &i.scene, &i.owner, &i.generation};
    for (uint32_t k = 0; k < 4; ++k) {
        if (mask & (1u << (k + 4))) *ids[k] += 16;
        if (mask & (1u << k)) *ids[k] = 0;
    }
    h.on_ui_thread = !(mask & 256u);
    h.alive = !(mask & 512u);
    h.foreground = !(mask & 1024u);
    h.os_permission = !(mask & 2048u);
    h.entitlement = !(mask & 4096u);
    h.actor_grant = !(mask & 8192u);
    if (rev == 1) i.expected_revision = 4;
    if (rev >= 2) h.revision = UINT64_MAX;
    if (rev == 2) i.expected_revision = UINT64_MAX;
    return (uint32_t)atto_mobile_ui_preflight_v1(&i, &h);
}

#ifndef MOBILE_WASM
int main(void) {
    static const uint32_t bytes[] = {0, 1, 65536, 65537, UINT32_MAX};
    static const uint32_t ops[] = {0, 1, 256, 257, UINT32_MAX};
    uint32_t count[8] = {0};
    for (uint32_t m = 0; m < 16384; ++m)
        for (uint32_t b = 0; b < 5; ++b)
            for (uint32_t o = 0; o < 5; ++o)
                for (uint32_t r = 0; r < 4; ++r) {
                    /* Ordered guard masks are independent of the ABI field layout. */
                    const uint32_t guards[] = {m & 15u, m & 256u, m & 240u,
                        m & 1536u, m & 14336u, b == 0 || b > 2 || o == 0 || o > 2,
                        r != 0};
                    uint32_t want = 0;
                    for (uint32_t k = 0; k < 7; ++k)
                        if (guards[k]) { want = k + 1; break; }
                    uint32_t got = mobile_case(m, bytes[b], ops[o], r);
                    if (got != want) {
                        fprintf(stderr, "mismatch %u %u %u %u: %u != %u\n",
                            m, b, o, r, got, want);
                        return 1;
                    }
                    ++count[got];
                }
    for (uint32_t k = 0; k < 8; ++k) printf("%u%c", count[k], k == 7 ? '\n' : ' ');
    return 0;
}
#endif
