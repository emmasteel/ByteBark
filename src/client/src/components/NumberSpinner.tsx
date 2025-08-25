import React, { useState, useRef, useEffect } from 'react';

interface NumberSpinnerProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
  required?: boolean;
}

const NumberSpinner: React.FC<NumberSpinnerProps> = ({
  id,
  value,
  onChange,
  min = 1,
  max = 10000,
  step = 1,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
  required = false,
}) => {
  const [inputValue, setInputValue] = useState(value.toString());
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update internal state when external value changes
  useEffect(() => {
    setInputValue(value.toString());
  }, [value]);

  const clampValue = (val: number): number => {
    return Math.min(Math.max(val, min), max);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // Only call onChange if the value is a valid number
    const parsedValue = parseInt(newValue, 10);
    if (!isNaN(parsedValue)) {
      const clampedValue = clampValue(parsedValue);
      onChange(clampedValue);
    } else if (newValue === '') {
      // Allow empty input temporarily, but don't update the external value
      // The value will be restored when the input loses focus
    }
  };

  const handleInputBlur = () => {
    setIsFocused(false);
    // Restore the clamped value if input is invalid or empty
    const parsedValue = parseInt(inputValue, 10);
    if (isNaN(parsedValue) || inputValue === '') {
      setInputValue(value.toString());
    } else {
      const clampedValue = clampValue(parsedValue);
      setInputValue(clampedValue.toString());
      if (clampedValue !== value) {
        onChange(clampedValue);
      }
    }
  };

  const handleInputFocus = () => {
    setIsFocused(true);
  };

  const handleDecrement = () => {
    if (disabled) return;
    const newValue = clampValue(value - step);
    onChange(newValue);
    inputRef.current?.focus();
  };

  const handleIncrement = () => {
    if (disabled) return;
    const newValue = clampValue(value + step);
    onChange(newValue);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      handleIncrement();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      handleDecrement();
    }
  };

  return (
    <div className={`number-spinner ${disabled ? 'disabled' : ''} ${isFocused ? 'focused' : ''} ${className}`}>
      <button
        type="button"
        className="number-spinner-btn number-spinner-decrement"
        onClick={handleDecrement}
        disabled={disabled || value <= min}
        aria-label="Decrease value"
        tabIndex={-1}
      >
        <span className="number-spinner-icon">−</span>
      </button>
      
      <input
        ref={inputRef}
        type="number"
        id={id}
        className="number-spinner-input"
        value={inputValue}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        onFocus={handleInputFocus}
        onKeyDown={handleKeyDown}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
      />
      
      <button
        type="button"
        className="number-spinner-btn number-spinner-increment"
        onClick={handleIncrement}
        disabled={disabled || value >= max}
        aria-label="Increase value"
        tabIndex={-1}
      >
        <span className="number-spinner-icon">+</span>
      </button>
    </div>
  );
};

export default NumberSpinner;