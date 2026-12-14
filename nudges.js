// Påmindelser: skema og tekster. Almindeligt script (ingen import/export), så både service workeren
// (importScripts), appen (import) og GitHub-jobbet (node) kan bruge det. Lægger MMNudges på det globale objekt.
(function (root) {
  const TZ = 'Europe/Copenhagen';
  const GOAL = 3;
  // Lokal tid i Danmark. days: 0 = søndag.
  const SCHEDULE = [
    { kind: 'weigh', hour: 7, days: [2, 5] },
    { kind: 'train', hour: 17, days: [1, 3, 5, 0] },
  ];
  const DAY_NAMES = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];

  /** Ugedag og time i Danmark for et tidspunkt. */
  function localParts(date) {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, weekday: 'short', hour: 'numeric', hourCycle: 'h23' });
    const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), hour: Number(p.hour) };
  }

  /** Hvad skal sendes, når jobbet planlagt til utcHour kører på dagen for date? '' hvis intet. */
  function kindFor(date, utcHour) {
    const at = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), utcHour, 10));
    const { day, hour } = localParts(at);
    return SCHEDULE.find((s) => s.hour === hour && s.days.includes(day))?.kind ?? '';
  }

  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayNum = (key) => Math.round(Date.parse(`${key}T00:00:00Z`) / 864e5);

  function pickOne(list, r) { return list[Math.min(list.length - 1, Math.floor(r * list.length))]; }
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

  /** Tekst til en påmindelse ud fra status { sessions: [dato], weighs: [dato], next, active }. r er et tal 0 til 1. */
  function pick(kind, st, now, r) {
    const status = st ?? { sessions: [], weighs: [] };
    const today = keyOf(now);
    const t = dayNum(today);
    const wd = (now.getDay() + 6) % 7; // 0 = mandag
    const monday = t - wd;
    const done = (status.sessions ?? []).filter((d) => dayNum(d) >= monday && dayNum(d) <= t);
    const count = new Set(done).size;
    const need = Math.max(0, GOAL - count);
    const daysLeft = 7 - wd;
    const since = (list) => (list?.length ? t - Math.max(...list.map(dayNum)) : null);
    const v = { next: status.next || 'Dit næste pas', need, count, goal: GOAL, day: DAY_NAMES[now.getDay()] };

    if (kind === 'weigh') {
      const n = since(status.weighs);
      const base = { url: './#/vaegt', tag: 'mm-weigh' };
      if (n === 0) return { ...base, title: 'Vægten er logget', body: 'Godt. Husk så at spise nok i dag, ellers står vægten stille.' };
      if (n == null || n >= 7) {
        return { ...base, title: n == null ? 'Vej dig i dag' : `${n} dage uden vejning`, body: 'Uden målinger kan du ikke se, om du tager på. Vej dig nu, før du spiser.' };
      }
      return { ...base, title: 'Tid til at veje dig', body: pickOne([
        'Før morgenmad, efter toilet, samme tøj. Det tager 20 sekunder.',
        'Vej dig nu, så holder ugens snit. Står vægten stille, skal du spise mere.',
        'Ét tal om morgenen er alt, der skal til. Træd op på vægten.',
        'Vægtøgning kræver styr på tallene. Vej dig, før dagen går i gang.',
      ], r) };
    }

    const base = { url: './#/', tag: 'mm-train' };
    if (status.active) return { ...base, title: 'Du har et pas i gang', body: 'Gør det færdigt, eller gem det, du nåede.' };
    if (done.includes(today)) return { ...base, title: 'Godt gået i dag', body: `${count} af ${GOAL} pas denne uge. Spis godt og sov godt, så vokser du.` };
    if (need === 0) return { ...base, title: 'Ugens mål er nået', body: pickOne([
      `${count} pas i hus. Et ekstra pas giver ekstra vækst, hvis kroppen er frisk.`,
      'Målet er nået. Hvile er også træning, men spis nok.',
    ], r) };
    if (need > daysLeft) return { ...base, title: 'Ugens mål ryger', body: 'Tag det pas, du kan nå i dag. Hvert eneste pas tæller.' };
    if (need === daysLeft) return { ...base, title: daysLeft === 1 ? 'Sidste chance i denne uge' : 'Ingen flere fridage', body: fill('Du skal træne i dag for at nå {goal} pas. {next} venter.', v) };
    const gap = since(status.sessions);
    if (gap != null && gap >= 4) return { ...base, title: `${gap} dage siden sidst`, body: fill('Musklerne begynder at kede sig. {next} tager under en time. Kom i gang.', v) };
    return { ...base, title: pickOne(['Tid til at træne', 'Kom så', 'Stangen venter', 'Ingen undskyldninger'], r), body: fill(pickOne([
      'Musklerne vokser ikke af at blive tænkt på. {next} venter.',
      'Du mangler {need} pas denne uge. Tag ét i dag, så er presset væk.',
      'Vægten på stangen går kun op, hvis du møder op. {next} er klar.',
      'Skoene på og afsted. Dit fremtidige jeg takker dig.',
      'Sofaen bygger ingen muskler. {next} er klar i appen.',
    ], (r * 7.31) % 1), v) };
  }

  root.MMNudges = { SCHEDULE, GOAL, kindFor, pick, localParts, keyOf };
})(typeof self !== 'undefined' ? self : globalThis);
