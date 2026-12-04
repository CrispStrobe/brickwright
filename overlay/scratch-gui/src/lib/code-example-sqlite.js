// SPDX-License-Identifier: BSD-3-Clause

const sql = [
    ['expression', 'Calculate in a query', 'In einer Abfrage rechnen', 'SELECT 6 * 7 AS answer;'],
    ['strings', 'Combine text values', 'Texte verbinden', "SELECT 'sensor' || '-' || 'A' AS label;"],
    ['values', 'Make a tiny table', 'Eine kleine Tabelle erstellen', "VALUES ('red', 1), ('green', 2), ('blue', 3);"],
    ['where', 'Filter measurements', 'Messwerte filtern', 'WITH samples(value) AS (VALUES (7), (12), (19))\nSELECT value FROM samples WHERE value >= 10;'],
    ['order', 'Find the two biggest values', 'Die zwei größten Werte finden', 'WITH readings(value) AS (VALUES (21), (3), (16), (7))\nSELECT value FROM readings ORDER BY value DESC LIMIT 2;'],
    ['average', 'Summarize readings', 'Messwerte zusammenfassen', 'WITH sample(value) AS (VALUES (8), (12), (16))\nSELECT count(*) AS readings, avg(value) AS average FROM sample;'],
    ['group', 'Total readings by sensor', 'Messwerte nach Sensor summieren', "WITH readings(sensor,value) AS (VALUES ('A',4), ('B',7), ('A',8))\nSELECT sensor, sum(value) AS total FROM readings GROUP BY sensor ORDER BY sensor;"],
    ['join', 'Join codes to labels', 'Codes und Namen verknüpfen', "WITH labels(id,name) AS (VALUES (1,'light'), (2,'heat')),\n     readings(id,value) AS (VALUES (2,19), (1,24))\nSELECT name, value FROM labels JOIN readings USING (id) ORDER BY name;"],
    ['case', 'Categorize readings', 'Messwerte einordnen', "WITH samples(value) AS (VALUES (4), (11))\nSELECT value, CASE WHEN value >= 10 THEN 'high' ELSE 'low' END AS band\nFROM samples;"],
    ['recursive', 'Generate a number sequence', 'Eine Zahlenfolge erzeugen', 'WITH RECURSIVE count(n) AS (VALUES (1) UNION ALL SELECT n + 1 FROM count WHERE n < 5)\nSELECT n, n * n AS square FROM count ORDER BY n;'],
    ['rank', 'Rank sensor readings with ties', 'Sensorwerte mit Gleichständen einordnen',
        "WITH samples(sensor,value) AS (VALUES ('light',7),('heat',22),('pressure',22))\nSELECT sensor, DENSE_RANK() OVER (ORDER BY value DESC) AS position\nFROM samples ORDER BY position, sensor;"],
    ['missing', 'Label missing sensor readings', 'Fehlende Sensorwerte kennzeichnen',
        "WITH samples(sensor,value) AS (VALUES ('light',NULL),('heat',18),('fan',NULL))\nSELECT sensor, COALESCE(CAST(value AS TEXT), 'missing') AS reading\nFROM samples ORDER BY sensor;"]
];

// Both profiles accept the same portable, self-contained SQLite statements.
export const sqliteExamples = [[null, 'sqlite-in-app'], ['i80386', 'sqlite-dos']].flatMap(([machine, route]) =>
    sql.map(([id, en, de, source]) => ({
        id: `sql-${id}${machine ? '' : '-stage'}`,
        title: {en, de}, language: 'sql', machine, routes: [route],
        kind: machine ? 'simulator' : 'stage', source: source.trim() + '\n'
    })));
