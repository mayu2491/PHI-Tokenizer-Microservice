declare module 'node:crypto' {
  function pbkdf2Sync(password: string | Buffer, salt: string | Buffer, iterations: number, keylen: number, digest: string): Buffer;
  function createHash(algorithm: string): { update(data: string | Buffer): any; digest(): Buffer };
  function randomBytes(size: number): Buffer;
  function randomUUID(): string;
  export { pbkdf2Sync, createHash, randomBytes, randomUUID };
}
