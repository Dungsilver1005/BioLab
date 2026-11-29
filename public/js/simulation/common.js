// Shared JSON validation/results, independent of the registry and its reducers.
export const clone = (value) => structuredClone(value);
export function fail(code = 'INVALID_ACTION') {
  throw Object.assign(new Error(code), { code });
}
export function exact(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}
export function actionShape(action, schemas) {
  if (!exact(action, ['type', 'params']) || typeof action.type !== 'string') fail();
  if (!Object.hasOwn(schemas, action.type)) fail();
  const schema = schemas[action.type];
  if (!exact(action.params, Object.keys(schema))) fail();
  for (const [key, valid] of Object.entries(schema)) if (!valid(action.params[key])) fail();
}
export function result(state, accepted = true, feedback_code = 'OK') {
  return { accepted, feedback_code, state };
}
