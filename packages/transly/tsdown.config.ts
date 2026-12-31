import fs from 'fs';
import path from 'path';
import { defineConfig } from 'tsdown';

const root = process.cwd();

const publishDir = path.join(root, '.publish');
const distDir = path.join(root, 'dist');

function copyRecursive(src: string, dest: string) {
	fs.cpSync(src, dest, { recursive: true });
}

export default defineConfig({
	entry: {
		index: 'src/index.ts',
		runner: 'src/runner.ts',
		cli: 'src/cli/index.ts',
	},
	format: ['esm', 'cjs'],
	dts: true,
	// `exports`/`types` in package.json are maintained by hand: the generated
	// form has no per-format `types` conditions, which dual builds require.
	exports: false,
	hash: false,
	// Keep `.js`/`.cjs` output names, which package.json `exports` points at
	fixedExtension: false,
	// Dependencies without an `exports` map (e.g. anylang) are resolvable in
	// plain Node ESM only by their full file path, so rewrite their subpath
	// imports at emit time instead of in source
	deps: {
		resolveDepSubpath: true,
		// Nothing from node_modules may be bundled: a runtime dependency placed
		// in devDependencies would otherwise be inlined and break at install time
		onlyBundle: [],
	},

	plugins: [
		{
			name: 'prepare-publish',
			closeBundle() {
				fs.rmSync(publishDir, { recursive: true, force: true });
				fs.mkdirSync(publishDir, { recursive: true });

				// move dist → publish
				copyRecursive(distDir, path.join(publishDir, 'dist'));

				// copy metadata
				for (const file of [
					'package.json',
					{ from: '../../assets', to: 'assets' },
					{ from: '../../README.md', to: 'README.md' },
					{ from: '../../LICENSE', to: 'LICENSE' },
				]) {
					const { from, to } =
						typeof file === 'string' ? { from: file, to: file } : file;

					const src = path.resolve(path.join(root, from));
					if (!fs.existsSync(src))
						throw new Error(`File "${src}" is not found`);

					const writePath = path.join(publishDir, to);
					if (fs.statSync(src).isDirectory()) {
						copyRecursive(src, writePath);
						continue;
					}

					fs.mkdirSync(path.dirname(path.resolve(writePath)), {
						recursive: true,
					});
					fs.copyFileSync(src, writePath);
				}
			},
		},
	],
});
