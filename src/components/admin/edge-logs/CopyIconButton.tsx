import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface CopyIconButtonProps {
  /** Value that gets written to the clipboard when clicked. */
  value: string;
  /** Controlled "copied" state — parent decides which button is currently showing the check icon. */
  copied: boolean;
  /** Fired with `value` when the user clicks the button. */
  onCopy: (value: string) => void;
  /** Optional accessible label for the icon-only variant. */
  ariaLabel?: string;
  /** Optional visible label shown next to the icon. */
  label?: string;
  /** Optional disabled state. */
  disabled?: boolean;
  /** Max length of the brief clipboard preview shown after copying. */
  previewMaxLength?: number;
  /** Optional className for the wrapper. */
  className?: string;
}

/**
 * Small icon button that copies a value and shows a brief preview of the
 * clipboard content when `copied` is true. Extracted so it can be
 * regression-tested without spinning up the full AdminEdgeLogs page.
 */
export function CopyIconButton({
  value,
  copied,
  onCopy,
  ariaLabel,
  label,
  disabled,
  previewMaxLength = 80,
  className,
}: CopyIconButtonProps) {
  const effectiveAriaLabel = ariaLabel ?? (label ? undefined : "복사");
  const preview =
    value.length > previewMaxLength ? value.slice(0, previewMaxLength) + "…" : value;

  return (
    <div className={cn("relative inline-flex", className)}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled}
        className={cn(
          label
            ? "h-7 gap-1 px-2 text-xs"
            : "h-6 w-6 p-0"
        )}
        aria-label={effectiveAriaLabel}
        aria-pressed={copied}
        onClick={() => onCopy(value)}
      >
        {copied ? (
          <Check className={label ? "h-3.5 w-3.5" : "h-3 w-3"} data-testid="copy-check-icon" />
        ) : (
          <Copy className={label ? "h-3.5 w-3.5" : "h-3 w-3"} data-testid="copy-copy-icon" />
        )}
        {label && (copied ? "복사됨" : label)}
      </Button>
      {copied && (
        <span
          className="absolute top-full left-1/2 z-50 mt-1 max-w-[220px] -translate-x-1/2 truncate rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow"
          data-testid="copy-preview"
          role="status"
          aria-live="polite"
        >
          {preview}
        </span>
      )}
    </div>
  );
}

export default CopyIconButton;
