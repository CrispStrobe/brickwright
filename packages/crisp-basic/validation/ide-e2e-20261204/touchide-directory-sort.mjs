// SPDX-License-Identifier: BSD-3-Clause
// The caller has verified both pinned blobs. TouchIDE's sole use of Sort%%
// sorts C% entries of its parallel directory type and name arrays, from
// index 1. The compiler's bounded sort has the same ordering as the locked
// Linux x64 SDL sortlib for this signature, including high string bytes.
export function touchIDEDirectorySort(source, editorHash, libraryHash, {keepInitializer = true} = {}) {
    const initializer = 'Sort%% = FN_sortinit(0,0)';
    const call = 'CALL Sort%%, type&(1), name$(1)';
    const records = source.split('\n');
    const position = records.indexOf(call);
    if (editorHash !== 'f9b65fb3e93d5fb468de7a7ac5d872de9a1d39ffbce1dbdfd3fba1f74c065fa3' ||
        libraryHash !== 'e45ca1d66650025559ad24be27d1f4191d4bdaff4bfe51ae4a67a8fccb7bb7e5' ||
        !records.includes(initializer) || records[position - 1] !== 'C% = N%' ||
        (source.match(/Sort%%/gi) ?? []).length !== 2)
        throw new Error('Unrecognized TouchIDE directory sort or sortlib revision');
    if (keepInitializer) records[position] = 'CALL @fn%(14), type&(1), name$(1)';
    else records[records.indexOf(initializer)] = 'Sort%% = @fn%(14)';
    return records.join('\n');
}
