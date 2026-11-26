import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { evidenceReport, reviewCase } from '../src/review.mjs';

try {
  const { values } = parseArgs({
    options: {
      case: { type: 'string' },
      receipt: { type: 'boolean' },
      confirmation: { type: 'boolean' },
      format: { type: 'string', default: 'markdown' },
      help: { type: 'boolean', short: 'h' }
    }
  });
  if (values.help) {
    console.log('node scripts/review.mjs [--case file.json] [--receipt] [--confirmation] [--format markdown|json]');
  } else {
    if (!['markdown', 'json'].includes(values.format)) throw new Error('Use --format markdown or json.');
    const source = values.case ?? new URL('../samples/invoice-case.json', import.meta.url);
    const data = JSON.parse(await readFile(source, 'utf8'));
    const review = reviewCase(data, values);
    process.stdout.write(values.format === 'json'
      ? JSON.stringify(review, null, 2) + '\n'
      : evidenceReport(data, review));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
