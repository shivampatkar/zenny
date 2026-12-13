import { test } from "node:test";
import assert from "node:assert/strict";
import { currentVersion, nextVersion } from "./release.mjs";

test("first release and subsequent version increments", () => {
  assert.equal(nextVersion("1.0.0"), "1.1.0");
  assert.equal(nextVersion("1.1.0"), "1.1.1");
  assert.equal(nextVersion("1.1.9", "minor"), "1.2.0");
  assert.equal(nextVersion("1.1.9", "major"), "2.0.0");
  assert.throws(() => nextVersion("1.1.9", "typo"));
  assert.throws(() => nextVersion("1.0.0-alpha"));
});

test("all four versions must agree", () => {
  const version = "1.1.0";
  const docs = [{ expo: { version } }, { version }, { version, packages: { "": { version } } }];
  assert.equal(currentVersion(docs), version);
  docs[2].packages[""].version = "1.0.0";
  assert.throws(() => currentVersion(docs));
});
