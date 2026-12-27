import { useId } from "react";
import { FEEDBACK_MAX_LENGTH } from "@/lib/feedback/fields";

interface ContentFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Ô nhập ý kiến kèm số ký tự đã dùng. */
export function ContentField({ value, onChange }: ContentFieldProps) {
  const id = useId();
  const countId = `${id}-count`;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-medium">
        Ý kiến
      </label>
      <textarea
        id={id}
        className="control h-auto min-h-36 py-2"
        rows={6}
        maxLength={FEEDBACK_MAX_LENGTH}
        aria-describedby={countId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={countId} className="text-right text-muted">
        {value.length}/{FEEDBACK_MAX_LENGTH} ký tự
      </p>
    </div>
  );
}
