export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  ariaLabel?: string;
}

interface SegmentedFieldBaseProps<T extends string | number> {
  options: readonly SegmentedOption<T>[];
  ariaLabel: string;
  className?: string;
}

export interface SegmentedFieldSingleProps<T extends string | number>
  extends SegmentedFieldBaseProps<T> {
  multiple?: false;
  value: T;
  onChange: (value: T) => void;
}

export interface SegmentedFieldMultiProps<T extends string | number>
  extends SegmentedFieldBaseProps<T> {
  multiple: true;
  value: readonly T[];
  onToggle: (value: T) => void;
}

export type SegmentedFieldProps<T extends string | number> =
  | SegmentedFieldSingleProps<T>
  | SegmentedFieldMultiProps<T>;

/**
 * Kontrol tab tersambung untuk pilihan tunggal (radiogroup) maupun jamak (group).
 */
export function SegmentedField<T extends string | number>(
  props: SegmentedFieldProps<T>,
) {
  const { options, ariaLabel, className } = props;
  const isMulti = props.multiple === true;

  return (
    <div
      className={className ? `sw-segmented ${className}` : 'sw-segmented'}
      role={isMulti ? 'group' : 'radiogroup'}
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const selected = isMulti
          ? props.value.includes(opt.value)
          : props.value === opt.value;

        return (
          <button
            key={String(opt.value)}
            type="button"
            className={`sw-segmented-item${selected ? ' is-selected' : ''}`}
            role={isMulti ? undefined : 'radio'}
            aria-checked={isMulti ? undefined : selected}
            aria-pressed={isMulti ? selected : undefined}
            aria-label={opt.ariaLabel}
            onClick={() => {
              if (isMulti) {
                props.onToggle(opt.value);
              } else {
                props.onChange(opt.value);
              }
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedField;
