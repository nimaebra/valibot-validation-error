import * as v from 'valibot';
import { fromError, isValidationError } from '../src/index.js';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  age: v.pipe(v.number(), v.minValue(18)),
});

try {
  v.parse(UserSchema, { email: 'not-an-email', age: 15 });
} catch (err) {
  const validationError = fromError(err);
  if (isValidationError(validationError)) {
    console.error(validationError.toString());
    console.error(JSON.stringify(validationError, null, 2));
  }
}
