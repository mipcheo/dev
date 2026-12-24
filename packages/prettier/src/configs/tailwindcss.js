/**
 * @import {
 *   Parser,
 *   Plugin,
 *   Config as PrettierConfig,
 *   Options as PrettierOptions
 * } from 'prettier'
 * @import {PluginOptions as TailwindcssOptions} from 'prettier-plugin-tailwindcss'
 */

import * as multilineArrayPlugin from 'prettier-plugin-multiline-arrays';
import * as tailwindcssPlugin from 'prettier-plugin-tailwindcss';

/**
 * @typedef {{
 *   stylesheetPath: string;
 * }} Options
 */

/**
 * Tells whether the configuration also wraps long arrays, which `jsdoc()` adds.
 *
 * @param {PrettierOptions} options The options Prettier formats the file with.
 *
 * @returns {boolean} Wraps long arrays.
 */
function hasMultilineArrays({ plugins = [] }) {
  return plugins.some((plugin) => typeof plugin === 'object' && 'pluginMarker' in plugin && plugin.pluginMarker === multilineArrayPlugin.pluginMarker);
}

/**
 * The Tailwind CSS plugin, with the wrapping of long arrays put back. Prettier runs one parser per file, the last plugin's, and the Tailwind CSS parser only
 * calls the JSDoc one, so the arrays would stay as written.
 */
const tailwindcssWithMultilineArrayPlugin = /** @type {Plugin} */ ({
  ...tailwindcssPlugin,
  parsers: Object.fromEntries(
    Object.entries(tailwindcssPlugin.parsers).map(([name, parser]) => {
      const arraysParser = multilineArrayPlugin.parsers[name];
      if (!arraysParser) {
        return [name, parser];
      }

      /** @returns {Promise<Parser | undefined>} The Tailwind CSS parser, loaded when a file needs it. */
      const loadMerged = async () => {
        const loaded = typeof parser === 'function' ? await parser() : parser;

        return (
          loaded && {
            ...loaded,
            async preprocess(text, options) {
              const preprocessText = (await loaded.preprocess?.(text, options)) ?? text;
              return hasMultilineArrays(options) ? ((await arraysParser.preprocess?.(preprocessText, options)) ?? preprocessText) : preprocessText;
            },
          }
        );
      };

      return [name, loadMerged];
    })
  ),
});

/**
 * Tailwindcss Prettier configuration. Added last, since Prettier uses the last plugin that can read a file.
 *
 * @param {Options} options The options for the Tailwindcss Prettier configuration.
 *
 * @returns {PrettierConfig} Tailwindcss Prettier configuration.
 */
export function tailwindcss({ stylesheetPath }) {
  /** @type {TailwindcssOptions} */
  const tailwindcssOptions = {
    tailwindStylesheet: stylesheetPath,
    tailwindPreserveWhitespace: false,
    tailwindPreserveDuplicates: false,
    tailwindAttributes: ['className', '/.+ClassName/'],
    tailwindFunctions: ['cn', 'cva', 'tw'],
  };

  return {
    plugins: [tailwindcssWithMultilineArrayPlugin],
    ...tailwindcssOptions,
  };
}
