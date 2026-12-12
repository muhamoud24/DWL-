import { useState } from "react";
import { verifySaltedPassword } from "../utils/passwordCrypto";

const DEPARTMENTS = ["Sales", "Operations", "Finance", "Clearing"];

function LoginPage({ users, onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const matchedUser = users.find(
        (user) => user.email.toLowerCase() === normalizedEmail,
      );

      if (!matchedUser) {
        setError("Invalid email or password.");
        return;
      }

      const isValid = await verifySaltedPassword(
        password,
        matchedUser.salt,
        matchedUser.passwordHash,
      );

      if (isValid) {
        onLoginSuccess({
          ...matchedUser,
          selectedDepartment: department,
        });
      } else {
        setError("Invalid email or password.");
      }
    } catch (err) {
      setError("Error verifying credentials.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-top-strip">
        <span>(+250) 788302855 | sales@diamondwl.com</span>
        <span>
          Diamond <strong>Worldwide Logistics</strong> Operations System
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
            Global Logistic <span>Solutions</span>
          </p>
        </div>

        {error && <p className="login-error">{error}</p>}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="department">
              Department
            </label>
            <select
              id="department"
              name="department"
              className="field-input"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="field-input"
              placeholder="name@diamondwl.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="field-input"
              placeholder="Enter password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <button className="btn-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Verifying..." : "Staff Login"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default LoginPage;
