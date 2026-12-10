// Fails when a file reaches into another entry point with a relative path
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

const root = resolve('projects/l8c-ui');
const sharedFolders = { '.ts': join(root, 'testing'), '.scss': join(root, 'styles') };
const patterns = {
  '.ts': /(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g,
  '.scss': /@(?:use|forward|import)\s+['"](\.{1,2}\/[^'"]+)['"]/g,
};

function files(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? files(path) : extname(path) in patterns ? [path] : [];
  });
}

function entryPoint(path) {
  let folder = path;
  while (folder !== root && !existsSync(join(folder, 'ng-package.json'))) {
    folder = dirname(folder);
  }
  return folder;
}

const violations = [];
for (const file of files(root)) {
  const type = extname(file);
  const source = readFileSync(file, 'utf8');
  for (const [, specifier] of source.matchAll(patterns[type])) {
    const target = resolve(dirname(file), specifier);
    const shared = (target + sep).startsWith(sharedFolders[type] + sep);
    if (!shared && entryPoint(dirname(target)) !== entryPoint(dirname(file))) {
      violations.push(`${relative(root, file)}: ${specifier}`);
    }
  }
}

if (violations.length > 0) {
  console.error('Relative paths into another entry point:\n' + violations.join('\n'));
  console.error('Import from @l8c/ui/<entry point>; shared styles belong in styles/.');
  process.exit(1);
}
console.log('No relative path leaves its entry point.');
