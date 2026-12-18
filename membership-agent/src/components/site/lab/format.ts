/** Check names can embed a very long regular expression. Keep them readable and keep the start, which says what was checked. */
export const shortCheck = (name: string) => (name.length > 72 ? `${name.slice(0, 64)}…` : name);
