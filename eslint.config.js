import js from '@eslint/js';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import stylistic from '@stylistic/eslint-plugin';

export default [
  {
    ignores: [
      "tools/neutralino/**"
    ]
  },
  js.configs.recommended,
  // Preact / JS rules, based on eslint-config-preact
  {
    files: ["**/*.js", "**/*.jsx", "**/*.mjs", "**/*.cjs"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      },
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },
    plugins: {
      react,
      "react-hooks": reactHooks
    },
    settings: {
      react: {
        // marks h() as used by JSX
        pragma: "h",
        // "react 16.0" avoids pushing to UNSAFE_ methods
        version: "16.0"
      }
    },
    // only rules that differ from js.configs.recommended
    rules: {
      // Preact / JSX
      "react/no-deprecated": "error",
      "react/display-name": "warn",
      "react/jsx-no-bind": ["warn", {
        ignoreRefs: true,
        allowFunctions: true,
        allowArrowFunctions: true
      }],
      "react/jsx-no-comment-textnodes": "error",
      "react/jsx-no-duplicate-props": "error",
      "react/jsx-no-target-blank": "error",
      "react/jsx-no-undef": "error",
      // marks h() as used (ESLint 10 tracks other JSX variables itself)
      "react/jsx-uses-react": "error",
      "react/jsx-key": ["error", { checkFragmentShorthand: true }],
      "react/self-closing-comp": "error",
      "react/prefer-es6-class": "error",
      "react/prefer-stateless-function": "warn",
      "react/require-render-return": "error",
      "react/no-danger": "warn",
      // legacy APIs not supported in Preact
      "react/no-did-mount-set-state": "error",
      "react/no-did-update-set-state": "error",
      "react/no-find-dom-node": "error",
      "react/no-is-mounted": "error",
      "react/no-string-refs": "error",

      // Hooks
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      // General JavaScript error avoidance
      "no-caller": "error",
      "no-duplicate-imports": "error",
      "no-else-return": "warn",
      "no-empty-pattern": "off",
      "no-empty": "off",
      "no-iterator": "error",
      "no-lonely-if": "error",
      "no-multi-str": "warn",
      "no-new-wrappers": "error",
      "no-proto": "error",
      "no-undef-init": "error",
      "no-unneeded-ternary": "error",
      "no-unused-vars": ["error", { ignoreRestSiblings: true }],
      "no-useless-call": "warn",
      "no-useless-computed-key": "warn",
      "no-useless-concat": "warn",
      "no-useless-escape": "warn",
      "no-useless-rename": "warn",
      "no-var": "warn",

      // General JavaScript style
      strict: ["error", "never"],
      "object-shorthand": "warn",
      "prefer-arrow-callback": "warn",
      "prefer-rest-params": "warn",
      "prefer-spread": "warn",
      "prefer-template": "warn",
      radix: "warn",
      "unicode-bom": "error"
    }
  },
  {
    files: ["**/*.js", "**/*.jsx", "**/*.mjs", "**/*.cjs"],
    plugins: {
      "@stylistic": stylistic
    },
    rules: {
      "@stylistic/arrow-spacing": "error",
      "@stylistic/block-spacing": "error",
      "@stylistic/comma-dangle": ["error", "never"],
      "@stylistic/eol-last": ["error", "always"],
      "@stylistic/function-call-spacing": ["error", "never"],
      "@stylistic/indent": ["error", 2],
      "@stylistic/key-spacing": "error",
      "@stylistic/keyword-spacing": "error",
      "@stylistic/linebreak-style": ["error", "unix"],
      "@stylistic/no-confusing-arrow": "error",
      "@stylistic/no-trailing-spaces": "error",
      // spacing inside {} only (replaces deprecated object-curly-spacing)
      "@stylistic/list-style": ["error", {
        overrides: {
          "()": "off",
          "[]": "off",
          "<>": "off",
          "{}": { singleLine: { spacing: "always" } }
        }
      }],
      "@stylistic/space-in-parens": ["error", "never"]
    }
  }
];
