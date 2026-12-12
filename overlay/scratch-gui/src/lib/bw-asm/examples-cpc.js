// SPDX-License-Identifier: BSD-3-Clause
export const CPC_SCREEN_MESSAGE = {
    id: 'cpc-screen-message',
    label: 'Print on the CPC screen',
    labelDe: 'Text auf dem CPC-Bildschirm',
    source: ` ORG &8000
 ; The CPC firmware prints the character in A.
 LD A,72
 CALL &BB5A
 LD A,73
 CALL &BB5A
 RET`
};
