const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD;
export const photo = (n, w = 1400) => { const id = 'p' + String(n).padStart(2, '0'); return CLOUD ? `https://res.cloudinary.com/${CLOUD}/image/upload/f_auto,q_auto,w_${w}/chiamara26/${id}` : `/photos/${id}.jpg`; };
export const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
export const WEDDING = new Date('2026-12-26T10:00:00+01:00');
export const TAGLINE = 'Two hearts, one journey, forever!';
// ▼ Replace the TBA values with the real venue details; the site updates everywhere.
export const EVENTS = [
  { id: 'ceremony', name: 'Wedding Ceremony', date: '2026-12-26', start: '11:00', end: '13:30', venue: 'Dominion City', address: 'Aba Road, UBA Building, Upstairs, Umuahia, Abia State', desc: 'The exchange of vows. Please be seated by 10:30.' },
  { id: 'reception', name: 'Wedding Reception', date: '2026-12-26', start: '14:00', end: '20:00', venue: 'Dominion City', address: 'Aba Road, UBA Building, Upstairs, Umuahia, Abia State', desc: 'Food, music, dancing, and the live photo wall.' },
];
export const PALETTE = [['Charcoal', '#3b3e44'], ['Studio peach', '#e8b992'], ['Ivory', '#f6efe6'], ['Brass', '#b8895a']];
export const ATTIRE = { women: 'Floor-length or midi dresses and gele or aso-oke in the palette. Your choice of heels; the venue has a lawn.', men: 'Suits, kaftans or agbada in charcoal, black or ivory. A touch of peach in a tie or pocket square is welcome.' };
export const NOTES = {
  bride: `My love, from that "Happy Birthday, Sir" message on 25th October 2025 to this day, every conversation with you has been a gift. You saw me when I was just a quiet presence in church, and you chose to reach out. Your kindness, your catering, your peanuts and chin-chin, your vintage outfits — but most of all, your heart — won me over completely. Saying "yes" to you on 25th October 2026 was the easiest decision I've ever made. I can't wait to spend forever with you in Umuahia and beyond. I love you, Chinedu. — Amarachi ❤️`,
  groom: `Amarachi, you sent that birthday message not knowing it would change my life forever. I admired you from afar in church, too careful to speak, but you broke the silence with three simple words: "Happy Birthday, Sir." What began as business talk about your catering and vintage outfits became the conversations of my life. You are patient, kind, brilliant, and God-fearing. Proposing to you on 25th October 2026 was the best decision I've ever made. I can't wait to call you my wife on 26th December 2026 in Umuahia. I love you, always. — Chinedu 💍`,
};
const fmt = (d, t) => new Date(`${d}T${t}:00+01:00`).toISOString().replace(/[-:]|\.\d{3}/g, '');
export const gcal = (e) => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent('CHI-AMARA26: ' + e.name)}&dates=${fmt(e.date, e.start)}/${fmt(e.date, e.end)}&details=${encodeURIComponent(e.desc)}&location=${encodeURIComponent(e.venue + ', ' + e.address)}`;
export function downloadIcs(e) {
  const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CHI-AMARA26//EN', 'BEGIN:VEVENT', `UID:${e.id}@chi-amara26`, `DTSTAMP:${fmt(e.date, e.start)}`, `DTSTART:${fmt(e.date, e.start)}`, `DTEND:${fmt(e.date, e.end)}`, `SUMMARY:CHI-AMARA26: ${e.name}`, `DESCRIPTION:${e.desc}`, `LOCATION:${e.venue}, ${e.address}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); a.download = `chi-amara26-${e.id}.ics`; a.click();
}
