import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

/**
 * scrypt with a per-password salt. Parameters are encoded in the hash so they
 * can be raised later without invalidating existing passwords.
 *
 * N=2^15, r=8, p=1 uses ~32 MiB and ~50-100 ms: strong enough for an admin
 * login while staying comfortable inside a serverless function.
 */
const N = 2 ** 15;
const R = 8;
const P = 1;
const KEY_LEN = 64;

function derive(
  password: string,
  salt: Buffer,
  n: number,
  r: number,
  p: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password.normalize("NFKC"),
      salt,
      KEY_LEN,
      { N: n, r, p, maxmem: 128 * n * r * 2 },
      (err, key) => (err ? reject(err) : resolve(key))
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(
  password: string,
  stored: string
): Promise<boolean> {
  const [scheme, n, r, p, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !n || !r || !p || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(
    password,
    Buffer.from(salt, "base64"),
    Number(n),
    Number(r),
    Number(p)
  );
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** A valid hash of a random string, used to equalise timing for unknown users. */
let dummy: Promise<string> | undefined;
export function dummyHash(): Promise<string> {
  return (dummy ??= hashPassword(randomBytes(16).toString("hex")));
}

export const PASSWORD_MIN_LENGTH = 10;

export function passwordIssue(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return "password_short";
  if (password.length > 200) return "password_long";
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password))
    return "password_weak";
  return null;
}
