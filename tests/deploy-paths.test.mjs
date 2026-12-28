// A push that changes only docs starts no Pages deploy, and every published file does. This reads the real "paths"
// list in nextjs.yml. Run it with `npm run test:repo` (node --test, not Playwright).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const WORKFLOW = '.github/workflows/nextjs.yml';
const root = new URL('../', import.meta.url);
const workflow = readFileSync(new URL(WORKFLOW, root), 'utf8');

/** The lines of one trigger under "on:". @param {string} name */
function trigger(name) {
	const block = workflow.match(new RegExp(`\\n  ${name}:\\n((?: {4}.*\\n| *(?:#.*)?\\n)*)`));
	if (!block) throw new Error(`no "${name}" trigger in ${WORKFLOW}`);
	return block[1];
}

const paths = trigger('push').match(/ {4}paths:\n((?: {6}.*\n| *(?:#.*)?\n)+)/);
if (!paths) throw new Error(`no "paths" list on the push in ${WORKFLOW}`);
const list = paths[1]
	.split('\n')
	.filter((line) => line.trim() && !line.trim().startsWith('#'))
	.map((line) => {
		const pattern = line.match(/^ {6}- '([^']+)'$/)?.[1];
		// A line this test cannot read is an error, never a pattern left out.
		if (!pattern || /[?+[\]\\]/.test(pattern)) throw new Error(`cannot read the "paths" line: ${line}`);
		return pattern;
	});

/** @param {string} pattern */
function toRegExp(pattern) {
	const source = pattern
		.replaceAll(/[.+^${}()|\\]/g, String.raw`\$&`)
		.replaceAll(/\*\*\/|\*\*|\*/g, (m) => (m === '*' ? '[^/]*' : m === '**' ? '.*' : '(?:.*/)?'));
	return new RegExp(`^${source}$`);
}

/** The last pattern that matches wins, as on GitHub. @param {string} file */
function deploys(file) {
	let on = false;
	for (const pattern of list) {
		if (toRegExp(pattern.replace(/^!/, '')).test(file)) on = !pattern.startsWith('!');
	}
	return on;
}

void test('a docs-only push starts no deploy', () => {
	const docs = [
		'AGENTS.md',
		'CLAUDE.md',
		'MEMORY.md',
		'README.md',
		'TODO.md',
		'docs/a/b.md',
		'plans/active/x.md',
		'memory-archive/2026-12.md',
		'.claude/settings.json',
		'.claude/skills/deploy/SKILL.md',
		'.agents/skills/x/SKILL.md',
		'.ak-repo-setup.json',
	];
	for (const file of docs) assert.equal(deploys(file), false, file);
});

void test('every file the build reads or publishes deploys, Markdown included', () => {
	const folders = ['app', 'components', 'lib', 'public', 'oneoffs', 'deliverables', 'scripts'];
	const tracked = execFileSync('git', ['ls-files', '-z', ...folders], { cwd: root, encoding: 'utf8' });
	const built = tracked.split('\0').filter(Boolean);
	assert.ok(built.includes('oneoffs/mixtape/README.md'), 'the sample of published Markdown is gone: name another');
	// Every root file that is not a doc: configs, .npmrc, type files.
	const atRoot = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
		.split('\0')
		.filter((file) => file && !file.includes('/') && !file.endsWith('.md') && file !== '.ak-repo-setup.json');
	assert.ok(atRoot.includes('postcss.config.mjs'));
	for (const file of [...built, ...atRoot, WORKFLOW, 'oneoffs/new/docs/a.md', 'deliverables/new.md']) {
		assert.equal(deploys(file), true, file);
	}
});

void test('pull requests have no path filter, so the required checks always report', () => {
	assert.doesNotMatch(trigger('pull_request'), /paths/);
});
