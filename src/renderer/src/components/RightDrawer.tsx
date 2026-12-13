import { Fragment, useEffect, useState, type ReactElement, type ReactNode } from "react";
import type { MarkdownCopyMode, ScatterEdge, ScatterNode } from "../../../shared/types";
import { useI18n } from "../lib/i18n";
import { childCount } from "../lib/markdown";
import type { Translate } from "../lib/translations";
import { IconButton } from "./ui/icon-button";
import { Segmented, SegmentedItem } from "./ui/segmented";
import { TooltipAnchor } from "./ui/tooltip";
import { TaskItem } from "./ui/task-item";
import { Toast, ToastViewport } from "./ui/toast";

interface RightDrawerProps {
  drawer: "tasks" | "markdown" | null;
  projectPath: string;
  nodes: ScatterNode[];
  edges: ScatterEdge[];
  selectedNodeId: string | null;
  markdown: string;
  onSelectNode: (nodeId: string) => void;
}

type MarkdownView = "source" | "preview";

function taskListEntries(nodes: ScatterNode[], edges: ScatterEdge[], t: Translate) {
  const incomingNodeIds = new Set(edges.map((edge) => edge.target));
  const outgoingNodeIds = new Set(edges.map((edge) => edge.source));

  return nodes.filter((node) => !incomingNodeIds.has(node.id)).map((node) => {
    const flow = outgoingNodeIds.has(node.id);
    const meta = flow
      ? t("drawer.flowStartMeta", { count: childCount(node.id, edges) + 1 })
      : t(node.data.body.trim() ? "drawer.edited" : "drawer.notEdited");
    return { node, flow, meta };
  });
}

function inlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function isTableLine(line: string): boolean {
  return line.trim().startsWith("|") && line.trim().endsWith("|");
}

function isTableDivider(line: string): boolean {
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(line.trim());
}

function tableCells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
}

