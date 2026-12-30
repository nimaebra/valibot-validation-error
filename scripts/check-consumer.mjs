// Packs the library, installs it into a throwaway project, then typechecks and runs it
// like a real user would. Usage: node scripts/check-consumer.mjs <typescript> <valibot>
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [typescript = 'latest', valibot = 'latest'] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, '..');
const dir = mkdtempSync(path.join(tmpdir(), 'vve-consumer-'));
const run = (cmd, args, cwd = dir) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });

try {
  run('npm', ['pack', '--ignore-scripts', '--silent', '--pack-destination', dir], root);
  const tarball = readdirSync(dir).find((file) => file.endsWith('.tgz'));
  mkdirSync(path.join(dir, 'src'));
  for (const file of ['esm.mts', 'cjs.cts']) {
    cpSync(path.join(root, 'test/consumer', file), path.join(dir, 'src', file));
  }
  writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ private: true }));
  writeFileSync(
    path.join(dir, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: {
        module: 'nodenext',
        target: 'es2022',
        lib: ['es2022', 'dom'],
        types: [],
        strict: true,
        exactOptionalPropertyTypes: true,
        rootDir: 'src',
        outDir: 'out',
      },
      include: ['src'],
    }),
  );
  run('npm', [
    'install',
    '--no-audit',
    '--no-fund',
    '--silent',
    `./${tarball}`,
    `typescript@${typescript}`,
    `valibot@${valibot}`,
  ]);
  run('npx', ['--no-install', 'tsc', '-p', '.']);
  run(process.execPath, ['out/esm.mjs']);
  run(process.execPath, ['out/cjs.cjs']);
  console.log(`Consumer OK: typescript@${typescript}, valibot@${valibot}, Node ${process.version}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
