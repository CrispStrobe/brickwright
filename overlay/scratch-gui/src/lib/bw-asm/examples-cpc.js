// SPDX-License-Identifier: BSD-3-Clause
const screenMessage = {
    en: {label: 'Print on the CPC screen'},
    de: {label: 'Text auf dem CPC-Bildschirm'}
};

export const CPC_SCREEN_MESSAGE = {
    id: 'cpc-screen-message',
    label: screenMessage.en.label,
    labelDe: screenMessage.de.label,
    source: ` ORG &8000
 ; The CPC firmware prints the character in A.
 LD A,72
 CALL &BB5A
 LD A,73
 CALL &BB5A
 RET`
};
