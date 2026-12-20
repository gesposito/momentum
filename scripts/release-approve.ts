// Approves a release that the Publish workflow (.github/workflows/publish.yml) staged on npm. It
// shows what was staged and by whom, asks for one one-time password and approves both packages with
// it (again only if the code expired in between), waits until the registry serves the approved
// tarballs, and publishes the release's GitHub draft, if there is one. Run it in a terminal: npm
// login, when the session has expired, and the code need you.
//
//   bun run release:approve           the version in packages/luxon/package.json
//   bun run release:approve 0.4.0     the version given

const root = new URL("..", import.meta.url).pathname;
const packages = ["@momentum-js/luxon", "@momentum-js/migrate"];
const version =
  process.argv[2] ??
  (await Bun.file(`${root}packages/luxon/package.json`).json()).version;

interface Staged {
  id: string;
  packageName: string;
  version: string;
  status?: string;
  tag?: string;
  createdAt?: string;
  actor?: string;
  actorType?: string;
  shasum?: string;
}

function run(cmd: string[], env: Record<string, string> = {}) {
  const p = Bun.spawnSync(cmd, {
    cwd: root,
    env: { ...process.env, ...env },
    stdin: "inherit",
  });
  return {
    ok: p.exitCode === 0,
    out: p.stdout.toString(),
    err: p.stderr.toString(),
  };
}
function fail(message: string): never {
  console.error(`\n${message}`);
  process.exit(1);
}

// 1. a logged-in npm session: approving needs one, and npm login needs the terminal
if (!run(["npm", "whoami"]).ok) {
  console.log("npm has no valid session here; logging in:");
  if (
    Bun.spawnSync(["npm", "login"], {
      stdio: ["inherit", "inherit", "inherit"],
    }).exitCode !== 0
  )
    fail("npm login failed");
}
const user = run(["npm", "whoami"]).out.trim();
if (user === "") fail("still not logged in to npm");

// 2. the staged versions, or the published ones on a second run
function stagedVersion(name: string): Staged {
  const list = run(["npm", "stage", "list", name, "--json"]);
  if (!list.ok) fail(`npm stage list ${name} failed:\n${list.err}`);
  const items = (JSON.parse(list.out) as Staged[]).filter(
    (s) => s.version === version
  );
  if (items.length !== 1)
    fail(
      `${name}@${version} is ${items.length === 0 ? "not staged" : `staged ${items.length} times`}: ` +
        "see the Publish workflow (gh run list --workflow publish.yml)"
    );
  return items[0];
}
const pending = packages.filter((name) => {
  const published = run([
    "npm",
    "view",
    `${name}@${version}`,
    "version",
  ]).out.trim();
  if (published === version)
    console.log(`${name}@${version} is already published`);
  return published !== version;
});
let staged = pending.map(stagedVersion);
// npm checks a staged version for a few minutes and refuses to approve it meanwhile
for (let i = 0; staged.some((s) => s.status === "validating"); i++) {
  if (i === 0)
    process.stdout.write("npm is still validating the staged versions");
  if (i === 60)
    fail("npm is still validating after 15 minutes; nothing was approved");
  process.stdout.write(".");
  await Bun.sleep(15_000);
  staged = pending.map(stagedVersion);
  if (!staged.some((s) => s.status === "validating")) console.log("");
}
if (staged.length === 0) console.log("Nothing to approve.");
else {
  console.log(`\nStaged on npm, to approve as ${user}:`);
  for (const s of staged)
    console.log(
      `  ${s.packageName}@${s.version}  ${s.status ?? ""}  tag ${s.tag ?? "?"}, ` +
        `staged ${s.createdAt ?? "?"} by ${s.actor ?? "?"}${s.actorType ? ` (${s.actorType})` : ""}\n` +
        `    shasum ${s.shasum ?? "?"}, id ${s.id}`
    );
}

// 3. one code for both, asked again only when it no longer works
const ask = () => {
  const code = prompt("\nOne-time password:")?.trim() ?? "";
  if (!/^\d{6,8}$/.test(code))
    fail("no one-time password given; nothing was approved");
  return code;
};
let otp = staged.length > 0 ? ask() : "";
for (const s of staged) {
  for (let attempt = 1; ; attempt++) {
    // in the environment, not the command line, where other processes could read it
    const r = run(["npm", "stage", "approve", s.id], { npm_config_otp: otp });
    if (r.ok) {
      console.log(`approved ${s.packageName}@${s.version}`);
      break;
    }
    const expired = /EOTP|one-time pass/i.test(r.err);
    if (!expired || attempt === 3)
      fail(`npm stage approve failed for ${s.packageName}:\n${r.err}`);
    console.log("The code was refused (expired?).");
    otp = ask();
  }
}

// 4. the registry serves what was approved (it can take a few minutes after the approval)
for (const s of staged) {
  process.stdout.write(
    `waiting for ${s.packageName}@${s.version} on the registry`
  );
  let shasum = "";
  for (let i = 0; i < 60 && shasum === ""; i++) {
    shasum = run([
      "npm",
      "view",
      `${s.packageName}@${s.version}`,
      "dist.shasum",
    ]).out.trim();
    if (shasum === "") {
      process.stdout.write(".");
      await Bun.sleep(10_000);
    }
  }
  console.log("");
  if (shasum === "")
    fail(
      `${s.packageName}@${s.version} is not on the registry after 10 minutes`
    );
  if (/^[0-9a-f]{40}$/.test(s.shasum ?? "") && shasum !== s.shasum)
    fail(
      `${s.packageName}@${s.version}: the registry serves ${shasum}, ${s.shasum} was staged`
    );
  console.log(`${s.packageName}@${s.version} is published (shasum ${shasum})`);
}

// 5. the GitHub release, drafted beforehand with its notes
const tag = `v${version}`;
const draft = run([
  "gh",
  "release",
  "view",
  tag,
  "--json",
  "isDraft",
  "--jq",
  ".isDraft",
]);
if (!draft.ok)
  console.log(
    `\nNo GitHub release ${tag} to publish (gh: ${draft.err.trim()}).`
  );
else if (draft.out.trim() === "true") {
  const r = run(["gh", "release", "edit", tag, "--draft=false", "--latest"]);
  if (!r.ok) fail(`gh release edit ${tag} failed:\n${r.err}`);
  console.log(`\nPublished the GitHub release ${tag}.`);
} else console.log(`\nThe GitHub release ${tag} is already published.`);
