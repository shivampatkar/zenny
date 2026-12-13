import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const repo = "shivampatkar/zenny";
const files = ["app.json", "package.json", "package-lock.json"];
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: "utf8" }).trim();
const git = (...args) => run("git", ...args);
const gh = (...args) => run("gh", ...args, "--repo", repo);

export function nextVersion(version, mode = "default") {
  if (!versionPattern.test(version)) throw Error("Invalid app version");
  const [major, minor, patch] = version.split(".").map(Number);
  if (mode === "major") return [major + 1, 0, 0].join(".");
  if (mode === "minor" || (mode === "default" && version === "1.0.0")) {
    return [major, minor + 1, 0].join(".");
  }
  if (mode !== "default") throw Error("Unknown release mode");
  return [major, minor, patch + 1].join(".");
}

export function currentVersion([app, pkg, lock]) {
  const version = app.expo.version;
  if (!versionPattern.test(version) ||
      [pkg.version, lock.version, lock.packages[""].version].some(v => v !== version)) {
    throw Error("App and npm versions must match");
  }
  return version;
}

async function download(tag) {
  if (!tag.startsWith("v") || !versionPattern.test(tag.slice(1))) throw Error("Invalid release tag");
  const file = "Zenny-" + tag + ".apk";
  const temp = "releases/." + tag;
  mkdirSync(temp, { recursive: true });
  gh("release", "download", tag, "--pattern", file, "--pattern", file + ".sha256", "--dir", temp, "--clobber");
  const path = temp + "/" + file;
  const expected = readFileSync(path + ".sha256", "utf8").split(/\s/)[0];
  const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
  if (hash !== expected) throw Error("APK checksum mismatch");
  renameSync(path, "releases/" + file);
  console.log("Verified releases/" + file);
}

async function main(mode = "default", arg) {
  const docs = files.map(file => JSON.parse(readFileSync(file, "utf8")));
  const current = currentVersion(docs);
  if (mode === "verify") {
    if (arg !== "v" + current) throw Error("Tag must match v" + current);
    return;
  }
  if (mode === "download") return download(arg || "v" + current);
  const version = nextVersion(current, mode);
  const tag = "v" + version;
  console.log("Zenny " + current + " -> " + tag);
  if (arg === "--dry-run") return;
  if (arg) throw Error("Unexpected release argument");
  if (git("branch", "--show-current") !== "main" || git("status", "--porcelain")) {
    throw Error("Commit changes and switch to a clean main branch first");
  }
  const remote = git("remote", "get-url", "--push", "origin").replace(/\.git$/, "");
  if (!["https://github.com/" + repo, "git@github.com:" + repo].includes(remote)) {
    throw Error("Check origin before releasing");
  }
  run("gh", "auth", "status", "--hostname", "github.com");
  if (!gh("secret", "list", "--json", "name", "--jq", ".[].name").split(/\s+/).includes("EXPO_TOKEN")) {
    throw Error("Set EXPO_TOKEN in repository Actions secrets first");
  }
  git("fetch", "origin", "main", "--tags");
  git("merge-base", "--is-ancestor", "origin/main", "HEAD");
  if (git("tag", "--list", tag)) throw Error(tag + " already exists");

  const [app, pkg, lock] = docs;
  app.expo.version = pkg.version = lock.version = lock.packages[""].version = version;
  files.forEach((file, i) => writeFileSync(file, JSON.stringify(docs[i], null, 2) + "\n"));
  git("add", "--", ...files);
  git("commit", "-m", "Release Zenny " + tag, "--", ...files);
  git("tag", tag);
  console.log("If push fails, retry git push --atomic origin main " + tag);
  git("push", "--atomic", "origin", "main", tag);
  console.log("Track https://github.com/" + repo + "/actions");
  console.log("To download later run npm run release:download -- " + tag);
  const sha = git("rev-parse", "HEAD");
  for (let attempt = 0; attempt < 36; attempt++) {
    await sleep(5000);
    const runs = JSON.parse(gh("run", "list", "--commit", sha, "--event", "push",
      "--json", "databaseId,displayTitle,workflowName"));
    const job = runs.find(r => r.workflowName === "Android release" && r.displayTitle === "Release " + tag);
    if (job) {
      execFileSync("gh", ["run", "watch", String(job.databaseId), "--exit-status", "--interval", "15",
        "--repo", repo], { stdio: "inherit" });
      return download(tag);
    }
  }
  throw Error("Workflow not found. Check Actions before retrying");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, arg] = process.argv.slice(2);
  main(mode === "--dry-run" ? "default" : mode, mode === "--dry-run" ? mode : arg)
    .catch(error => { console.error(error.message); process.exitCode = 1; });
}
