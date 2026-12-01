import { useId, type ReactNode } from 'react'

interface SegmentedControlProps<T extends string> {
  legend: string
  hideLegend?: boolean
  options: readonly { value: T; label: string; icon?: ReactNode }[]
  value: T
  onChange: (value: T) => void
}

export function SegmentedControl<T extends string>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId()

  return (
    <fieldset className="segmented">
      <legend className={hideLegend ? 'visually-hidden' : 'field__label'}>{legend}</legend>
      <div className="segmented__track">
        {options.map(({ value: optionValue, label, icon }) => (
          <label key={optionValue} className="segmented__option">
            <input
              type="radio"
              name={name}
              value={optionValue}
              checked={optionValue === value}
              onChange={() => {
                onChange(optionValue)
              }}
            />
            {icon}
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
