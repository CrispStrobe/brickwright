// SPDX-License-Identifier: BSD-3-Clause
// Dates are local calendar day numbers from the running BASIC lesson.
// Pool the raw counts. A one-key day must not outweigh a whole lesson.
export function period(days, end, span) {
    const start = end-span+1;
    let active=0, hits=0, misses=0, ticks=0, lessons=0;
    for (const [date,good,bad,time,finished] of days) {
        if (date < start || date > end) continue;
        active++;
        hits+=good;
        misses+=bad;
        ticks+=time;
        lessons+=finished;
    }
    return {start,end,active,hits,misses,lessons,
        accuracy:hits+misses ? Math.round(1000*hits/(hits+misses))/10 : null,
        rate:ticks && hits ? Math.round(6000*hits/ticks) : null};
}

export function showReport(slot, book, tr, close) {
    const $ = name => document.querySelector('#'+name);
    const report = $('report');
    const en = tr(true,false);
    const count = new Intl.NumberFormat(en ? 'en-GB' : 'de-DE',{maximumFractionDigits:1});
    const date = new Intl.DateTimeFormat(en ? 'en-GB' : 'de-DE',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
    const stamp = day => date.format(day*86400000);
    const scores = book.read('keyboard',slot) || [];
    const days = book.days(slot);
    const now = new Date();
    const end = Math.max(days[0]?.[0] || 0,Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
    const goal = scores[581] || 2;
    const gaps = scores.length===582 ? scores.slice(575,581) : [1,3,7,14,30,60];
    const due = scores.slice(328,408).filter(n => n && Math.floor(n/10) <= end).length;
    const title = tr('Learner ','Person ')+slot+'   /   KEYBOARD';
    $('reportTitle').textContent = title;
    $('closeReport').textContent = tr('← Back to practice','← Zurück zum Üben');
    $('printReport').textContent = tr('Print / Save PDF','Drucken / Als PDF sichern');
    $('compare').textContent = tr('Compare periods','Zeiträume vergleichen');
    $('date').textContent = stamp(end);
    const span = $('window');
    span.replaceChildren(...[7,28,90,365].map(n => new Option(n+tr(' days',' Tage'),n)));
    span.value = '28';
    $('practicePlan').textContent = tr('My practice plan','Mein Übungsplan');
    $('today').textContent = tr('Lessons today','Übungen heute')+'  '+period(days,end,1).lessons+' / '+goal+
        tr('   ·   Keys due today or earlier   ','   ·   Fällige Tasten   ')+due;
    $('intervals').textContent = tr('Review gaps in days','Abstände in Tagen')+'   '+gaps.join(' → ');
    $('advice').textContent = tr('Use 9 then S to adjust your plan. ','Mit 9 und S änderst du deinen Plan. ')+
        (due ? tr('Try 7 to practise the due keys.','Übe die fälligen Tasten mit 7.') :
            tr('Try 9 then F for a finger drill.','Probiere mit 9 und F eine Fingerübung.'));
    $('sourceNote').textContent = (days.length ?
        tr('Oldest available practice day is ','Ältester verfügbarer Übungstag ist der ')+stamp(days.at(-1)[0])+'. ' :
        tr('Complete a practice attempt and press Tab to see your results. ','Übe eine Taste und drücke Tab für dein Ergebnis. '))+
        tr('Only recorded days count. Speed uses the elapsed time for correct keys. A dash marks missing data.',
           'Nur aufgezeichnete Tage zählen. Das Tempo beruht auf der Zeit für korrekte Eingaben. Ein Strich steht für fehlende Daten.');
    const row = (parent, ...cells) => {
        const line = document.createElement('tr');
        cells.forEach((value,i) => {
            const header = parent.tagName==='THEAD';
            const cell = document.createElement(header || !i ? 'th' : 'td');
            if (header || !i) cell.scope = header ? 'col' : 'row';
            cell.textContent = value;
            line.append(cell);
        });
        parent.append(line);
    };
    function draw() {
        const n=Number(span.value);
        const latest=period(days,end,n), previous=period(days,end-n,n);
        const dates = p => stamp(p.start)+' – '+stamp(p.end);
        $('rangeNow').textContent = tr('Recent','Aktuell')+'   '+dates(latest);
        $('rangeThen').textContent = tr('Previous','Zuvor')+'   '+dates(previous);
        const heading=$('columns'), body=$('metrics');
        heading.replaceChildren();
        body.replaceChildren();
        row(heading,tr('Measure','Messwert'),tr('Recent','Aktuell'),tr('Previous','Zuvor'),tr('Change','Änderung'));
        for (const [key,label] of [
            ['active',tr('Practice days','Übungstage')],['lessons',tr('Lessons','Übungen')],
            ['hits',tr('Hits','Treffer')],['misses',tr('Misses','Fehler')],
            ['accuracy',tr('Accuracy','Genauigkeit')],['rate',tr('Characters/min','Zeichen/min')]
        ]) {
            const a=latest.active ? latest[key] : null, b=previous.active ? previous[key] : null;
            const percent=key==='accuracy';
            const show = v => v===null ? '—' : count.format(v)+(percent ? '%' : '');
            const diff = Math.round((a-b)*10)/10;
            row(body,label,show(a),show(b),a===null || b===null ? '—' :
                (diff>0 ? '+' : '')+count.format(diff)+(percent ? tr(' pp',' Pkt.') : ''));
        }
        $('trendTitle').textContent = tr('Hits per week · last 12 weeks','Treffer pro Woche · letzte 12 Wochen');
        const plot = $('weeks');
        plot.replaceChildren();
        const weeks = Array.from({length:12},(_,i)=>period(days,end-(11-i)*7,7));
        const peak = Math.max(1,...weeks.map(w=>w.hits));
        for (const week of weeks) {
            const bar = document.createElement('div'), fill = document.createElement('i');
            const value=week.active ? count.format(week.hits) : '—';
            bar.title=dates(week)+' · '+value;
            bar.setAttribute('aria-label',bar.title);
            bar.setAttribute('role','img');
            bar.textContent=value;
            fill.style.height=90*week.hits/peak+'px';
            bar.append(fill);
            plot.append(bar);
        }
        $('oldWeek').textContent=stamp(weeks[0].start);
        $('newWeek').textContent=stamp(end);
    }
    span.onchange=draw;
    draw();
    const leave = () => {
        document.body.classList.remove('reporting');
        report.hidden=true;
        close();
    };
    report.onkeydown = event => { if (event.key==='Escape') leave(); };
    $('closeReport').onclick = leave;
    $('printReport').onclick = () => window.print();
    document.body.classList.add('reporting');
    report.hidden=false;
    $('closeReport').focus();
    window.scrollTo(0,0);
}
