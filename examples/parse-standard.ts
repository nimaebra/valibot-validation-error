import * as v from 'valibot';
import { isValidationError } from '../src/index.js';
import { parseStandard } from '../src/standard-schema.js';

// Works the same with any Standard Schema v1 library.
const UserSchema = v.object({ email: v.pipe(v.string(), v.email()) });

try {
  const user = await parseStandard(UserSchema, { email: 'not-an-email' });
  console.log(user.email);
} catch (err) {
  if (isValidationError(err)) console.error(err.message);
}
