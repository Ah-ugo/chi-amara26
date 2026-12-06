const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD;
export const photo = (n, w = 1400) => { const id = 'p' + String(n).padStart(2, '0'); return CLOUD ? `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_auto,w_${w}/chiamara26/${id}` : `/photos/${id}.jpg`; };
export const ALL = Array.from({ length: 15 }, (_, i) => i + 1);
export const WEDDING = new Date('2026-12-26T10:00:00+01:00');
export const TAGLINE = 'Two hearts. One journey. One beautiful forever.';
// ▼ Replace the TBA values with the real venue details; the site updates everywhere.
export const EVENTS = [
  { id: 'ceremony', name: 'Wedding Ceremony', date: '2026-12-26', start: '10:00', end: '12:30', venue: 'Ceremony venue (TBA)', address: 'Lagos, Nigeria', desc: 'The exchange of vows. Please be seated by 09:30.' },
  { id: 'reception', name: 'Wedding Reception', date: '2026-12-26', start: '14:00', end: '20:00', venue: 'Reception venue (TBA)', address: 'Lagos, Nigeria', desc: 'Food, music, dancing, and the live photo wall.' },
];
export const PALETTE = [['Charcoal', '#3b3e44'], ['Studio peach', '#e8b992'], ['Ivory', '#f6efe6'], ['Brass', '#b8895a']];
export const ATTIRE = { women: 'Floor-length or midi dresses and gele or aso-oke in the palette. Your choice of heels; the venue has a lawn.', men: 'Suits, kaftans or agbada in charcoal, black or ivory. A touch of peach in a tie or pocket square is welcome.' };
export const NOTES = {
  bride: 'Amarachi’s note will appear here. (Replace this text in client/src/data.js.)',
  groom: 'Chinedu’s note will appear here. (Replace this text in client/src/data.js.)',
};
const fmt = (d, t) => new Date(`${d}T${t}:00+01:00`).toISOString().replace(/[-:]|\.\d{3}/g, '');
export const gcal = (e) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('CHI-AMARA26: ' + e.name)}&dates=${fmt(e.date, e.start)}/${fmt(e.date, e.end)}&details=${encodeURIComponent(e.desc)}&location=${encodeURIComponent(e.venue + ', ' + e.address)}`;
export function downloadIcs(e) {
  const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CHI-AMARA26//EN', 'BEGIN:VEVENT', `UID:${e.id}@chi-amara26`, `DTSTAMP:${fmt(e.date, e.start)}`, `DTSTART:${fmt(e.date, e.start)}`, `DTEND:${fmt(e.date, e.end)}`, `SUMMARY:CHI-AMARA26: ${e.name}`, `DESCRIPTION:${e.desc}`, `LOCATION:${e.venue}, ${e.address}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = `chi-amara26-${e.id}.ics`; a.click();
}
