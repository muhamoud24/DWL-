import { useState } from "react";
import {
  createPasswordVerifier,
  derivePasswordHash,
} from "../data/authUsers";
import {
  bootstrapAdmin,
  completeAdminPasswordReset,
  getLoginChallenge,
  login,
  requestAdminPasswordReset,
} from "../services/appApi";

function LoginPage({ appStatus, onLoginSuccess, notice }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState(appStatus.googleEmail || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [error, setError] = useState("");
  const [recoveryError, setRecoveryError] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState("request");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecoverySubmitting, setIsRecoverySubmitting] = useState(false);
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

  async function handleRequestRecoveryCode(event) {
    event.preventDefault();
    setRecoveryError("");
    setRecoveryMessage("");
    setIsRecoverySubmitting(true);
    try {
      await requestAdminPasswordReset(appStatus.googleEmail);
      setRecoveryStep("verify");
      setRecoveryMessage(
        "If this Google account is the registered administrator, a six-digit verification code has been emailed to it. Check your inbox and spam folder.",
      );
    } catch (requestError) {
      setRecoveryError(
        requestError instanceof Error
          ? requestError.message
          : "Could not request a verification code.",
      );
    } finally {
      setIsRecoverySubmitting(false);
    }
  }

  async function handleCompleteRecovery(event) {
    event.preventDefault();
    setRecoveryError("");
    setRecoveryMessage("");
    if (newPassword !== confirmNewPassword) {
      setRecoveryError("The passwords do not match.");
      return;
    }
    setIsRecoverySubmitting(true);
    try {
      const passwordVerifier = await createPasswordVerifier(newPassword);
      await completeAdminPasswordReset(
        appStatus.googleEmail,
        recoveryCode,
        passwordVerifier,
      );
      setShowRecovery(false);
      setRecoveryStep("request");
      setRecoveryCode("");
      setNewPassword("");
      setConfirmNewPassword("");
      setRecoveryMessage("Administrator password updated. Sign in with the new password.");
    } catch (resetError) {
      setRecoveryError(
        resetError instanceof Error
          ? resetError.message
          : "Could not reset the administrator password.",
      );
    } finally {
      setIsRecoverySubmitting(false);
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

        {notice && <p className="form-success" role="status">{notice}</p>}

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

        {!isBootstrap && (
          <div className="admin-recovery">
            {!showRecovery ? (
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setShowRecovery(true);
                  setRecoveryError("");
                  setRecoveryMessage("");
                  setRecoveryStep("request");
                }}
              >
                Forgot administrator password?
              </button>
            ) : recoveryStep === "request" ? (
              <form className="login-form" onSubmit={handleRequestRecoveryCode}>
                <h2>Administrator password recovery</h2>
                <p className="setup-help">
                  A verification code is sent to the authorized Google account.
                  Staff accounts cannot use this recovery flow.
                </p>
                {recoveryError && <p className="login-error" role="alert">{recoveryError}</p>}
                <button className="btn-primary" type="submit" disabled={isRecoverySubmitting}>
                  {isRecoverySubmitting ? "Sending code..." : "Email verification code"}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowRecovery(false)}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <form className="login-form" onSubmit={handleCompleteRecovery}>
                <h2>Verify and reset password</h2>
                {recoveryMessage && <p className="form-success" role="status">{recoveryMessage}</p>}
                {recoveryError && <p className="login-error" role="alert">{recoveryError}</p>}
                <div className="field-group">
                  <label className="field-label" htmlFor="admin-recovery-code">
                    Six-digit verification code
                  </label>
                  <input
                    id="admin-recovery-code"
                    className="field-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={recoveryCode}
                    onChange={(event) => setRecoveryCode(event.target.value)}
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="admin-new-password">New password</label>
                  <input
                    id="admin-new-password"
                    className="field-input"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    required
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="admin-confirm-new-password">
                    Confirm new password
                  </label>
                  <input
                    id="admin-confirm-new-password"
                    className="field-input"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    value={confirmNewPassword}
                    onChange={(event) => setConfirmNewPassword(event.target.value)}
                    required
                  />
                </div>
                <button className="btn-primary" type="submit" disabled={isRecoverySubmitting}>
                  {isRecoverySubmitting ? "Updating password..." : "Reset administrator password"}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowRecovery(false)}
                >
                  Cancel
                </button>
              </form>
            )}
          </div>
        )}
        {recoveryMessage && !showRecovery && (
          <p className="form-success" role="status">{recoveryMessage}</p>
        )}
      </section>
    </div>
  );
}

export default LoginPage;
