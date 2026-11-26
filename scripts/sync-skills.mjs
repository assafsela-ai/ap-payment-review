import { copyFile, mkdir, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const entries = await readdir(new URL('skills/', root), { withFileTypes: true });
for (const entry of entries.filter(entry => entry.isDirectory())) {
  const path = `skills/${entry.name}/SKILL.md`;
  for (const prefix of ['.agents/', '.claude/']) {
    await mkdir(new URL(`${prefix}skills/${entry.name}/`, root), { recursive: true });
    await copyFile(new URL(path, root), new URL(prefix + path, root));
  }
}