function MarkdownPreview({ markdown }: { markdown: string }): ReactElement {
  const blocks: ReactElement[] = [];
  const lines = markdown.split(/\r?\n/);
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push(
        <pre className="markdown-preview-code" key={`code-${index}`}>
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    if (isTableLine(line) && index + 1 < lines.length && isTableDivider(lines[index + 1])) {
      const headers = tableCells(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && isTableLine(lines[index])) {
        rows.push(tableCells(lines[index]));
        index += 1;
      }
      blocks.push(
        <table className="markdown-preview-table" key={`table-${index}`}>
          <thead>
            <tr>
              {headers.map((cell, cellIndex) => (
                <th key={cellIndex}>{inlineMarkdown(cell)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {headers.map((_, cellIndex) => (
                  <td key={cellIndex}>{inlineMarkdown(row[cellIndex] || "")}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
      continue;
    }

    if (/^#{1,6}\s+/.test(trimmed)) {
      const level = trimmed.match(/^#+/)?.[0].length || 1;
      const content = trimmed.replace(/^#{1,6}\s+/, "");
      const Heading = `h${Math.min(level, 4)}` as "h1" | "h2" | "h3" | "h4";
      blocks.push(<Heading key={`heading-${index}`}>{inlineMarkdown(content)}</Heading>);
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, ""));
        index += 1;
      }
      blocks.push(
        <ul key={`list-${index}`}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{inlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    const paragraphLines = [trimmed];
    index += 1;
    while (index < lines.length) {
      const next = lines[index].trim();
      if (!next || /^#{1,6}\s+/.test(next) || /^[-*]\s+/.test(next) || next.startsWith("```") || isTableLine(next)) break;
      paragraphLines.push(next);
      index += 1;
    }
    blocks.push(<p key={`p-${index}`}>{inlineMarkdown(paragraphLines.join(" "))}</p>);
  }

  return <div className="markdown-preview">{blocks}</div>;
}

const copyActions = [
  { mode: "path", icon: "link", label: "drawer.copyPath", success: "drawer.copiedPath" },
  { mode: "file", icon: "copy", label: "drawer.copyFile", success: "drawer.copiedFile" }
] as const;

function MarkdownActions({
  projectPath,
  selectedNodeId,
  markdown
}: Pick<RightDrawerProps, "projectPath" | "selectedNodeId" | "markdown">): ReactElement {
  const { t } = useI18n();
  const [status, setStatus] = useState<MarkdownCopyMode | "pending" | "error" | null>(null);
  const copied = copyActions.find((action) => action.mode === status);

  useEffect(() => {
    if (!status || status === "pending") return;
    const timer = window.setTimeout(() => setStatus(null), 1800);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy(mode: MarkdownCopyMode): Promise<void> {
    if (!selectedNodeId || !markdown || status === "pending") return;
    setStatus("pending");
    try {
      await window.scatter.copyMarkdown({ projectPath, nodeId: selectedNodeId, markdown, mode });
      setStatus(mode);
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="markdown-actions">
      {copyActions.map((action) => {
        const label = t(copied === action ? action.success : action.label);
        return (
          <TooltipAnchor key={action.mode} label={label} side="bottom" align="end">
            <IconButton
              className="topbar-icon-button"
              filled={false}
              icon={copied === action ? "check-md" : action.icon}
              size="md"
              aria-label={label}
              disabled={!selectedNodeId || !markdown || status === "pending"}
              onClick={() => void copy(action.mode)}
            />
          </TooltipAnchor>
        );
      })}
      {copied || status === "error" ? (
        <ToastViewport>
          <Toast
            tone={copied ? "positive" : "negative"}
            message={t(copied ? copied.success : "drawer.copyFailed")}
            onClose={() => setStatus(null)}
          />
        </ToastViewport>
      ) : null}
    </div>
  );
}

export function RightDrawer({
  drawer,
  projectPath,
  nodes,
  edges,
  selectedNodeId,
  markdown,
  onSelectNode
}: RightDrawerProps): ReactElement {
  const { t } = useI18n();
  const [markdownView, setMarkdownView] = useState<MarkdownView>("source");
  const [renderedDrawer, setRenderedDrawer] = useState<Exclude<RightDrawerProps["drawer"], null>>("tasks");

  useEffect(() => {
    if (drawer) setRenderedDrawer(drawer);
  }, [drawer]);

  const isOpen = drawer !== null;
  const taskEntries = taskListEntries(nodes, edges, t);

  return (
    <aside
      className={`right-drawer is-${renderedDrawer} ${isOpen ? "is-open" : "is-collapsed"}`}
      aria-hidden={!isOpen}
      aria-label={renderedDrawer === "tasks" ? t("drawer.tasks") : t("drawer.markdown")}
      inert={!isOpen}
    >
      {renderedDrawer === "tasks" ? (
        <div className="task-sidebar">
          <p className="right-sidebar-title">{t("drawer.tasks")}</p>
          <div className="task-list">
            {taskEntries.length === 0 ? (
              <p className="empty-copy">{t("drawer.noTasks")}</p>
            ) : (
              taskEntries.map(({ node, flow, meta }) => (
                <TaskItem
                  key={node.id}
                  className={node.id === selectedNodeId ? "is-active" : undefined}
                  flow={flow}
                  meta={meta}
                  taskName={node.data.title || t("drawer.unnamedTask")}
                  onClick={() => onSelectNode(node.id)}
                />
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="markdown-pane">
          <div className="markdown-sidebar-heading">
            <Segmented aria-label={t("drawer.previewMode")}>
              <SegmentedItem
                icon="marker-code"
                selected={markdownView === "source"}
                aria-label={t("drawer.markdownSource")}
                onClick={() => setMarkdownView("source")}
              />
              <SegmentedItem
                icon="notebook-narrow"
                selected={markdownView === "preview"}
                aria-label={t("drawer.markdownPreview")}
                onClick={() => setMarkdownView("preview")}
              />
            </Segmented>
            <MarkdownActions
              key={`${projectPath}:${selectedNodeId}`}
              projectPath={projectPath}
              selectedNodeId={selectedNodeId}
              markdown={markdown}
            />
          </div>
          {markdownView === "source" ? (
            <pre className="markdown-source">{markdown || t("drawer.markdownPlaceholder")}</pre>
          ) : markdown ? (
            <MarkdownPreview markdown={markdown} />
          ) : (
            <div className="markdown-preview">
              <p>{t("drawer.markdownPlaceholder")}</p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
