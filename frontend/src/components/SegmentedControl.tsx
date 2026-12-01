import { useId, type ReactNode } from 'react'

interface SegmentedControlProps<TValue extends string> {
  legend: string
  hideLegend?: boolean
  options: readonly { value: TValue; label: string; icon?: ReactNode }[]
  value: TValue
  onChange: (value: TValue) => void
}

export function SegmentedControl<TValue extends string>({
  legend,
  hideLegend = false,
  options,
  value,
  onChange,
}: SegmentedControlProps<TValue>) {
  const name = useId()

  return (
    <fieldset className="segmented-control">
      <legend className={hideLegend ? 'visually-hidden' : 'field__label'}>{legend}</legend>
      <div className="segmented-control__track">
        {options.map(({ value: optionValue, label, icon }) => (
          <label key={optionValue} className="segmented-control__option">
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
