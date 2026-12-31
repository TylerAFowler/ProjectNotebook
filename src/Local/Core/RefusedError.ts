// A write refused on purpose (the input, a rule, or what the definition allows), as opposed to a fault. Thrown inside
// the action's transaction, so the whole action rolls back.
export class RefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RefusedError';
  }
}