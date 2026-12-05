let nextId = 0;

/**
 * Returns an id that is unique within the page. Primitives use this when the
 * caller does not supply an id; callers that need to target the element from
 * outside (commandfor, returnFocusTo) must pass an explicit id.
 */
export function createId(prefix: string): string {
  nextId += 1;
  return `${prefix}-${nextId}`;
}
