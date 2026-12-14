/**
 * Creates (or resets) an admin-panel user straight in the database.
 *
 *   yarn admin:create you@example.com "Your Name" owner
 *
 * The password is read from the ADMIN_PASSWORD env var or, when run in a
 * terminal, prompted for without echo. This is how the very first owner is
 * created; afterwards owners manage users from /admin/users.
 */
import { createInterface } from "node:readline";

import { eq } from "drizzle-orm";

import { db } from "../src/db";
import { USER_ROLES, users, type UserRole } from "../src/db/schema";
import { hashPassword, passwordIssue } from "../src/lib/auth/password";

function prompt(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = function (s: string) {
      if (s.includes(question)) write.call(this, s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const [emailArg, nameArg, roleArg = "owner"] = process.argv.slice(2);
  if (!emailArg || !nameArg) {
    console.error('Usage: yarn admin:create <email> "<name>" [owner|admin|viewer]');
    process.exit(1);
  }
  if (!USER_ROLES.includes(roleArg as UserRole)) {
    console.error(`Role must be one of: ${USER_ROLES.join(", ")}`);
    process.exit(1);
  }

  const password = process.env.ADMIN_PASSWORD || (await prompt("Password: "));
  const issue = passwordIssue(password);
  if (issue) {
    console.error(`Password rejected (${issue}): use 10+ characters with letters and numbers.`);
    process.exit(1);
  }

  const email = emailArg.trim().toLowerCase();
  const passwordHash = await hashPassword(password);
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (existing) {
    await db
      .update(users)
      .set({ name: nameArg, role: roleArg as UserRole, passwordHash, disabledAt: null, mustChangePassword: false })
      .where(eq(users.id, existing.id));
    console.log(`Updated ${email} (${roleArg}).`);
  } else {
    await db.insert(users).values({
      email,
      name: nameArg,
      role: roleArg as UserRole,
      passwordHash,
    });
    console.log(`Created ${email} (${roleArg}).`);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
