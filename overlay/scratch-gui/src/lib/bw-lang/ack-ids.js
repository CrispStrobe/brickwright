// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

// The ACK identities a saved Code document may name. They live apart from
// ack.js so that reading a project (bw-project-bundle → code-source-document-
// record) does not pull the ACK compiler routes, image validators and runtimes
// into the first load. test/code-source-document-record.test.mjs keeps
// ACK_SOURCE_LANGUAGE_IDS equal to Object.keys(ACK_SOURCE_LANGUAGES).
export const ACK_SOURCE_LANGUAGE_IDS = Object.freeze([
    'pascal', 'modula2', 'ack-basic', 'fortran', 'occam', 'algol68', 'ack-em22', 'ack-em44'
]);

export const ACK_PASCAL_C89_PROVIDER = 'crisplib.crc16.c89';
