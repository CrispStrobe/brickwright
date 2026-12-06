/* SPDX-License-Identifier: BSD-3-Clause */
#include "adapter.h"
#include <crisp/crc16.h>

#if INT_MAX < 65535
#error The Pascual CRC result needs a Pascal integer that can represent 65535
#endif

PInteger CRISPCRC16(const PString *text)
{
    cl_u16 checksum;
    /* PString stores its byte length, including any embedded NULs. */
    cl_crc16(text->value, text->len, &checksum);
    return (PInteger)checksum;
}
