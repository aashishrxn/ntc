import React, { useState } from 'react';

export default function LoginScreen({ courseName, lastUser, onLogin, theme, onToggleTheme }) {
  const [email, setEmail] = useState(lastUser?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('कृपया इमेल र पासवर्ड दुवै भर्नुहोस्।');
      return;
    }

    onLogin({
      name: trimmedEmail.includes('@') ? trimmedEmail.split('@')[0] : trimmedEmail,
      email: trimmedEmail,
      loggedInAt: new Date().toISOString(),
    });
  }

  return (
    <div className="login-page">
      <div className="login-theme-corner">
        <button
          className="icon-btn"
          type="button"
          onClick={onToggleTheme}
          aria-label="थिम परिवर्तन गर्नुहोस्"
          title="Dark / Light Mode"
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>
      </div>

      <div className="card login-card">
        <div className="login-header">
          <div className="brand-badge">NTC तह ४</div>
          <h1 className="login-title">{courseName}</h1>
          <p className="login-subtitle">
            {lastUser
              ? 'तपाईं लगआउट हुनुभएको छ। पुनः लगइन (Sign In) गर्नुहोस्।'
              : 'कक्षा तालिका र अध्ययन सामग्री हेर्न साइन इन (Sign In) गर्नुहोस्।'}
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="filter-group">
            <label htmlFor="login-email">इमेल (Email)</label>
            <input
              id="login-email"
              className="text-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              autoFocus
              required
            />
          </div>

          <div className="filter-group">
            <label htmlFor="login-password">पासवर्ड (Password)</label>
            <input
              id="login-password"
              className="text-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <div className="login-error">{error}</div>}

          <button className="btn-primary login-submit-btn" type="submit">
            साइन इन गर्नुहोस् (Sign In)
          </button>
        </form>
      </div>
    </div>
  );
}
