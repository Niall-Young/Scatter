import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { copyMarkdown } from "../src/main/markdownClipboard.ts";
import { buildMarkdown } from "../src/renderer/src/lib/markdown.ts";

const projectPath = await mkdtemp(path.join(os.tmpdir(), "Scatter 中文 #50%-"));
const directory = path.join(projectPath, ".scatter", "markdown");
const attachment = {
  originalName: "note.txt",
  relativePath: ".scatter/assets/note.txt",
  storedPath: path.join(projectPath, ".scatter", "assets", "note.txt"),
  source: "upload",
  kind: "file"
};
const nodes = ["first", "second"].map((id, index) => ({
  id,
  position: { x: index * 200, y: 0 },
  data: { title: "同名", body: id, attachments: index ? [attachment] : [] }
}));
const edges = [{ source: "first", target: "second" }, { source: "second", target: "first" }];
const writes = [];
const clipboard = {
  writeText: (value) => writes.push(value),
  writeBuffer: (format, buffer) => {
    assert.equal(format, process.platform === "darwin" ? "public.file-url" : "text/uri-list");
    writes.push(fileURLToPath(buffer.toString().trim()));
  }
};

try {
  await mkdir(path.join(projectPath, ".scatter"));
  const flow = buildMarkdown(nodes, edges, "first", "flow", "Test", projectPath);
  assert.ok(flow.hasCycle);
  assert.ok(flow.markdown.includes(attachment.relativePath) && flow.markdown.includes(attachment.storedPath));
  const request = { projectPath, nodeId: "first", mode: "path", markdown: flow.markdown };
  await copyMarkdown(request, clipboard);
  const firstPath = path.join(directory, "task-first.md");
  assert.deepEqual(writes, [firstPath]);
  assert.equal(await readFile(firstPath, "utf8"), flow.markdown);

  await copyMarkdown({ ...request, nodeId: "second", markdown: "other" }, clipboard);
  assert.notEqual(writes[1], firstPath);
  nodes[0].data.title = "Renamed";
  const single = buildMarkdown(nodes, edges, "first", "node", "Test", projectPath, "en");
  assert.equal(single.nodes.length, 1);
  assert.equal(single.attachments.length, 0);
  // The Windows file branch uses the real system clipboard through PowerShell.
  const mode = process.platform === "win32" ? "path" : "file";
  await copyMarkdown({ ...request, mode, markdown: single.markdown }, clipboard);
  assert.equal(writes[2], firstPath);
  assert.equal(await readFile(firstPath, "utf8"), single.markdown);
  assert.equal(await readFile(writes[1], "utf8"), "other");

  await assert.rejects(copyMarkdown({ ...request, nodeId: "../outside" }, clipboard));
  await mkdir(path.join(directory, "task-blocked.md"));
  await assert.rejects(copyMarkdown({ ...request, nodeId: "blocked" }, clipboard));
  assert.equal(writes.length, 3);
  assert.equal((await readdir(directory)).length, 3);
  console.log("PASS: Markdown copy paths, content, isolation, and failed writes");
} finally {
  await rm(projectPath, { recursive: true, force: true });
}
