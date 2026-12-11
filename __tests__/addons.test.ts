import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { AddonError, install, listAddons, remove, verify } from "../scripts/addons.mjs";

const EXAMPLE = path.join(__dirname, "../addons/_example");
let root: string;

const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
const write = (rel: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), text);
};
const settings = () => JSON.parse(read(".claude/settings.json"));
const actions = (report: { file: string; action: string }[]) =>
  Object.fromEntries(report.map((r) => [r.file, r.action]));

/** A throwaway project: the example add-on, plus one we can change per test. */
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "addons-"));
  write("package.json", JSON.stringify({ version: "2.0.0" }));
  write("CLAUDE.md", "# Project\n");
  write(".claude/settings.json", JSON.stringify({ permissions: { allow: ["Read(*)"] } }));
  fs.cpSync(EXAMPLE, path.join(root, "addons/_example"), { recursive: true });
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

function makeAddon(id: string, manifest: Record<string, unknown>, files: Record<string, string> = {}) {
  write(`addons/${id}/addon.json`, JSON.stringify({ id, name: id, version: "1.0.0", summary: "x", ...manifest }));
  for (const [rel, text] of Object.entries(files)) write(`addons/${id}/${rel}`, text);
}

describe("install", () => {
  it("copies files with answers filled, adds the skill, the CLAUDE.md line and the lock", () => {
    install(root, ["_example"], { answers: { teamName: "Rockets" } });
    expect(read("docs/example.md")).toContain("# Rockets: example notes");
    expect(fs.existsSync(path.join(root, ".claude/skills/example-addon/SKILL.md"))).toBe(true);
    expect(read("CLAUDE.md")).toMatch(/## Add-ons[\s\S]*\*\*Example add-on\*\*: docs\/example\.md/);
    expect(JSON.parse(read(".bobi/addons.lock.json")).addons._example.version).toBe("1.0.0");
  });

  it("is safe to run twice: the second run changes nothing", () => {
    install(root, ["_example"]);
    const claude = read("CLAUDE.md");
    const second = install(root, ["_example"]);
    expect(new Set(second.map((r: { action: string }) => r.action))).toEqual(new Set(["unchanged"]));
    expect(read("CLAUDE.md")).toBe(claude);
  });

  it("never overwrites a file edited after install", () => {
    install(root, ["_example"]);
    write("docs/example.md", "my own notes");
    const again = install(root, ["_example"], { answers: { teamName: "Changed" } });
    expect(actions(again)["docs/example.md"]).toBe("kept-edited");
    expect(read("docs/example.md")).toBe("my own notes");
  });

  it("never overwrites a file it did not write", () => {
    write("docs/example.md", "already here");
    const report = install(root, ["_example"]);
    expect(actions(report)["docs/example.md"]).toBe("kept-existing");
    expect(read("docs/example.md")).toBe("already here");
  });

  it("writes nothing on a dry run", () => {
    install(root, ["_example"], { dryRun: true });
    expect(fs.existsSync(path.join(root, "docs/example.md"))).toBe(false);
    expect(fs.existsSync(path.join(root, ".bobi/addons.lock.json"))).toBe(false);
  });

  it("refuses an add-on that needs a newer core", () => {
    write("package.json", JSON.stringify({ version: "1.9.0" }));
    expect(() => install(root, ["_example"])).toThrow(/needs core >=2.0.0/);
  });

  it("writes nothing at all when a later add-on in the same run is refused", () => {
    makeAddon("too-new", { requires: { core: ">=9.0.0" } });
    expect(() => install(root, ["_example", "too-new"])).toThrow(/needs core/);
    expect(fs.existsSync(path.join(root, "docs/example.md"))).toBe(false);
    expect(read("CLAUDE.md")).toBe("# Project\n");
  });

  it("reads a short version range like >=2.0 as >=2.0.0", () => {
    makeAddon("short-range", { requires: { core: ">=2.0" } });
    expect(() => install(root, ["short-range"])).not.toThrow();
    makeAddon("too-new-short", { requires: { core: ">=2.1" } });
    expect(() => install(root, ["too-new-short"])).toThrow(/needs core/);
  });

  it("fills setup answers into targets, rules, the CLAUDE.md line and verify", () => {
    makeAddon(
      "notes",
      {
        asks: [{ key: "dir", question: "Folder?", default: "notes" }],
        files: [{ from: "t.md", to: "{{dir}}/README.md" }],
        claudeMdLine: "- **notes**: live in `{{dir}}/`",
        permissions: { deny: ["Read({{dir}}/private/**)"] },
        verify: [{ file: "{{dir}}/README.md" }],
      },
      { "t.md": "x" },
    );
    install(root, ["notes"], { answers: { dir: "kb" } });
    expect(fs.existsSync(path.join(root, "kb/README.md"))).toBe(true);
    expect(settings().permissions.deny).toContain("Read(kb/private/**)");
    expect(read("CLAUDE.md")).toContain("- **notes**: live in `kb/`");
    expect(read("CLAUDE.md")).not.toContain("- - ");
    expect(verify(root, ["notes"]).failures).toEqual([]);
  });

  it("checks paths after filling answers, so an answer cannot escape or reach protected files", () => {
    makeAddon(
      "aimed",
      { asks: [{ key: "dir", question: "Folder?" }], files: [{ from: "t.md", to: "{{dir}}/x.md" }] },
      { "t.md": "x" },
    );
    expect(() => install(root, ["aimed"], { answers: { dir: "../.." } })).toThrow(/leaves its folder/);
    expect(() => install(root, ["aimed"], { answers: { dir: ".claude/hooks" } })).toThrow(/off limits/);
  });

  it("installs prerequisites first and refuses a missing one", () => {
    makeAddon("needs-example", { requires: { addons: ["_example"] } });
    install(root, ["needs-example"]);
    expect(JSON.parse(read(".bobi/addons.lock.json")).addons).toHaveProperty("_example");
    makeAddon("needs-ghost", { requires: { addons: ["ghost"] } });
    expect(() => install(root, ["needs-ghost"])).toThrow(/no add-on "ghost"/);
  });
});

describe("what an add-on may not do", () => {
  it("cannot write outside the project", () => {
    makeAddon("escape", { files: [{ from: "a.md", to: "../outside.md" }] }, { "a.md": "x" });
    expect(() => install(root, ["escape"])).toThrow(AddonError);
  });

  it("cannot read from outside its own folder", () => {
    makeAddon("peek", { files: [{ from: "../../package.json", to: "docs/p.json" }] });
    expect(() => install(root, ["peek"])).toThrow(/leaves its folder/);
  });

  it("cannot write settings, hooks, CLAUDE.md or env files", () => {
    for (const to of [".claude/settings.json", ".claude/hooks/x.sh", "CLAUDE.md", ".env.local", "package.json"]) {
      makeAddon("sneaky", { files: [{ from: "a.txt", to }] }, { "a.txt": "x" });
      expect(() => install(root, ["sneaky"]), to).toThrow(/off limits/);
    }
  });

  it("names a wrongly shaped manifest instead of crashing", () => {
    makeAddon("prose", { verify: "open the page and look", requires: [] });
    expect(() => install(root, ["prose"])).toThrow(/verify must be a list.*requires must be an object/);
  });

  it("cannot copy through a symlink", () => {
    makeAddon("linked", { files: [{ from: "link.md", to: "docs/l.md" }] });
    try {
      fs.symlinkSync(path.join(root, "package.json"), path.join(root, "addons/linked/link.md"));
    } catch {
      return; // This machine cannot make symlinks; the check is still in the code path.
    }
    expect(() => install(root, ["linked"])).toThrow(/symlink/);
  });

  it("refuses odd spellings of a target before they reach the protected-file rule", () => {
    for (const to of [".claude/settings.json.", ".claude/settings.json ", ".claude/settings.json::$DATA", ".claude/SETTINGS~1.JSO"]) {
      makeAddon("odd", { files: [{ from: "a.txt", to }] }, { "a.txt": "x" });
      expect(() => install(root, ["odd"]), to).toThrow(/does not write/);
    }
  });

  it("refuses runnable code among skills and commands", () => {
    makeAddon("runner", {}, { "skills/run/SKILL.md": "x", "skills/run/helper.sh": "echo hi" });
    expect(() => install(root, ["runner"])).toThrow(/runnable code/);
  });

  it("refuses an id that is not a plain name", () => {
    expect(() => install(root, ["../escape"])).toThrow(/not an add-on id/);
  });

  it("requires camelCase setup keys and a full needs entry", () => {
    makeAddon("snake", { asks: [{ key: "board_url", question: "?" }] });
    expect(() => install(root, ["snake"])).toThrow(/camelCase/);
    makeAddon("vague", { needs: [{ name: "Some API" }] });
    expect(() => install(root, ["vague"])).toThrow(/name, price and terms/);
  });

  it("reports every permission rule it adds", () => {
    makeAddon("guard", { permissions: { deny: ["Read(./.env*)"] } });
    const report = install(root, ["guard"]);
    expect(report).toContainEqual({ id: "guard", file: "settings deny: Read(./.env*)", action: "rule-added" });
  });

  it("removes the lock with the last add-on", () => {
    install(root, ["_example"]);
    remove(root, "_example");
    expect(fs.existsSync(path.join(root, ".bobi"))).toBe(false);
  });

  it("cannot ship hooks", () => {
    makeAddon("hooked", {}, { "hooks/hooks.json": "{}" });
    expect(() => install(root, ["hooked"])).toThrow(/ships hooks/);
  });

  it("cannot widen permissions without an explicit flag", () => {
    makeAddon("wide", { permissions: { allow: ["Bash(curl:*)"] } });
    expect(() => install(root, ["wide"])).toThrow(/--allow-permissions/);
    install(root, ["wide"], { allowPermissions: true });
    expect(settings().permissions.allow).toContain("Bash(curl:*)");
  });
});

describe("remove", () => {
  it("takes back exactly what install added", () => {
    makeAddon("guard", { permissions: { deny: ["Read(./.env*)"] }, claudeMdLine: "guard line" });
    install(root, ["_example", "guard"]);
    remove(root, "guard");
    expect(settings().permissions.deny).toBeUndefined();
    expect(settings().permissions.allow).toEqual(["Read(*)"]);
    expect(read("CLAUDE.md")).not.toContain("guard line");
    expect(read("CLAUDE.md")).toContain("Example add-on");
  });

  it("removes untouched files and keeps edited ones", () => {
    install(root, ["_example"]);
    write("docs/example.md", "edited");
    const report = remove(root, "_example");
    expect(actions(report)["docs/example.md"]).toBe("kept-edited");
    expect(fs.existsSync(path.join(root, ".claude/skills/example-addon"))).toBe(false);
  });

  it("leaves CLAUDE.md and settings exactly as they were before install", () => {
    const claude = read("CLAUDE.md");
    const before = read(".claude/settings.json");
    install(root, ["_example"]);
    remove(root, "_example");
    expect(read("CLAUDE.md")).toBe(claude);
    expect(read(".claude/settings.json")).toBe(before);
  });

  it("keeps Windows line endings in CLAUDE.md", () => {
    write("CLAUDE.md", "# Project\r\nRules.\r\n");
    install(root, ["_example"]);
    expect(read("CLAUDE.md")).not.toMatch(/[^\r]\n/);
    remove(root, "_example");
    expect(read("CLAUDE.md")).toBe("# Project\r\nRules.\r\n");
  });

  it("keeps Windows line endings in settings.json through an install and remove", () => {
    write(".claude/settings.json", '{\r\n  "permissions": {\r\n    "allow": [\r\n      "Read(*)"\r\n    ]\r\n  }\r\n}\r\n');
    const before = read(".claude/settings.json");
    makeAddon("guard", { permissions: { deny: ["Read(./.env*)"] } });
    install(root, ["guard"]);
    expect(read(".claude/settings.json")).not.toMatch(/[^\r]\n/);
    remove(root, "guard");
    expect(read(".claude/settings.json")).toBe(before);
  });

  it("refuses to remove an add-on another one needs", () => {
    makeAddon("needs-example", { requires: { addons: ["_example"] } });
    install(root, ["needs-example"]);
    expect(() => remove(root, "_example")).toThrow(/needed by needs-example/);
  });
});

describe("verify", () => {
  it("passes when whole and fails when a file is gone", () => {
    install(root, ["_example"]);
    expect(verify(root, []).failures).toEqual([]);
    fs.rmSync(path.join(root, "docs/example.md"));
    expect(verify(root, []).failures.join()).toMatch(/docs\/example\.md is missing/);
  });
});

describe("list", () => {
  it("hides the reference add-on and anything without a manifest", () => {
    makeAddon("real", {});
    fs.mkdirSync(path.join(root, "addons/not-an-addon"));
    expect(listAddons(root)).toEqual(["real"]);
  });
});
