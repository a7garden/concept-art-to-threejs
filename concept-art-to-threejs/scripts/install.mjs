#!/usr/bin/env node
// Copy one skill into an explicit agent scope. Never delete or overwrite a skill.
import { cp, mkdir, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const source = fileURLToPath(new URL('..', import.meta.url));
const name = 'concept-art-to-threejs';
const usage = 'node scripts/install.mjs --target codex|claude [--project <dir> | --home <dir>]';

try {
  const { values: options } = parseArgs({
    options: {
      target: { type: 'string' }, project: { type: 'string' },
      home: { type: 'string' }, help: { type: 'boolean', short: 'h' },
    },
    strict: true,
  });
  if (options.help) console.log(usage);
  else {
    if (!['codex', 'claude'].includes(options.target) || (options.project !== undefined && options.home !== undefined)) {
      throw new Error('Choose one target; --project and --home cannot be combined.');
    }
    if (options.project === '' || options.home === '') throw new Error('An empty path is not allowed.');
    const root = options.project !== undefined ? resolve(options.project) : resolve(options.home ?? homedir());
    const scope = join(root, options.target === 'codex' ? '.agents' : '.claude', 'skills');
    const dest = join(scope, name);
    await mkdir(scope, { recursive: true });
    try {
      await mkdir(dest);
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error('Install refused: destination already exists; nothing was overwritten: ' + dest);
      throw error;
    }
    try {
      // Copy SKILL.md last so a stopped copy is not normally discovered as a skill.
      const entries = (await readdir(source)).filter((entry) => entry !== 'SKILL.md');
      for (const entry of [...entries, 'SKILL.md']) {
        await cp(join(source, entry), join(dest, entry), {
          recursive: true, force: false, errorOnExist: true,
          filter: (path) => !/[\\/](node_modules|\.git|\.DS_Store|__MACOSX)([\\/]|$)/.test(path.slice(source.length - 1)),
        });
      }
    } catch (error) {
      throw new Error('Copy stopped; an incomplete new directory may remain. Inspect it before removing it: ' + dest, { cause: error });
    }
    console.log('Installed ' + name + ': ' + dest);
  }
} catch (error) {
  console.error(error.message + '\nUsage: ' + usage);
  if (error.cause) console.error(error.cause.message);
  process.exitCode = 1;
}
