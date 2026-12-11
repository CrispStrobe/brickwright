// SPDX-License-Identifier: BSD-3-Clause
import React from 'react';

// Pair translated sources on one line per distinct route. A single-language
// search still shows its exact edition instead of bypassing the selection.
export default function CodeExampleVariants ({title, variants, describe, load, disabled, locale, unavailable, current, quick}) {
    const rows = new Map();
    for (const variant of variants) {
        const caption = describe(variant);
        const route = JSON.stringify([variant.machine, variant.language, variant.profile, caption]);
        if (!rows.has(route)) rows.set(route, []);
        rows.get(route).push(variant);
    }
    const ordered = [...rows].sort((a, b) => Number(current(b[1][0])) - Number(current(a[1][0])));
    return ordered.map(([route, choices]) => {
        const caption = describe(choices[0]);
        const reason = unavailable(choices[0]);
        return <div key={route} role="group" aria-label={caption}
            style={{display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, minWidth: 0, padding: quick ? '3px 2px' : '4px 6px',
                borderRadius: 5, background: quick ? undefined : '#f5f8fc'}}>
            <span style={{flex: '1 1 108px', minWidth: 0, fontSize: 12, lineHeight: 1.35, overflowWrap: 'anywhere'}}>
                {caption}
            </span>
            <span style={{display: 'inline-flex', gap: 3}}>
                {choices.slice().sort((a, b) => Number(b.sourceLocale === locale) - Number(a.sourceLocale === locale))
                    .map(variant => {
                        const label = variant.sourceLocale.toUpperCase();
                        return <button type="button" key={variant.id} disabled={disabled || Boolean(reason)}
                            data-testid="bw-catalog-variant" data-variant-id={variant.id} data-overflow-action={quick || undefined}
                            title={reason || caption} aria-label={[title, caption, label].join(' · ')}
                            onClick={() => load(variant)}
                            style={{minWidth: 36, minHeight: 32, font: 'inherit', fontWeight: 600,
                                border: '1px solid #b8c8dc', borderRadius: 6, cursor: reason ? 'default' : 'pointer',
                                background: '#f0f7ff', color: reason ? '#64748b' : '#174978'}}>
                            {label}
                        </button>;
                    })}
            </span>
            {reason && <small style={{flexBasis: '100%', color: '#7c3c10'}}>{reason}</small>}
        </div>;
    });
}
