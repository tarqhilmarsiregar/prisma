import { AlertCircle, CheckCircle2 } from "lucide-react";

/**
 * Displays accessible status or error feedback alerts for Admin actions.
 */
export function AdminStatusBanner({
  feedback,
  errorMsg,
}: {
  feedback: string | null;
  errorMsg: string | null;
}) {
  return (
    <>
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-950"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}
    </>
  );
}
