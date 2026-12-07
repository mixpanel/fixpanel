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

		// Migration baseline: preset rules that fail today. Each is re-evaluated in its own commit.
		'curly': 'off',
		'no-console': 'off',
		'no-unused-vars': 'off',
		'object-shorthand': 'off',
		'import/consistent-type-specifier-style': 'off',
		'import/no-namespace': 'off',
		'quality/no-array-filter-map': 'off',
		'quality/no-known-value-widening': 'off',
		'quality/no-unsafe-dictionary-type': 'off',
		'react/button-has-type': 'off',
		'react/purity': 'off',
		'react/set-state-in-effect': 'off',
		'typescript/array-type': 'off',
		'typescript/consistent-type-imports': 'off',
		'typescript/no-explicit-any': 'off',
		'typescript/no-floating-promises': 'off',
		'typescript/no-unnecessary-type-assertion': 'off',
		'typescript/no-unsafe-argument': 'off',
		'typescript/no-unsafe-assignment': 'off',
		'typescript/no-unsafe-call': 'off',
		'typescript/no-unsafe-member-access': 'off',
		'typescript/no-unsafe-return': 'off',
		'typescript/no-unsafe-type-assertion': 'off',
		'unicorn/catch-error-name': 'off',
		'unicorn/consistent-function-scoping': 'off',
		'unicorn/no-typeof-undefined': 'off',
		'unicorn/numeric-separators-style': 'off',
		'unicorn/prefer-dom-node-append': 'off',
		'unicorn/prefer-node-protocol': 'off',
		'unicorn/prefer-number-properties': 'off',
		'unicorn/prefer-optional-catch-binding': 'off',
		'unicorn/prefer-set-has': 'off',
		'unicorn/prefer-set-size': 'off',
		'unicorn/prefer-string-replace-all': 'off',
		'unicorn/prefer-string-slice': 'off',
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
		{
			// The preset re-enables this for TS files in an override. Baseline: off.
			files: ['**/*.{ts,tsx,mts,cts}'],
			rules: {
				'typescript/no-floating-promises': 'off',
			},
		},
	],
});
