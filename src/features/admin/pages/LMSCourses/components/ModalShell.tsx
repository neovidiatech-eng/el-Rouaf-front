import { X } from "lucide-react";
import { useTx } from "../courseUtils";

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** When set, renders a form footer with cancel/submit buttons. */
  onSubmit?: () => void;
  submitLabel?: string;
  isSaving?: boolean;
  size?: "md" | "lg";
}

export default function ModalShell({ title, onClose, children, onSubmit, submitLabel, isSaving, size = "md" }: Props) {
  const { tx, isAr } = useTx();

  return (
    <div className="fixed inset-0 !mt-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`bg-white rounded-2xl shadow-2xl w-full ${size === "lg" ? "max-w-3xl" : "max-w-lg"} max-h-[90vh] overflow-y-auto no-scrollbar`}
        dir={isAr ? "rtl" : "ltr"}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 bg-[var(--color-primary)] px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-white">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl transition-colors">
            <X className="w-5 h-5 text-white/80" />
          </button>
        </div>
        {onSubmit ? (
          <form
            className="p-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            {children}
            <div className="flex gap-3 pt-4 border-t border-gray-100">
              <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">
                {tx("إلغاء", "Cancel")}
              </button>
              <button type="submit" disabled={isSaving} className="flex-1 px-4 py-2.5 btn-primary text-white rounded-xl text-sm font-medium disabled:opacity-60">
                {isSaving ? tx("جاري الحفظ...", "Saving...") : submitLabel ?? tx("حفظ", "Save")}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-6">{children}</div>
        )}
      </div>
    </div>
  );
}

export const FieldLabel = ({ children, required }: { children: React.ReactNode; required?: boolean }) => (
  <label className="block text-sm font-medium text-gray-700 mb-1 text-start">
    {children} {required && <span className="text-red-500">*</span>}
  </label>
);

export const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-red-500 text-xs mt-1 text-start">{message}</p> : null;
