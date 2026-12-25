import * as v from 'valibot';
import { createLocalizedMessageBuilder, de } from '../src/i18n.js';
import { fromResult } from '../src/index.js';

const FormSchema = v.object({
  name: v.pipe(v.string(), v.minLength(2, 'mindestens 2 Zeichen erforderlich')),
  email: v.pipe(v.string(), v.email('ungültige E-Mail-Adresse')),
});

const result = v.safeParse(FormSchema, { name: 'A', email: 'bad' });

if (!result.success) {
  // Resolve dynamically from BCP-47 tag
  const fromTag = fromResult(result, {
    messageBuilder: createLocalizedMessageBuilder('de-DE'),
  });
  console.log(fromTag.message);

  // Or pass a named preset directly for optimal tree-shaking
  const fromPreset = fromResult(result, {
    messageBuilder: createLocalizedMessageBuilder(de, { maxIssuesInMessage: 1 }),
  });
  console.log(fromPreset.message);
}
