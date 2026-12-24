/**
 * @import {
 *   Config as PrettierConfig,
 *   Options as PrettierOptions
 * } from 'prettier'
 */

// @ts-expect-error The plugin ships no types
import markdownCompactTablesPlugin from 'prettier-plugin-markdown-compact-tables';

import { MARKDOWN_FILE_PATTERN } from '../constants.js';

/**
 * Markdown Prettier configuration: compact tables, and the Markdown options for Markdown files only.
 *
 * @returns {PrettierConfig} Markdown Prettier configuration.
 */
export function markdown() {
  /** @type {PrettierOptions} */
  const markdownOptions = {
    printWidth: Infinity,
    proseWrap: 'never',
  };

  return {
    plugins: [markdownCompactTablesPlugin],

    overrides: [
      {
        files: [MARKDOWN_FILE_PATTERN],
        options: markdownOptions,
      },
    ],
  };
}
