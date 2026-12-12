import React, { useCallback, useRef, useState } from 'react';

// Shared, accessible form controls for the App Hub tools.

export const inputClass =
  'w-full rounded-xl border bg-black/40 px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-colors';

const borderFor = (error) => (error ? 'border-red-500/80' : 'border-gray-700');

/** Keeps raw input strings so users can type freely; reset() restores defaults. */
export function useFormState(defaults) {
  const [values, setValues] = useState(defaults);
  const setField = useCallback((name, value) => setValues((v) => ({ ...v, [name]: value })), []);
  const reset = useCallback(() => setValues(defaults), [defaults]);
  return [values, setField, reset, setValues];
}

export const FieldError = ({ id, error }) =>
  error ? (
    <p id={id} className="mt-1.5 text-sm text-red-400" role="alert">
      {error}
    </p>
  ) : null;

/** Text input for a number with optional $ prefix or % suffix. */
export const NumberField = ({ id, label, value, onChange, error, prefix, suffix, hint, placeholder, inputMode = 'decimal' }) => {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-200 mb-1.5">
        {label}
      </label>
      <div className="relative">
        {prefix && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          className={`${inputClass} ${borderFor(error)} ${prefix ? 'pl-8' : ''} ${suffix ? 'pr-10' : ''}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400" aria-hidden="true">
            {suffix}
          </span>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-400">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
};

export const TextField = ({ id, label, value, onChange, error, hint, placeholder, type = 'text', autoComplete = 'off', maxLength }) => {
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-200 mb-1.5">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={describedBy}
        className={`${inputClass} ${borderFor(error)}`}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-400">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
};

export const SelectField = ({ id, label, value, onChange, options, hint }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-200 mb-1.5">
      {label}
    </label>
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-describedby={hint ? `${id}-hint` : undefined}
      className={`${inputClass} ${borderFor(false)} appearance-none bg-[length:1rem] bg-no-repeat bg-[right_1rem_center]`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%239ca3af'%3E%3Cpath d='M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z'/%3E%3C/svg%3E\")",
      }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-gray-900">
          {o.label}
        </option>
      ))}
    </select>
    {hint && (
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-400">
        {hint}
      </p>
    )}
  </div>
);

export const RangeField = ({ id, label, value, onChange, min, max, step = 1, format = (v) => v }) => (
  <div>
    <div className="flex items-center justify-between mb-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-gray-200">
        {label}
      </label>
      <span className="text-sm font-semibold text-cyan-300" aria-hidden="true">
        {format(Number(value))}
      </span>
    </div>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-valuetext={String(format(Number(value)))}
      className="w-full accent-cyan-400 cursor-pointer"
    />
    <div className="flex justify-between text-xs text-gray-500 mt-1" aria-hidden="true">
      <span>{format(min)}</span>
      <span>{format(max)}</span>
    </div>
  </div>
);

/** Radio-group styled as segmented buttons (arrow keys move between options natively). */
export const SegmentedField = ({ name, legend, value, onChange, options }) => (
  <fieldset>
    <legend className="block text-sm font-medium text-gray-200 mb-1.5">{legend}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const id = `${name}-${o.value}`;
        const checked = value === o.value;
        return (
          <label
            key={o.value}
            htmlFor={id}
            className={`cursor-pointer select-none px-3.5 py-2 rounded-lg text-sm font-medium border transition-all focus-within:ring-2 focus-within:ring-cyan-400 ${
              checked
                ? 'bg-brand-primary border-blue-500 text-white shadow-lg shadow-blue-500/30'
                : 'bg-gray-900/80 border-gray-700 text-gray-200 hover:bg-gray-800/80'
            }`}
          >
            <input
              id={id}
              type="radio"
              name={name}
              value={o.value}
              checked={checked}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        );
      })}
    </div>
  </fieldset>
);

/** WAI-ARIA tabs with arrow-key navigation. */
export const Tabs = ({ id, label, tabs, active, onChange }) => {
  const refs = useRef({});
  const onKeyDown = (e, index) => {
    let next = null;
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = tabs.length - 1;
    if (next !== null) {
      e.preventDefault();
      onChange(tabs[next].value);
      refs.current[tabs[next].value]?.focus();
    }
  };
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
      {tabs.map((t, i) => {
        const selected = t.value === active;
        return (
          <button
            key={t.value}
            ref={(el) => {
              refs.current[t.value] = el;
            }}
            id={`${id}-tab-${t.value}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${id}-panel`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${
              selected
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/30'
                : 'bg-gray-800/70 text-gray-300 hover:text-white hover:bg-gray-700/80'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
};

export const ResetButton = ({ onClick, label = 'Reset' }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-100 px-4 py-2 rounded-lg border border-gray-700 text-sm transition-all duration-300"
  >
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v6h6M20 20v-6h-6M5.6 15a7 7 0 0011.8 2.4M18.4 9A7 7 0 006.6 6.6" />
    </svg>
    {label}
  </button>
);

/** A single result figure. */
export const Stat = ({ label, value, sub, highlight = false }) => (
  <div
    className={`rounded-xl border p-4 ${
      highlight ? 'border-cyan-500/40 bg-gradient-to-br from-blue-900/40 to-cyan-900/30' : 'border-gray-800 bg-black/30'
    }`}
  >
    <p className="text-xs uppercase tracking-wider text-gray-400">{label}</p>
    <p className={`mt-1 font-bold break-words ${highlight ? 'text-2xl md:text-3xl text-white' : 'text-xl text-gray-100'}`}>{value}</p>
    {sub && <p className="mt-1 text-xs text-gray-400">{sub}</p>}
  </div>
);

/** Panel shown in place of results when inputs are invalid. */
export const FixInputsNotice = () => (
  <div className="rounded-xl border border-yellow-600/40 bg-yellow-900/20 p-4 text-sm text-yellow-200">
    Fix the highlighted fields to see your results.
  </div>
);
