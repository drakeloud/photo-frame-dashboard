// Turns a shared-calendar event title into either a meal or an event for particular people.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole words only, for any alphabet: "Ann" must not match "Annual".
const words = (names) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + names.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'iu');

export function makeSorter(family) {
  const all = family.people.map((p) => p.id);
  const groups = family.groups || [];
  const people = family.people.map((p) => ({ id: p.id, re: words([p.name, ...(p.aliases || [])]) }));
  // For recurring events that never say who they're for, such as "Juggling class".
  const keyed = family.people.filter((p) => (p.keywords || []).length).map((p) => ({ id: p.id, re: words(p.keywords) }));
  const grouped = groups.map((g) => ({ members: g.members, re: words(g.aliases) }));
  const tags = family.mealTags || {};
  const mealRe = new RegExp('^\\s*(' + Object.keys(tags).map(esc).join('|') + ')\\s*:\\s*(\\S.*)$', 'isu');

  const kids = new Set(groups.flatMap((g) => g.members));
  const kidNames = family.people.filter((p) => kids.has(p.id)).flatMap((p) => [p.name, ...(p.aliases || [])]);
  const lunchRe = kidNames.length ? new RegExp('^\\s*(?:' + kidNames.map(esc).join('|') + ")(?:['’]s)?\\s+(?:school\\s+)?lunch\\s*(?::\\s*(\\S.*))?$", 'isu') : null;

  return function sort({ title, allDay }) {
    const text = String(title || '').trim();
    const meal = Object.keys(tags).length && text.match(mealRe);
    if (meal) return { kind: 'meal', meal: tags[meal[1].toLowerCase()], title: meal[2].trim() };

    const found = new Set(people.filter((p) => p.re.test(text)).map((p) => p.id));
    grouped.forEach((g) => { if (g.re.test(text)) g.members.forEach((id) => found.add(id)); });
    if (!found.size) keyed.forEach((p) => { if (p.re.test(text)) found.add(p.id); });
    const everyone = found.size === 0 || found.size === all.length;
    const lunch = allDay && lunchRe && text.match(lunchRe);
    return {
      kind: 'event',
      people: everyone ? all.slice() : all.filter((id) => found.has(id)),
      everyone,
      title: lunch ? 'School lunch' + (lunch[1] ? ': ' + lunch[1].trim() : '') : text || 'Untitled',
    };
  };
}
