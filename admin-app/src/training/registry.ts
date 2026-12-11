// Route table for the training build. Each handler returns the payload the backend would wrap in { data }.
type H = (m: RegExpMatchArray, q: URLSearchParams, body: unknown) => unknown | Promise<unknown>;
export const table: Array<[string, RegExp, H]> = [];
export const on = (method: string, re: RegExp, h: H) => {
  table.unshift([method, re, h]);
};
