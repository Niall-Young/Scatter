import type { ButtonHTMLAttributes, ReactElement } from "react";
import { useI18n } from "../../lib/i18n";
import { cn } from "../../lib/utils";
import { Icon } from "./icon";
import { TooltipAnchor } from "./tooltip";

interface TaskItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  flow?: boolean;
  meta: string;
  taskName: string;
}

export function TaskItem({
  className,
  flow = false,
  meta,
  taskName,
  type = "button",
  ...props
}: TaskItemProps): ReactElement {
  const { t } = useI18n();

  return (
    <button className={cn("kit-task-item", className)} type={type} {...props}>
      <span className="kit-task-item-leading">
        <Icon name={flow ? "add-sources" : "connect-apps"} size={16} />
      </span>
      <span className="kit-task-item-content">
        <span className="kit-task-item-name">{taskName}</span>
        <span className="kit-task-item-meta">{meta}</span>
      </span>
      <span className="kit-task-item-actions">
        <TooltipAnchor label={t("canvas.fit")} align="end">
          <span className="kit-task-item-action">
            <Icon name="map-pin" size={16} />
          </span>
        </TooltipAnchor>
      </span>
    </button>
  );
}
