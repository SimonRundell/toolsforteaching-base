/**
 * Password input with a show/hide eye toggle on the right.
 * @license CC BY-NC-SA 4.0
 */
import { useState } from 'react';

/**
 * @param {{ id?: string, value: string, onChange: Function, required?: boolean,
 *   minLength?: number, autoFocus?: boolean, placeholder?: string }} props
 */
export default function PasswordInput({ id, value, onChange, required, minLength, autoFocus, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        required={required}
        minLength={minLength}
        autoFocus={autoFocus}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M2 2.3 3.3 1 23 20.7 21.7 22l-3.1-3.1A11.6 11.6 0 0 1 12 20.5C6.6 20.5 2.3 17 1 12a13.3 13.3 0 0 1 4-5.9L2 2.3Zm7.9 7.9 1.9 1.9a2.2 2.2 0 0 1-1.9-1.9ZM12 6.5c5.4 0 9.7 3.5 11 8.5a13.4 13.4 0 0 1-2.6 4.1l-1.4-1.4a11.3 11.3 0 0 0 2-3.2c-1.2-3.7-4.6-6.3-9-6.3-1.1 0-2.1.2-3.1.5L7.4 7.2A11.6 11.6 0 0 1 12 6.5Z"/>
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M12 4.5C6.6 4.5 2.3 8 1 12c1.3 4 5.6 7.5 11 7.5s9.7-3.5 11-7.5c-1.3-4-5.6-7.5-11-7.5Zm0 12.5a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/>
          </svg>
        )}
      </button>
    </div>
  );
}
