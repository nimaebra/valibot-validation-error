import type { PlaygroundPreset } from './types';

export const PLAYGROUND_PRESETS: PlaygroundPreset[] = [
  {
    id: 'signup-privacy',
    name: 'Sign-up form',
    description: 'Redact sensitive inputs by default while preserving helpful length counts.',
    defaultTab: 'string',
    options: {
      prefix: 'Validation error',
      pathFormat: 'dot',
      includeReceived: false,
      redactPathsText: 'password, auth.token',
      locale: 'en',
    },
    schema: `v.object({
  email: v.pipe(v.string(), v.email()),
  password: v.pipe(
    v.string(),
    v.minLength(10),
    v.regex(/[!@#$%]/, 'must include a special character'),
  ),
  auth: v.object({
    token: v.pipe(v.string(), v.minLength(16)),
  }),
  age: v.pipe(v.number(), v.minValue(18)),
})`,
    input: JSON.stringify(
      {
        email: 'leak-this-secret-input',
        password: 'pw123',
        auth: { token: 'tok_live_987' },
        age: 14,
      },
      null,
      2,
    ),
  },
  {
    id: 'nested-order',
    name: 'Nested order',
    description:
      'Compare flat field maps vs. schema-mirrored nested error trees with container errors.',
    defaultTab: 'nested',
    options: {
      prefix: 'Invalid order',
      pathFormat: 'dot',
      includeReceived: false,
      locale: 'en',
    },
    schema: `v.pipe(
  v.object({
    customer: v.object({
      email: v.pipe(v.string(), v.email()),
      name: v.pipe(v.string(), v.minLength(2)),
    }),
    items: v.pipe(
      v.array(
        v.object({
          sku: v.pipe(v.string(), v.minLength(4)),
          qty: v.pipe(v.number(), v.minValue(1)),
        }),
      ),
      v.minLength(2),
    ),
    meta: v.object({
      'content-type': v.string(),
    }),
  }),
  v.check(() => false, 'Order total mismatch'),
)`,
    input: JSON.stringify(
      {
        customer: { email: 'not-an-email', name: 'A' },
        items: [{ sku: 'X', qty: 0 }],
        meta: { 'content-type': 42 },
      },
      null,
      2,
    ),
  },
  {
    id: 'discriminated-union',
    name: 'Union at the root',
    description: 'Compare smart, parent, and flatten strategies on union branches.',
    defaultTab: 'string',
    options: {
      prefix: 'Validation error',
      unionStrategy: 'smart',
      pathFormat: 'dot',
      includeReceived: false,
    },
    schema: `v.union([
  v.object({
    kind: v.literal('card'),
    last4: v.pipe(v.string(), v.length(4)),
  }),
  v.object({
    kind: v.literal('bank'),
    routingNumber: v.pipe(v.string(), v.length(9)),
  }),
])`,
    input: JSON.stringify(
      {
        kind: 'card',
        last4: '12',
      },
      null,
      2,
    ),
  },
  {
    id: 'nested-union',
    name: 'Union inside an object',
    description: 'Errors inside a nested union keep their full path, such as contact.address.',
    defaultTab: 'fields',
    options: {},
    schema: `v.object({
  name: v.pipe(v.string(), v.nonEmpty()),
  contact: v.union([
    v.object({
      type: v.literal('email'),
      address: v.pipe(v.string(), v.email()),
    }),
    v.object({
      type: v.literal('phone'),
      number: v.pipe(v.string(), v.minLength(7)),
    }),
  ]),
})`,
    input: JSON.stringify(
      { name: 'Ada', contact: { type: 'email', address: 'ada@example' } },
      null,
      2,
    ),
  },
  {
    id: 'http-rfc9457',
    name: 'API response',
    description: 'Produce standard application/problem+json payloads with RFC 6901 JSON Pointers.',
    defaultTab: 'http',
    options: {
      pathFormat: 'pointer',
      httpStatus: 422,
      httpInstance: '/api/v1/webhooks',
      includeReceived: false,
    },
    schema: `v.object({
  endpoint: v.pipe(v.string(), v.url()),
  meta: v.object({
    'a/b~c': v.string(),
  }),
  events: v.pipe(v.array(v.string()), v.minLength(1)),
})`,
    input: JSON.stringify(
      {
        endpoint: 'not-a-url',
        meta: { 'a/b~c': 99 },
        events: [],
      },
      null,
      2,
    ),
  },
  {
    id: 'cli-diagnostics',
    name: 'Terminal output',
    description: 'Group multiple issues per field with dimmed [kind/type] metadata and ANSI color.',
    defaultTab: 'cli',
    options: {
      cliGroupByPath: true,
      cliShowMetadata: true,
      pathFormat: 'dot',
      includeReceived: false,
    },
    schema: `v.object({
  password: v.pipe(
    v.string(),
    v.minLength(12),
    v.regex(/[A-Z]/, 'must contain an uppercase letter'),
    v.regex(/[!@#$]/, 'must contain a symbol'),
  ),
  port: v.pipe(v.number(), v.minValue(1024), v.maxValue(65535)),
  host: v.pipe(v.string(), v.minLength(3)),
})`,
    input: JSON.stringify(
      {
        password: 'weak',
        port: 80,
        host: 'a',
      },
      null,
      2,
    ),
  },
  {
    id: 'i18n-multilingual',
    name: 'Other languages',
    description: 'Switch between en, de, es, fr, pt, ja, zh, and fa connector & overflow presets.',
    defaultTab: 'string',
    options: {
      locale: 'de',
      prefix: '',
      pathFormat: 'dot',
      maxIssuesInMessage: 2,
    },
    schema: `v.object({
  email: v.pipe(v.string(), v.email()),
  name: v.pipe(v.string(), v.minLength(3)),
  role: v.picklist(['admin', 'member']),
})`,
    input: JSON.stringify(
      {
        email: 'bad',
        name: 'X',
        role: 'guest',
      },
      null,
      2,
    ),
  },
  {
    id: 'selective-redaction',
    name: 'Hide chosen fields',
    description:
      'Enable includeReceived: true for debugging while still redacting secrets with wildcards.',
    defaultTab: 'fields',
    options: {
      includeReceived: true,
      redactPathsText: 'password, auth.*, users[*].ssn, **.apiKey',
      prefix: 'Debug validation',
    },
    schema: `v.object({
  username: v.pipe(v.string(), v.email()),
  password: v.pipe(v.string(), v.email()),
  auth: v.object({
    token: v.pipe(v.string(), v.email()),
  }),
  users: v.array(
    v.object({
      ssn: v.pipe(v.string(), v.email()),
    }),
  ),
  integration: v.object({
    apiKey: v.pipe(v.string(), v.email()),
  }),
})`,
    input: JSON.stringify(
      {
        username: 'visible-debug@',
        password: 'super-secret-password',
        auth: { token: 'sk_live_secret' },
        users: [{ ssn: '123-45-6789' }],
        integration: { apiKey: 'api_secret_xyz' },
      },
      null,
      2,
    ),
  },
];
