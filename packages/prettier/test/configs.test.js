import path from 'node:path';
import { format } from 'prettier';
import { describe, expect, it } from 'vitest';

import { base } from '../src/configs/base.js';
import { jsdoc } from '../src/configs/jsdoc.js';
import { markdown } from '../src/configs/markdown.js';
import { tailwindcss } from '../src/configs/tailwindcss.js';
import { MARKDOWN_FILE_PATTERN } from '../src/constants.js';
import { defineConfig } from '../src/index.js';

const STYLESHEET_PATH = path.join(import.meta.dirname, 'fixtures/app.css');

describe('defineConfig', () => {
  it('gives an empty plugin list when nothing is merged', () => {
    expect(defineConfig()).toEqual({});
    expect(defineConfig({})).toEqual({ plugins: [] });
  });

  it('joins the plugins of every configuration, in order', () => {
    const config = defineConfig({ plugins: ['first'] }, { plugins: ['second', 'third'] });

    expect(config.plugins).toEqual(['first', 'second', 'third']);
  });

  it('lets a later configuration win an option', () => {
    const config = defineConfig({ semi: true, tabWidth: 2 }, { semi: false });

    expect(config).toMatchObject({ semi: false, tabWidth: 2 });
  });

  it('does not change the configurations it merges', () => {
    const first = { plugins: ['first'], semi: true };
    defineConfig(first, { plugins: ['second'] });

    expect(first).toEqual({ plugins: ['first'], semi: true });
  });
});

describe('base', () => {
  it('sets the shared options', () => {
    expect(base()).toMatchObject({
      printWidth: 160,
      singleQuote: true,
      semi: true,
      tabWidth: 2,
      trailingComma: 'es5',
      endOfLine: 'lf',
      quoteProps: 'consistent',
      singleAttributePerLine: true,
    });
  });

  it('returns a new object on every call', () => {
    expect(base()).not.toBe(base());
  });

  it('formats with single quotes, semicolons and two spaces', async () => {
    const output = await format('const greeting = "hello"\nif (greeting) { console.log(greeting) }', { ...base(), parser: 'babel' });

    expect(output).toBe("const greeting = 'hello';\nif (greeting) {\n  console.log(greeting);\n}\n");
  });
});

describe('jsdoc', () => {
  it('adds one plugin and the JSDoc options', () => {
    const config = jsdoc();

    expect(config.plugins).toHaveLength(1);
    expect(config).toMatchObject({
      tsdoc: true,
      jsdocDescriptionWithDot: true,
      jsdocSeparateReturnsFromParam: true,
      multilineArraysWrapThreshold: 3,
    });
  });

  it('ends a JSDoc description with a dot', async () => {
    const output = await format('/**\n * Adds two numbers\n * @param {number} first the first\n */\nfunction add(first) {}\n', {
      ...defineConfig(base(), jsdoc()),
      parser: 'babel',
    });

    expect(output).toContain('Adds two numbers.');
  });
});

describe('markdown', () => {
  it('applies the Markdown options to Markdown files only', () => {
    const config = markdown();

    expect(config.plugins).toEqual([expect.any(Object)]);
    expect(config.overrides).toEqual([{ files: [MARKDOWN_FILE_PATTERN], options: { printWidth: Infinity, proseWrap: 'never' } }]);
  });

  it('keeps a long paragraph on one line', async () => {
    const paragraph = Array.from({ length: 60 }, () => 'word').join(' ');
    const output = await format(`${paragraph}\n`, { ...defineConfig(base(), markdown()), filepath: 'README.md' });

    expect(output).toBe(`${paragraph}\n`);
  });

  it('compacts tables', async () => {
    const output = await format('| name | size |\n|---|:-:|\n| a long cell | 1 |\n', { ...defineConfig(base(), markdown()), filepath: 'README.md' });

    expect(output).toBe('| name | size |\n| --- | :-: |\n| a long cell | 1 |\n');
  });
});

describe('tailwindcss', () => {
  it('adds the Tailwind CSS plugin and points at the stylesheet it is given', () => {
    const config = tailwindcss({ stylesheetPath: './src/app.css' });

    expect(config.plugins).toEqual([expect.any(Object)]);
    expect(config).toMatchObject({
      tailwindStylesheet: './src/app.css',
      tailwindAttributes: ['className', '/.+ClassName/'],
      tailwindFunctions: ['cn', 'cva', 'tw'],
    });
  });

  it.each(['babel', 'typescript'])('sorts classes and leaves arrays alone without the JSDoc configuration, with the %s parser', async (parser) => {
    const output = await format('const sizes = [1, 2, 3, 4];\nconst box = <div className="p-4  flex mt-2" />;\n', {
      ...defineConfig(base(), tailwindcss({ stylesheetPath: STYLESHEET_PATH })),
      parser,
    });

    expect(output).toBe('const sizes = [1, 2, 3, 4];\nconst box = <div className="mt-2 flex p-4" />;\n');
  });

  it.each(['babel', 'typescript'])('sorts classes, formats JSDoc and wraps long arrays after the JSDoc configuration, with the %s parser', async (parser) => {
    const output = await format('/** Sizes\n * @type {number[]} */\nconst sizes = [1, 2, 3, 4];\nconst box = <div className="p-4  flex mt-2" />;\n', {
      ...defineConfig(base(), jsdoc(), tailwindcss({ stylesheetPath: STYLESHEET_PATH })),
      parser,
    });

    expect(output).toContain(' * Sizes.\n');
    expect(output).toContain('const sizes = [\n  1,\n  2,\n  3,\n  4,\n];\n');
    expect(output).toContain('className="mt-2 flex p-4"');
  });
});
