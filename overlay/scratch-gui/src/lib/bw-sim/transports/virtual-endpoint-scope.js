// SPDX-License-Identifier: BSD-3-Clause

// A Lab host's most recently bound route takes priority over standalone
// endpoints. Existing requests and sockets keep the entry they already hold.
export const findVirtualEndpoint = (endpoints, scopeHost, matches) => {
    const snapshot = endpoints.slice();
    const available = entry => entry.active && matches(entry.endpoint) && entry.active;
    if (scopeHost !== undefined) {
        for (let i = snapshot.length - 1; i >= 0; i--) {
            const entry = snapshot[i];
            if (entry.scopeHost === scopeHost && available(entry)) return entry;
        }
    }
    return snapshot.find(entry => entry.scopeHost === undefined && available(entry)) || null;
};
