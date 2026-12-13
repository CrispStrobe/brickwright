import PropTypes from 'prop-types';
import React from 'react';

import journeys from './starter-journeys.json';
import styles from './starter-journeys.css';

const COPY = {
    en: {
        eyebrow: 'Welcome to Brickwright',
        heading: 'What would you like to make?',
        intro: 'Build circuits. Program machines. See how they work.',
        detail: 'Choose a working starter project. You can change everything and open this screen again from Settings.',
        close: 'Not now',
        closeLabel: 'Close getting started',
        loading: 'Opening starter…',
        cancelled: 'Opening the starter was cancelled.',
        failed: 'The starter project could not be opened.',
        trademarks: 'LEGO®, SPIKE™ and Technic™ are trademarks of the LEGO Group, which does not ' +
            'sponsor, authorize or endorse Brickwright.'
    },
    de: {
        eyebrow: 'Willkommen bei Brickwright',
        heading: 'Was möchtest du machen?',
        intro: 'Baue Schaltungen. Programmiere Maschinen. Verstehe, wie sie funktionieren.',
        detail: 'Wähle ein fertiges Startprojekt. Du kannst alles verändern und diesen Dialog später ' +
            'in den Einstellungen erneut öffnen.',
        close: 'Nicht jetzt',
        closeLabel: 'Erste Schritte schließen',
        loading: 'Startprojekt wird geöffnet…',
        cancelled: 'Das Öffnen des Startprojekts wurde abgebrochen.',
        failed: 'Das Startprojekt konnte nicht geöffnet werden.',
        trademarks: 'LEGO®, SPIKE™ und Technic™ sind Marken der LEGO Gruppe, die Brickwright weder ' +
            'unterstützt noch autorisiert oder empfiehlt.'
    }
};

/** Cards whose surface this build or browser lacks are left out (the CAD card needs a CAD build). */
export const availableJourneys = ({cadAvailable = false} = {}) =>
    journeys.filter(journey => journey.requires !== 'cad' || cadAvailable);

const localeKey = locale => (/^de/i.test(locale || '') ? 'de' : 'en');

const JourneyCard = ({busy, journey, lang, onChoose}) => {
    const card = journey.copy[lang] || journey.copy.en;
    const handleChoose = () => onChoose(journey);
    return (
        <button
            className={styles.card}
            data-starter-id={journey.id}
            disabled={busy}
            type="button"
            onClick={handleChoose}
        >
            <span
                aria-hidden="true"
                className={styles.icon}
            >{journey.icon}</span>
            <span className={styles.cardTitle}>{card.title}</span>
            <span className={styles.cardDescription}>{card.description}</span>
            <span className={styles.meta}>{card.meta}</span>
            <span
                aria-hidden="true"
                className={styles.arrow}
            >{'→'}</span>
        </button>
    );
};

JourneyCard.propTypes = {
    busy: PropTypes.bool,
    journey: PropTypes.shape({
        copy: PropTypes.objectOf(PropTypes.object).isRequired,
        icon: PropTypes.string.isRequired,
        id: PropTypes.string.isRequired
    }).isRequired,
    lang: PropTypes.string.isRequired,
    onChoose: PropTypes.func.isRequired
};

const StarterJourneys = ({busy, cadAvailable, error, locale, onChoose, onClose}) => {
    const dialogRef = React.useRef(null);
    const lang = localeKey(locale);
    const text = COPY[lang];

    const previousControl = React.useRef(null);
    const focusable = () => Array.from(dialogRef.current?.querySelectorAll('button:not([disabled])') || []);
    const focus = node => node?.focus({preventScroll: true});
    React.useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        const document = dialog.ownerDocument;
        const opener = document.activeElement;
        return () => {
            const active = document.activeElement;
            if (opener?.isConnected && !opener.disabled && (active === document.body || dialog.contains(active))) {
                focus(opener);
            }
        };
    }, []);
    React.useLayoutEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const controls = focusable();
        if (controls.includes(dialog.ownerDocument.activeElement)) return;
        const previous = previousControl.current;
        focus(controls.includes(previous) ? previous : controls[0] || dialog);
    }, [busy, cadAvailable]);

    const handleKey = event => {
        if (event.defaultPrevented || event.isComposing || event.nativeEvent?.isComposing ||
            event.keyCode === 229 || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            if (!busy && !event.repeat) onClose();
            return;
        }
        if (event.key !== 'Tab') return;
        const dialog = dialogRef.current;
        const controls = focusable();
        const active = dialog.ownerDocument.activeElement;
        const first = controls[0];
        const last = controls.at(-1);
        if (!controls.length || !controls.includes(active) ||
            (event.shiftKey ? active === first : active === last)) {
            event.preventDefault();
            focus((event.shiftKey ? last : first) || dialog);
        }
    };
    const status = busy ? text.loading : (['cancelled', 'failed'].includes(error) ? text[error] : error);

    return (
        <div
            className={styles.backdrop}
            data-testid="bw-starter-backdrop"
        >
            <section
                aria-describedby="bw-starter-detail"
                aria-labelledby="bw-starter-heading"
                aria-modal="true"
                className={styles.dialog}
                ref={dialogRef}
                role="dialog"
                tabIndex={-1}
                onFocus={event => {
                    if (event.target !== dialogRef.current) previousControl.current = event.target;
                }}
                onKeyDown={handleKey}
                data-testid="bw-starter-dialog"
            >
                <button
                    aria-label={text.closeLabel}
                    className={styles.close}
                    disabled={busy}
                    type="button"
                    onClick={onClose}
                >{'×'}</button>
                <div className={styles.eyebrow}>{text.eyebrow}</div>
                <h1
                    className={styles.heading}
                    id="bw-starter-heading"
                >{text.heading}</h1>
                <p className={styles.promise}>{text.intro}</p>
                <p id="bw-starter-detail" className={styles.detail}>{text.detail}</p>
                <div className={styles.cards} aria-busy={Boolean(busy)}>
                    {availableJourneys({cadAvailable}).map(journey => (
                        <JourneyCard
                            busy={busy}
                            journey={journey}
                            key={journey.id}
                            lang={lang}
                            onChoose={onChoose}
                        />
                    ))}
                </div>
                <div className={styles.footer}>
                    <button
                        className={styles.later}
                        disabled={busy}
                        type="button"
                        onClick={onClose}
                    >
                        {text.close}
                    </button>
                    <span role="status" className={error && error !== 'cancelled' ? styles.error : styles.progress}>
                        {status}
                    </span>
                </div>
                <p className={styles.trademarks}>{text.trademarks}</p>
            </section>
        </div>
    );
};

StarterJourneys.propTypes = {
    busy: PropTypes.bool,
    cadAvailable: PropTypes.bool,
    error: PropTypes.string,
    locale: PropTypes.string,
    onChoose: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired
};

export default StarterJourneys;
