import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { lstat, mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import type { MarkdownCopyRequest } from "../shared/types";

type MarkdownClipboard = Pick<Electron.Clipboard, "writeText" | "writeBuffer">;

async function copyFile(filePath: string, clipboard: MarkdownClipboard): Promise<void> {
  if (process.platform === "win32") {
    // Windows Explorer expects a native file drop list. Pass the path as data, outside the script.
    const powershell = path.join(
      process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe"
    );
    const script = `
      $ErrorActionPreference = 'Stop'
      Add-Type -AssemblyName System.Windows.Forms
      $files = New-Object System.Collections.Specialized.StringCollection
      [void]$files.Add($env:SCATTER_MARKDOWN_FILE)
      [System.Windows.Forms.Clipboard]::SetFileDropList($files)
    `;
    await promisify(execFile)(powershell, ["-NoProfile", "-NonInteractive", "-STA", "-Command", script], {
      windowsHide: true,
      timeout: 10000,
      env: { ...process.env, SCATTER_MARKDOWN_FILE: filePath }
    });
    return;
  }

  const url = pathToFileURL(filePath).href;
  if (process.platform === "darwin") {
    clipboard.writeBuffer("public.file-url", Buffer.from(url));
  } else {
    clipboard.writeBuffer("text/uri-list", Buffer.from(`${url}\r\n`));
  }
}

export async function copyMarkdown(
  { projectPath, nodeId, markdown, mode }: MarkdownCopyRequest,
  clipboard: MarkdownClipboard
): Promise<void> {
  if (
    !path.isAbsolute(projectPath) ||
    typeof nodeId !== "string" || !/^[\w-]{1,128}$/.test(nodeId) ||
    typeof markdown !== "string" || !markdown ||
    (mode !== "path" && mode !== "file")
  ) {
    throw new Error("Invalid Markdown copy request");
  }

  const scatterDir = path.join(projectPath, ".scatter");
  if (!(await lstat(scatterDir)).isDirectory()) throw new Error("Invalid Scatter directory");
  const directory = path.join(scatterDir, "markdown");
  await mkdir(directory, { recursive: true });
  if (!(await lstat(directory)).isDirectory()) throw new Error("Invalid Markdown directory");

  // Keep the same path across edits and renames. Readers should only see complete previews.
  const filePath = path.join(directory, `task-${nodeId}.md`);
  const temporaryPath = path.join(directory, `${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryPath, markdown, { encoding: "utf8", flag: "wx" });
    await rename(temporaryPath, filePath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }

  if (mode === "path") {
    clipboard.writeText(filePath);
  } else {
    await copyFile(filePath, clipboard);
  }
}
