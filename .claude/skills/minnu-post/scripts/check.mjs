// Counts and looks: node check.mjs posts/<file>.md. The form is that of references/example.md: "## Place", "### Part", a ```text block.
import fs from 'fs'; const file = process.argv[2]; if (!file || !fs.existsSync(file)) { console.error('node check.mjs posts/<file>.md'); process.exit(2); }
const text = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n'), got = {}, bad = []; let place = '', part = '';
for (const m of text.matchAll(/^## (.+)$|^### (.+)$|^```\w*\n([\s\S]*?)\n```$/gm)) { if (m[1]) place = m[1].trim(), part = ''; else if (m[2]) part = m[2].trim(); else got[`${place} / ${part}`] = m[3].trim(); }
// [most characters, fewest hashtags, most hashtags]. Instagram takes 5 hashtags at most, YouTube 100 characters in a title and 500 in the tags
const WANT = { 'Instagram / Description': [2200, 3, 5], 'YouTube Shorts / Title': [100, 1, 1], 'YouTube Shorts / Description': [5000, 3, 3], 'YouTube / Title': [100, 0, 0], 'YouTube / Description': [5000, 3, 3], 'YouTube / Tags': [500, 0, 0] };
for (const [k, [most, few, many]] of Object.entries(WANT)) {
  const t = got[k]; if (!t) { bad.push(`${k}: missing`); continue; } const n = [...t].length, size = t.length, tags = t.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? [], first = [...t.split('\n')[0]].length;
  console.log(`${k}: ${n} characters, ${tags.length} hashtags${/Description/.test(k) ? `, first line ${first}` : ''}`);
  if (size > most) bad.push(`${k}: ${size} characters, ${most} are allowed`); if (tags.length < few || tags.length > many) bad.push(`${k}: ${tags.length} hashtags, should be ${few === many ? few : `${few} to ${many}`}`);
  if (/Description/.test(k) && first > 125) bad.push(`${k}: the first line has ${first} characters; only about 125 are seen`); if (/^YouTube/.test(k) && /[<>]/.test(t)) bad.push(`${k}: YouTube does not take < or >`);
  if (!/[\u0D00-\u0D7F]/.test(t)) bad.push(`${k}: no Malayalam`); if (/^YouTube/.test(k) && /\bcomment|കമന്റ്/i.test(t)) bad.push(`${k}: asks for a comment, but videos for children have none on YouTube`);
}
if (/minnu\s*(&|and)\s*friends/i.test(text)) bad.push('the show is called "Minnu & Mittu"'); if (/#(viral|fyp|foryou|explore)/i.test(text)) bad.push('empty hashtags (#viral, #fyp ...)'); if (/<[^>\n]*>/.test(text)) bad.push('something in <...> is not filled in');
for (const b of bad) console.log('MUST CHANGE:', b); if (bad.length) process.exit(1); console.log('OK');
