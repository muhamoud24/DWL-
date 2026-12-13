import { useState } from "react";
import {
  createPasswordVerifier,
  derivePasswordHash,
} from "../data/authUsers";
import { bootstrapAdmin, getLoginChallenge, login } from "../services/appApi";

function LoginPage({ appStatus, onLoginSuccess }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState(appStatus.googleEmail || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isBootstrap = !appStatus.adminExists;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      if (email.trim().toLowerCase() !== appStatus.googleEmail.toLowerCase()) {
        throw new Error(
          "Use the same Google account that is authorized to access this company Drive.",
        );
      }

      let authResult;
      if (isBootstrap) {
        if (password !== confirmPassword) {
          throw new Error("The passwords do not match.");
        }
        const passwordVerifier = await createPasswordVerifier(password);
        authResult = await bootstrapAdmin({
          name,
          email: appStatus.googleEmail,
          bootstrapSecret,
          ...passwordVerifier,
        });
      } else {
        const challenge = await getLoginChallenge(email.trim());
        const passwordHash = await derivePasswordHash(password, challenge.salt);
        authResult = await login(email.trim(), passwordHash);
      }
      onLoginSuccess(authResult);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not authenticate. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-top-strip">
        <span>
          DIAM<span className="brand-main-accent">O</span>ND{" "}
          <strong>Worldwide Logistics</strong> Operations System
        </span>
      </div>

      <section className="login-card">
        <div className="login-brand-header">
          <div className="login-brand-pill">
            <div className="brand-wordmark brand-wordmark--login">
              <span className="brand-main">
                DIAM<span className="brand-main-accent">O</span>ND
              </span>
              <span className="brand-sub">Worldwide Logistics</span>
            </div>
          </div>
          <h1 className="login-company-name">Diamond Worldwide Logistics</h1>
          <p className="login-tagline">
            {isBootstrap
              ? "Secure first-time administrator setup"
              : "Sign in with your company Google account"}
          </p>
        </div>

        {isBootstrap && (
          <p className="scope-alert">
            No administrator exists yet. The first administrator is created
            using the one-time deployment secret.
          </p>
        )}

        {error && <p className="login-error" role="alert">{error}</p>}

        <form className="login-form" onSubmit={handleSubmit}>
          {isBootstrap && (
            <div className="field-group">
              <label className="field-label" htmlFor="admin-name">
                Administrator name
              </label>
              <input
                id="admin-name"
                className="field-input"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="email">
              Authorized Google account
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="field-input"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <small className="google-account-hint">
              Drive access authorized as: {appStatus.googleEmail || "Google account unavailable"}
            </small>
          </div>

          {isBootstrap && (
            <div className="field-group">
              <label className="field-label" htmlFor="bootstrap-secret">
                One-time setup secret
              </label>
              <input
                id="bootstrap-secret"
                className="field-input"
                type="password"
                autoComplete="off"
                value={bootstrapSecret}
                onChange={(event) => setBootstrapSecret(event.target.value)}
                required
              />
            </div>
          )}

          <div className="field-group">
            <label className="field-label" htmlFor="password">
              {isBootstrap ? "Create administrator password" : "Password"}
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="field-input"
              autoComplete={isBootstrap ? "new-password" : "current-password"}
              minLength={12}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {isBootstrap && (
            <div className="field-group">
              <label className="field-label" htmlFor="confirm-password">
                Confirm password
              </label>
              <input
                id="confirm-password"
                type="password"
                className="field-input"
                autoComplete="new-password"
                minLength={12}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
          )}

          <button className="btn-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Connecting..."
              : isBootstrap
                ? "Create Administrator"
                : "Staff Login"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default LoginPage;
