import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const asset = process.argv[2];
if (asset !== 'icons' && asset !== 'fonts') {
  throw new Error('Expected icons or fonts');
}

const source = join('node_modules', '@gov-design-system-ce', asset, 'lib');
const target = asset === 'icons' ? 'public/assets/icons' : 'src/fonts';

for (const file of globSync('**/*', { cwd: source, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const path = join(file.parentPath, file.name);
  const output = join(target, relative(source, path));
  mkdirSync(dirname(output), { recursive: true });
  // The packages mark assets as executable. Keep normal file modes in Git.
  writeFileSync(output, readFileSync(path));
}
