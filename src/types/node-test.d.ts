declare module 'node:test' {
  type TestFn = (name: string, fn: (...args: any[]) => any) => void;
  const test: TestFn;
  export { test };
}
