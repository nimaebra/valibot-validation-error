import * as v from 'valibot';
import { afterEach, describe, expect, it } from 'vitest';
import { createCliFormatter, formatCliError, stripAnsi } from '../src/cli.js';
import { de } from '../src/i18n.js';
import type { ValiIssueLike } from '../src/index.js';
import { fromResult } from '../src/index.js';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  addresses: v.array(v.object({ zip: v.pipe(v.string(), v.minLength(5)) })),
});

const savedNoColor = process.env.NO_COLOR;
const savedForceColor = process.env.FORCE_COLOR;

afterEach(() => {
  if (savedNoColor === undefined) {
    Reflect.deleteProperty(process.env, 'NO_COLOR');
  } else {
    process.env.NO_COLOR = savedNoColor;
  }
  if (savedForceColor === undefined) {
    Reflect.deleteProperty(process.env, 'FORCE_COLOR');
  } else {
    process.env.FORCE_COLOR = savedForceColor;
  }
});

describe('cli subpath', () => {
  it('formats ValidationError, ValiError, and raw issues cleanly without ANSI codes', () => {
    const res = v.safeParse(UserSchema, {
      email: 'secret-bad',
      addresses: [{ zip: '12' }],
    });
    expect(res.success).toBe(false);
    if (res.success) return;

    const expected = [
      '✖ Validation failed (2 issues)',
      '  • email: Invalid email',
      '  • addresses[0].zip: Invalid length: Expected >=5 but received 2',
    ].join('\n');

    expect(formatCliError(res.issues, { colors: false })).toBe(expected);
    expect(formatCliError(new v.ValiError(res.issues), { colors: false })).toBe(expected);
    const ve = fromResult(res);
    expect(ve).not.toBeNull();
    if (ve) {
      expect(formatCliError(ve, { colors: false })).toBe(expected);
    }
    expect(expected).not.toContain('secret-bad');
  });

  it('adds ANSI styles when colors: true and strips cleanly via stripAnsi', () => {
    const res = v.safeParse(UserSchema, { email: 'bad', addresses: [{ zip: '12' }] });
    if (res.success) return;

    const styled = formatCliError(res.issues, { colors: true, showMetadata: true });
    expect(styled).toContain('\u001b[1;31m');
    expect(styled).toContain('\u001b[36memail\u001b[0m');
    expect(styled).toContain('\u001b[2m [validation/email]\u001b[0m');

    expect(stripAnsi(styled)).toBe(
      [
        '✖ Validation failed (2 issues)',
        '  • email: Invalid email [validation/email]',
        '  • addresses[0].zip: Invalid length: Expected >=5 but received 2 [validation/min_length]',
      ].join('\n'),
    );
  });

  it('respects NO_COLOR and FORCE_COLOR environment variables', () => {
    const res = v.safeParse(v.string(), 42);
    if (res.success) return;

    process.env.FORCE_COLOR = '1';
    Reflect.deleteProperty(process.env, 'NO_COLOR');
    expect(formatCliError(res.issues)).toContain('\u001b[');

    process.env.NO_COLOR = '1';
    expect(formatCliError(res.issues)).not.toContain('\u001b[');
  });

  it('handles root issues, empty issues, header: null, truncation, and unions', () => {
    expect(formatCliError([], { colors: false })).toBe('✖ Validation failed');
    expect(formatCliError([], { colors: false, header: null })).toBe('');

    const rootIssue: ValiIssueLike = {
      kind: 'validation',
      type: 'check',
      input: {},
      expected: null,
      received: 'Object',
      message: 'root invariant failed',
    };
    expect(formatCliError([rootIssue], { colors: false, header: null })).toBe(
      '  • Root invariant failed',
    );

    const many = Array.from({ length: 4 }, (_, i) => ({
      ...rootIssue,
      message: `issue ${i + 1}`,
    }));
    expect(formatCliError(many, { colors: false, maxIssues: 2 })).toBe(
      [
        '✖ Validation failed (4 issues)',
        '  • Issue 1',
        '  • Issue 2',
        '  ...and 2 more issues',
      ].join('\n'),
    );

    const UnionSchema = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);
    const unionRes = v.safeParse(UnionSchema, { a: 1 });
    expect(unionRes.success).toBe(false);
    if (!unionRes.success) {
      expect(formatCliError(unionRes.issues, { colors: false, includeIssueCount: false })).toBe(
        [
          '✖ Validation failed',
          '  • a: Invalid type: Expected string but received number or b: Invalid key: Expected "b" but received undefined',
        ].join('\n'),
      );
    }
  });

  it('covers FORCE_COLOR=0, empty NO_COLOR, singular count, formatting options, and maxIssues edges', () => {
    const emailRes = v.safeParse(v.object({ email: v.pipe(v.string(), v.email()) }), {
      email: 'secret-val',
    });
    expect(emailRes.success).toBe(false);
    if (emailRes.success) return;

    process.env.FORCE_COLOR = '0';
    Reflect.deleteProperty(process.env, 'NO_COLOR');
    expect(formatCliError(emailRes.issues)).not.toContain('\u001b[');

    process.env.FORCE_COLOR = '1';
    process.env.NO_COLOR = '';
    expect(formatCliError(emailRes.issues)).toContain('\u001b[');

    expect(formatCliError(emailRes.issues, { colors: false })).toBe(
      ['✖ Validation failed (1 issue)', '  • email: Invalid email'].join('\n'),
    );

    expect(
      formatCliError(emailRes.issues, {
        colors: false,
        indent: '    ',
        bullet: '-',
        pathFormat: 'pointer',
        includeReceived: true,
        capitalize: false,
      }),
    ).toBe(
      ['✖ Validation failed (1 issue)', '    - /email: Invalid email: Received "secret-val"'].join(
        '\n',
      ),
    );

    expect(
      formatCliError(emailRes.issues, {
        colors: false,
        formatPath: () => 'EMAIL',
      }),
    ).toBe(['✖ Validation failed (1 issue)', '  • EMAIL: Invalid email'].join('\n'));

    const dupes = [emailRes.issues[0], emailRes.issues[0]];
    expect(formatCliError(dupes, { colors: false, deduplicate: false })).toBe(
      [
        '✖ Validation failed (2 issues)',
        '  • email: Invalid email',
        '  • email: Invalid email',
      ].join('\n'),
    );

    expect(formatCliError(dupes, { colors: false, deduplicate: false, maxIssues: 0 })).toBe(
      ['✖ Validation failed (2 issues)', '  ...and 2 more issues'].join('\n'),
    );

    expect(
      formatCliError(dupes, {
        colors: false,
        deduplicate: false,
        maxIssues: 1,
        showOverflowCount: false,
      }),
    ).toBe(['✖ Validation failed (2 issues)', '  • email: Invalid email'].join('\n'));

    expect(
      formatCliError(dupes, {
        colors: false,
        deduplicate: false,
        maxIssues: 1,
        showOverflowCount: (n) => `(+${n} hidden)`,
      }),
    ).toBe(
      ['✖ Validation failed (2 issues)', '  • email: Invalid email', '  (+1 hidden)'].join('\n'),
    );

    expect(
      formatCliError(dupes, {
        colors: false,
        deduplicate: false,
        maxIssues: Number.POSITIVE_INFINITY,
      }),
    ).toBe(
      [
        '✖ Validation failed (2 issues)',
        '  • email: Invalid email',
        '  • email: Invalid email',
      ].join('\n'),
    );
  });

  it('supports SafeParseResult directly and groupByPath formatting', () => {
    const okRes = v.safeParse(v.string(), 'hello');
    expect(formatCliError(okRes)).toBe('');

    const SignupSchema = v.object({
      password: v.pipe(v.string(), v.minLength(12), v.regex(/[!@#$]/, 'must contain a symbol')),
      email: v.pipe(v.string(), v.email()),
    });
    const failRes = v.safeParse(SignupSchema, { password: 'short', email: 'bad' });
    expect(failRes.success).toBe(false);
    if (failRes.success) return;

    const grouped = formatCliError(failRes, { colors: false, groupByPath: true });
    expect(grouped).toBe(
      [
        '✖ Validation failed (3 issues)',
        '  • password',
        '    - Invalid length: Expected >=12 but received 5',
        '    - Must contain a symbol',
        '  • email: Invalid email',
      ].join('\n'),
    );

    const groupedColored = formatCliError(failRes, {
      colors: true,
      groupByPath: true,
      showMetadata: true,
    });
    expect(groupedColored).toContain('\u001b[36mpassword\u001b[0m');
    expect(stripAnsi(groupedColored)).toBe(
      [
        '✖ Validation failed (3 issues)',
        '  • password',
        '    - Invalid length: Expected >=12 but received 5 [validation/min_length]',
        '    - Must contain a symbol [validation/regex]',
        '  • email: Invalid email [validation/email]',
      ].join('\n'),
    );
  });

  it('supports locale preset and createCliFormatter factory', () => {
    const Schema = v.object({
      a: v.pipe(v.string(), v.minLength(3)),
      b: v.pipe(v.string(), v.email()),
    });
    const res = v.safeParse(Schema, { a: 'x', b: 'bad' });
    expect(res.success).toBe(false);
    if (res.success) return;

    const cli = createCliFormatter({ locale: de, colors: false, maxIssues: 1 });
    expect(cli.formatCliError(res)).toBe(
      [
        '✖ Validierungsfehler (2 issues)',
        '  • a: Invalid length: Expected >=3 but received 1',
        '  ...und 1 weiterer Fehler',
      ].join('\n'),
    );

    expect(cli.formatCliError(res, { header: 'Eigener Titel', maxIssues: 2 })).toBe(
      [
        '✖ Eigener Titel (2 issues)',
        '  • a: Invalid length: Expected >=3 but received 1',
        '  • b: Invalid email',
      ].join('\n'),
    );

    const ok = v.safeParse(v.string(), 'ok');
    expect(cli.formatCliError(ok)).toBe('');
  });
});
