import { readFile } from 'node:fs/promises';
import { categories } from '../dist/nominees.js';

if (!process.argv[2]) throw new Error('Pass the JSON output file from the D1 query.');
const input = JSON.parse(await readFile(process.argv[2], 'utf8'));
if (input.length !== 1 || !input[0].success || !Array.isArray(input[0].results)) {
  throw new Error('Expected one successful Wrangler D1 query');
}
const totals = new Map();
const csv = fields => fields.map(field => '"' + String(field).replaceAll('"', '""') + '"').join(',');
for (const row of input[0].results) {
  if (!Number.isSafeInteger(row.votes) || row.votes < 0) throw new Error('Invalid vote count');
  totals.set(row.nomination + '/' + row.nominee, row.votes);
}
const lines = [csv(['Номинация', 'Номинант', 'Голоса'])];
for (const round of categories) {
  const ranking = round.candidates.map(candidate => ({
    name: candidate.name,
    votes: totals.get(round.id + '/' + candidate.id) ?? 0,
  })).sort((a, b) => b.votes - a.votes);
  for (const result of ranking) lines.push(csv([round.title, result.name, result.votes]));
}
process.stdout.write('\uFEFF' + lines.join('\r\n') + '\r\n');
