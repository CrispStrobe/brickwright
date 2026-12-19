/**
 * Update the App Store Connect App Name (`appInfoLocalizations`) and TestFlight
 * App Description (`betaAppLocalizations`) to CrispWright without submitting
 * anything to App Review.
 *
 * Requires APPSTORE_API_KEY_ID, APPSTORE_API_ISSUER_ID, APPSTORE_API_KEY_P8,
 * and APPSTORE_APP_ID.
 */
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

import {client, readEnv} from './lib-appstore.mjs';

const TARGET_NAME = 'CrispWright';
const LOCALES = ['en-US', 'de-DE'];

function extractSection(md, heading) {
    const marker = `\n## ${heading}\n\n`;
    const at = md.indexOf(marker);
    if (at === -1) return null;
    const bodyStart = at + marker.length;
    const next = md.indexOf('\n## ', bodyStart);
    return md.slice(bodyStart, next === -1 ? md.length : next).trim() || null;
}

async function main() {
    const env = readEnv();
    const api = client(env);
    const md = await readFile(new URL('../docs/app-store-metadata.md', import.meta.url), 'utf8');

    // 1. Update App Info Localizations (App Name shown in TestFlight & App Store).
    const appInfos = (await api(`/v1/apps/${env.APPSTORE_APP_ID}/appInfos?fields[appInfos]=appStoreState`)).data || [];
    const editable = appInfos.find(i => i.attributes?.appStoreState === 'PREPARE_FOR_SUBMISSION') || appInfos[0];
    if (!editable) throw new Error(`No appInfos found for app ${env.APPSTORE_APP_ID}`);

    const infoLocs = (await api(
        `/v1/appInfos/${editable.id}/appInfoLocalizations?fields[appInfoLocalizations]=locale,name`
    )).data || [];
    for (const loc of infoLocs) {
        const locale = loc.attributes?.locale;
        const current = loc.attributes?.name;
        if (!LOCALES.includes(locale)) continue;
        if (current === TARGET_NAME) {
            console.log(`appInfoLocalization ${locale}: already "${TARGET_NAME}"`);
            continue;
        }
        await api(`/v1/appInfoLocalizations/${loc.id}`, 'PATCH', {
            data: {type: 'appInfoLocalizations', id: loc.id, attributes: {name: TARGET_NAME}},
        });
        console.log(`appInfoLocalization ${locale}: "${current}" -> "${TARGET_NAME}"`);
    }

    // 2. Update TestFlight Beta App Localizations (description shown in TestFlight).
    const betaLocs = (await api(
        `/v1/apps/${env.APPSTORE_APP_ID}/betaAppLocalizations?fields[betaAppLocalizations]=locale,description`
    )).data || [];
    for (const loc of betaLocs) {
        const locale = loc.attributes?.locale;
        if (!LOCALES.includes(locale)) continue;
        const desc = extractSection(md, `TestFlight app description — ${locale}`);
        if (!desc) continue;
        await api(`/v1/betaAppLocalizations/${loc.id}`, 'PATCH', {
            data: {type: 'betaAppLocalizations', id: loc.id, attributes: {description: desc}},
        });
        console.log(`betaAppLocalization ${locale}: updated description (${desc.length} chars)`);
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await main();
}
