#ifndef INCARNATION_H
#define INCARNATION_H
#include <stdint.h>
typedef struct { unsigned char domain[16]; uint64_t generation; } Incarnation;
/* Nonzero domain is externally provisioned; SQLite signed INTEGER range. */
#define INC_MAX INT64_MAX
int inc_allocate(const char *path, const unsigned char domain[16], Incarnation *out);
#endif
