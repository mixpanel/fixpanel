import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
	extends: [cloudflare],
	env: cloudflare.env,
	plugins: [...(cloudflare.plugins ?? []), 'nextjs'],
	ignorePatterns: [
		...cloudflare.ignorePatterns,
		// Standalone static microsites and vendored/generated assets. `next lint` never covered them.
		'oneoffs/**',
		'deliverables/**',
		'public/**',
		'out/**',
		'.next/**',
		'tmp/**',
		// Vendored unchanged from AK's ship CLI; the /deploy skill runs it.
		'scripts/ship.mjs',
		'plans/**',
		'tests/test-results/**',
		'tests/playwright-report/**',
		'next-env.d.ts',
	],
	options: {
		typeAware: true,
		typeCheck: true,
	},
	rules: {
		// Ported from next/core-web-vitals (eslint-config-next 14 + @next/eslint-plugin-next).
		'nextjs/google-font-display': 'warn',
		'nextjs/google-font-preconnect': 'warn',
		'nextjs/next-script-for-ga': 'warn',
		'nextjs/no-async-client-component': 'warn',
		'nextjs/no-before-interactive-script-outside-document': 'warn',
		'nextjs/no-css-tags': 'warn',
		'nextjs/no-head-element': 'warn',
		'nextjs/no-html-link-for-pages': 'error',
		'nextjs/no-page-custom-font': 'warn',
		'nextjs/no-styled-jsx-in-document': 'warn',
		'nextjs/no-sync-scripts': 'error',
		'nextjs/no-title-in-document-head': 'warn',
		'nextjs/no-typos': 'warn',
		'nextjs/no-unwanted-polyfillio': 'warn',
		'nextjs/inline-script-id': 'error',
		'nextjs/no-assign-module-variable': 'error',
		'nextjs/no-document-import-in-page': 'error',
		'nextjs/no-duplicate-head': 'error',
		'nextjs/no-head-import-in-document': 'error',
		'nextjs/no-script-component-in-head': 'error',
		'jsx-a11y/aria-props': 'error',
		'jsx-a11y/aria-proptypes': 'error',
		'jsx-a11y/aria-unsupported-elements': 'error',
		'jsx-a11y/role-has-required-aria-props': 'error',
		'jsx-a11y/role-supports-aria-props': 'error',
		// eslint-config-next turns this off.
		'react/jsx-no-target-blank': 'off',

		// Project choices carried over from .eslintrc.json.
		'nextjs/no-img-element': 'off',
		'react/no-unescaped-entities': 'off',

		// Preset rules kept off for this codebase.
		// Style only. The codebase uses brace-less guard clauses (70 sites in 23 files), Prettier
		// is not installed to reformat the autofix output, and the rule finds no bugs here.
		curly: 'off',
		// `import * as React` and `import * as XPrimitive` is the shadcn/ui and Radix convention
		// (25 imports). Rewriting them gains nothing and diverges from generated components.
		'import/no-namespace': 'off',
		// Style only: the preset wants Array<T>; the codebase uses T[] throughout (32 sites).
		'typescript/array-type': 'off',
		// Console output is a product feature: the demos log Mixpanel calls and print guided
		// prompts in the browser console (280 calls).
		'no-console': 'off',
		// Moves component-local helpers (one returns JSX) to module scope. A refactor with no
		// correctness gain; helpers next to their only caller is the codebase pattern (6 sites).
		'unicorn/consistent-function-scoping': 'off',
		// Math.random() during render is intentional demo randomness (fake vote %, like counts,
		// wobble); removing it changes what users see. The two Date.now/Math.random reports in
		// ChatbotWidget are inside an event handler, not render (7 reports).
		'react/purity': 'off',
		// Static export: pages restore cart/form/step state from sessionStorage after mount,
		// because storage does not exist at prerender. setState in that effect is the intended
		// pattern (10 sites).
		'react/set-state-in-effect': 'off',
		// These Record<string, T> maps are indexed by runtime strings (flag variants, URL params).
		// With 'satisfies' every lookup would need a cast, which is weaker than the current type (6 sites).
		'quality/no-known-value-widening': 'off',
		// Micro-optimization. filter().map() over small static demo arrays reads more clearly
		// than flatMap or iterator helpers (2 sites).
		'quality/no-array-filter-map': 'off',

		// The any-safety group. window.mixpanel is now typed (globals.d.ts), which removed about
		// 300 of the original 650 reports. The remaining ~350 come from: the untyped Proxy and
		// waiter promises in lib/analytics.ts (the exported `mixpanel` is still any), JSON.parse
		// of sessionStorage in about 8 pages with no parsers, mock AI results in useState<any>,
		// and the test helpers. Each needs its own typed parser or redesign: follow-up work.
		'quality/no-unsafe-dictionary-type': 'off',
		'typescript/no-explicit-any': 'off',
		'typescript/no-unsafe-argument': 'off',
		'typescript/no-unsafe-assignment': 'off',
		'typescript/no-unsafe-call': 'off',
		'typescript/no-unsafe-member-access': 'off',
		'typescript/no-unsafe-return': 'off',
		'typescript/no-unsafe-type-assertion': 'off',
	},
	overrides: [
		{
			// Build scripts are CommonJS (package.json has no "type": "module"), so require() is
			// the only import form and top-level await is not available there.
			files: ['scripts/**/*.js'],
			rules: {
				'typescript/no-require-imports': 'off',
				'unicorn/prefer-top-level-await': 'off',
			},
		},
	],
});
