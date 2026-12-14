// Vercel build entry: apply pending DB migrations (production deploys only),
// then build the app.
import { spawnSync } from "node:child_process";

function run(cmd, args) {
  const res = spawnSync(cmd, args, { stdio: "inherit", shell: false });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

const P = "BP_PORTFOLIO_DB_";
const e = process.env;
const hasDb = Boolean(
  e.DATABASE_URL_UNPOOLED || e[`${P}DATABASE_URL_UNPOOLED`] ||
    e.DATABASE_URL || e[`${P}DATABASE_URL`] ||
    e.POSTGRES_URL || e[`${P}POSTGRES_URL`]
);

// Previews may share the production database, so only production deploys
// are allowed to change the schema.
const onVercel = Boolean(e.VERCEL);
const mayMigrate = !onVercel || e.VERCEL_ENV === "production";

if (hasDb && mayMigrate) {
  console.log("[build] applying database migrations");
  run("node", ["node_modules/drizzle-kit/bin.cjs", "migrate"]);
} else {
  console.log(
    `[build] skipping migrations (${hasDb ? `VERCEL_ENV=${e.VERCEL_ENV}` : "no database URL"})`
  );
}

run("node", ["node_modules/next/dist/bin/next", "build"]);
