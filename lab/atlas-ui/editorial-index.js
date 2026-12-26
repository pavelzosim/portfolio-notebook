export const isPublished = record => record.state === 'published' && record.indexable !== false;
export const disciplineTitles = {
 'technical-art': 'Technical Art',
 'procedural-environments': 'Procedural Environments',
 'realtime-vfx': 'Realtime VFX',
};
const date = record => record.siteDate || record.datePublished;

export function publishedSeriesParts(record, records) {
 if (!record.series) return [];
 return records.filter(part => part.series?.slug === record.series.slug && isPublished(part))
  .sort((a, b) => a.series.order - b.series.order);
}

function partRanges(parts) {
 const ranges = [];
 const number = value => String(value).padStart(2, '0');
 for (const order of [...new Set(parts.map(part => part.series.order))]) {
  const last = ranges.at(-1);
  if (last && order === last[1] + 1) last[1] = order;
  else ranges.push([order, order]);
 }
 return ranges.map(([start, end]) => start === end ? number(start) : number(start) + '–' + number(end)).join(', ');
}

export function editorialIndex(records, section, {discipline, sort = 'date'} = {}) {
 const eligible = records.filter(record => isPublished(record)
  && (!section || record.section === section)
  && (!discipline || record.disciplines?.includes(discipline)));
 const seen = new Set();
 const rows = eligible
  .sort((a, b) => (Date.parse(date(b)) || 0) - (Date.parse(date(a)) || 0) || a.id.localeCompare(b.id))
  .flatMap(record => {
   if (!record.series) return [record];
   if (seen.has(record.series.slug)) return [];
   seen.add(record.series.slug);
   const parts = publishedSeriesParts(record, eligible);
   return [{...parts[0], title: record.series.title, kind: 'series', siteDate: date(record),
    tags: ['Parts ' + partRanges(parts)]}];
  });
 if(sort === 'title'){
  const collator = new Intl.Collator('en');
  rows.sort((a, b) => collator.compare(a.title, b.title) || collator.compare(a.id, b.id));
 }
 return rows.slice(0, 5);
}
