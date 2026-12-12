import { useState } from 'react';

function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  placeholder,
}) {
  return (
    <div style={formStyles.fieldGroup}>
      <label htmlFor={id} style={formStyles.label}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        style={{
          ...formStyles.input,
          ...(error ? formStyles.inputError : {}),
        }}
      />
      {error && (
        <span id={`${id}-error`} role="alert" style={formStyles.errorText}>
          {error}
        </span>
      )}
    </div>
  );
}

function validateLogin(values) {
  const errors = {};
  const trimmedEmail = values.email.trim();

  if (!trimmedEmail) {
    errors.email = 'Email is required.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.password) {
    errors.password = 'Password is required.';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

export default function LoginPage({ onLoginSuccess }) {
  const [values, setValues] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    setServerError('');

    if (touched[name]) {
      const nextErrors = validateLogin(nextValues);
      setErrors((prev) => ({ ...prev, [name]: nextErrors[name] || '' }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextErrors = validateLogin(values);
    setErrors((prev) => ({ ...prev, [name]: nextErrors[name] || '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    const validationErrors = validateLogin(values);
    setErrors(validationErrors);
    setServerError('');

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      if (onLoginSuccess) {
        await onLoginSuccess(values);
      }
    } catch (err) {
      setServerError(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-labelledby="login-heading" style={formStyles.card}>
      <h1 id="login-heading" style={formStyles.heading}>
        Sign In
      </h1>

      {serverError && (
        <div role="alert" style={formStyles.bannerError}>
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="email"
          label="Email Address"
          type="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.email}
          placeholder="you@example.com"
        />

        <FormField
          id="password"
          label="Password"
          type="password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={errors.password}
          placeholder="Enter your password"
        />

        <button type="submit" disabled={submitting} style={formStyles.submitBtn}>
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>
    </section>
  );
}

const formStyles = {
  card: {
    maxWidth: '420px',
    width: '100%',
    margin: '0 auto',
    backgroundColor: '#ffffff',
    padding: '1.5rem',
    borderRadius: '10px',
    border: '1px solid #e2e8f0',
    boxSizing: 'border-box',
  },
  heading: {
    marginTop: 0,
    marginBottom: '1.25rem',
    fontSize: '1.5rem',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    marginBottom: '1rem',
  },
  label: {
    marginBottom: '0.35rem',
    fontWeight: 600,
    fontSize: '0.9rem',
  },
  input: {
    padding: '0.6rem 0.75rem',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '1rem',
    width: '100%',
    boxSizing: 'border-box',
  },
  inputError: {
    borderColor: '#dc2626',
  },
  errorText: {
    color: '#dc2626',
    fontSize: '0.82rem',
    marginTop: '0.3rem',
  },
  bannerError: {
    backgroundColor: '#fef2f2',
    color: '#991b1b',
    border: '1px solid #fecaca',
    padding: '0.65rem 0.75rem',
    borderRadius: '6px',
    marginBottom: '1rem',
    fontSize: '0.9rem',
  },
  submitBtn: {
    width: '100%',
    padding: '0.7rem',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#0f172a',
    color: '#ffffff',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
};