import { useId, type ReactNode } from "react";

interface Props {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children(props: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }): ReactNode;
}

export function Field({ label, error, hint, optional, className = "", children }: Props) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-semibold">
        {label} {optional && <span className="font-normal text-cafe">(opcional)</span>}
      </label>
      {children({ id, ...(error ? { "aria-invalid": true as const } : {}), ...(note ? { "aria-describedby": `${id}-n` } : {}) })}
      {note && <p id={`${id}-n`} className={`mt-1.5 text-sm ${error ? "font-medium text-erro" : "text-cafe"}`}>{note}</p>}
    </div>
  );
}
