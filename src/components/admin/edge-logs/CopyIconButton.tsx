import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CopyIconButtonProps {
  /** Value that gets written to the clipboard when clicked. */
  value: string;
  /** Controlled "copied" state — parent decides which button is currently showing the check icon. */
  copied: boolean;
  /** Fired with `value` when the user clicks the button. */
  onCopy: (value: string) => void;
  /** Optional accessible label; defaults to a generic Korean label. */
  ariaLabel?: string;
}

/**
 * Small icon button that shows a copy icon and flips to a check when `copied`
 * is true. Extracted so it can be regression-tested without spinning up the
 * full AdminEdgeLogs page.
 */
export function CopyIconButton({
  value,
  copied,
  onCopy,
  ariaLabel = "복사",
}: CopyIconButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-6 w-6 p-0"
      aria-label={ariaLabel}
      aria-pressed={copied}
      onClick={() => onCopy(value)}
    >
      {copied ? (
        <Check className="h-3 w-3" data-testid="copy-check-icon" />
      ) : (
        <Copy className="h-3 w-3" data-testid="copy-copy-icon" />
      )}
    </Button>
  );
}

export default CopyIconButton;