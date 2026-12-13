import { useEffect, useState } from "react";
import { DEPARTMENTS } from "../../config/permissionsAndSchema";
import { createPasswordVerifier, derivePasswordHash } from "../../data/authUsers";
import {
  adminCreateUser,
  adminResetPassword,
  adminSetUserActive,
  adminSetUserDepartment,
  adminTransferAdmin,
  getLoginChallenge,
  listUsers,
} from "../../services/appApi";

function AdminUserManagement({ onHandoverComplete }) {
  const [users, setUsers] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [resetPassword, setResetPassword] = useState("");
  const [confirmResetPassword, setConfirmResetPassword] = useState("");
  const [successorEmail, setSuccessorEmail] = useState("");
  const [currentAdminPassword, setCurrentAdminPassword] = useState("");
  const [confirmHandover, setConfirmHandover] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const activeAdmin = users.find((user) => user.role === "Admin" && user.active);
  const eligibleSuccessors = users.filter((user) => user.role !== "Admin" && user.active);

  async function refreshUsers() {
    setUsers(await listUsers());
  }

  useEffect(() => {
    let active = true;
    listUsers()
      .then((loadedUsers) => {
        if (active) setUsers(loadedUsers);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Could not load user accounts.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const verifier = await createPasswordVerifier(password);
      await adminCreateUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        department,
        ...verifier,
      });
      setName("");
      setEmail("");
      setPassword("");
      setConfirmPassword("");
      setMessage(`Login created for ${email.trim().toLowerCase()}.`);
      await refreshUsers();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the account.");
    } finally {
      setBusy(false);
    }
  }

  async function handleReset(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (resetPassword !== confirmResetPassword) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const verifier = await createPasswordVerifier(resetPassword);
      await adminResetPassword(resetEmail, verifier);
      setMessage(`Password reset for ${resetEmail}.`);
      setResetEmail("");
      setResetPassword("");
      setConfirmResetPassword("");
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Could not reset the password.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDepartmentChange(userEmail, nextDepartment) {
    setError("");
    try {
      await adminSetUserDepartment(userEmail, nextDepartment);
      setMessage(`Department access updated for ${userEmail}.`);
      await refreshUsers();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not change department access.");
    }
  }

  async function handleActiveChange(user) {
    setError("");
    try {
      await adminSetUserActive(user.email, !user.active);
      setMessage(`${user.email} ${user.active ? "deactivated" : "activated"}.`);
      await refreshUsers();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Could not update the account.");
    }
  }

  async function handleAdminHandover(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!activeAdmin || !successorEmail) {
      setError("Select an active staff account to become the new administrator.");
      return;
    }

    setBusy(true);
    let transferred = false;
    try {
      const challenge = await getLoginChallenge(activeAdmin.email);
      const passwordHash = await derivePasswordHash(currentAdminPassword, challenge.salt);
      await adminTransferAdmin(successorEmail, passwordHash);
      setMessage(`Administrator access transferred to ${successorEmail}. Your account is deactivated.`);
      setCurrentAdminPassword("");
      transferred = true;
    } catch (transferError) {
      setError(
        transferError instanceof Error
          ? transferError.message
          : "Could not transfer administrator access.",
      );
    } finally {
      setBusy(false);
    }

    if (transferred) onHandoverComplete();
  }

  return (
    <div className="admin-management">
      <p className="scope-alert">
        Only administrators can create staff credentials, reset passwords, or
        change department access. Staff sign in with their own authorized
        company Google account.
      </p>

      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="login-error" role="alert">{error}</p>}

      <div className="admin-management-grid">
        <form className="admin-form-card" onSubmit={handleCreate}>
          <h3>Create staff login</h3>
          <label className="field-label" htmlFor="staff-name">Full name</label>
          <input id="staff-name" className="field-input" value={name} onChange={(event) => setName(event.target.value)} required />
          <label className="field-label" htmlFor="staff-email">Company Google email</label>
          <input id="staff-email" className="field-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label className="field-label" htmlFor="staff-department">Department</label>
          <select id="staff-department" className="field-input" value={department} onChange={(event) => setDepartment(event.target.value)}>
            {DEPARTMENTS.map((value) => <option key={value}>{value}</option>)}
          </select>
          <label className="field-label" htmlFor="staff-password">Temporary password (12+ characters)</label>
          <input id="staff-password" className="field-input" type="password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} required />
          <label className="field-label" htmlFor="staff-password-confirm">Confirm password</label>
          <input id="staff-password-confirm" className="field-input" type="password" minLength={12} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
          <button className="btn-primary" type="submit" disabled={busy}>Create login</button>
        </form>

        <form className="admin-form-card" onSubmit={handleReset}>
          <h3>Reset staff password</h3>
          <label className="field-label" htmlFor="reset-email">Staff email</label>
          <select id="reset-email" className="field-input" value={resetEmail} onChange={(event) => setResetEmail(event.target.value)} required>
            <option value="">Select a staff account</option>
            {users.filter((user) => user.role !== "Admin").map((user) => (
              <option key={user.email} value={user.email}>{user.name} — {user.email}</option>
            ))}
          </select>
          <label className="field-label" htmlFor="reset-password">New password (12+ characters)</label>
          <input id="reset-password" className="field-input" type="password" minLength={12} value={resetPassword} onChange={(event) => setResetPassword(event.target.value)} required />
          <label className="field-label" htmlFor="reset-password-confirm">Confirm new password</label>
          <input id="reset-password-confirm" className="field-input" type="password" minLength={12} value={confirmResetPassword} onChange={(event) => setConfirmResetPassword(event.target.value)} required />
          <button className="btn-primary" type="submit" disabled={busy}>Reset password</button>
        </form>
      </div>

      <div className="admin-management-grid">
        <form className="admin-form-card" onSubmit={handleAdminHandover}>
          <h3>Transfer administrator access</h3>
          <p className="scope-alert">
            Select an active staff account and confirm with your current password.
            The selected account becomes the Admin; your account is deactivated immediately.
            This does not transfer ownership of the Apps Script project.
          </p>
          <label className="field-label" htmlFor="admin-successor">New administrator</label>
          <select
            id="admin-successor"
            className="field-input"
            value={successorEmail}
            onChange={(event) => setSuccessorEmail(event.target.value)}
            required
            disabled={!eligibleSuccessors.length || busy}
          >
            <option value="">Select an active staff account</option>
            {eligibleSuccessors.map((user) => (
              <option key={user.email} value={user.email}>{user.name} — {user.email}</option>
            ))}
          </select>
          {!eligibleSuccessors.length && (
            <p className="setup-help">Create and activate the successor’s staff account before transferring.</p>
          )}
          <label className="field-label" htmlFor="current-admin-password">Current administrator password</label>
          <input
            id="current-admin-password"
            className="field-input"
            type="password"
            autoComplete="current-password"
            value={currentAdminPassword}
            onChange={(event) => setCurrentAdminPassword(event.target.value)}
            required
            disabled={busy}
          />
          <label className="field-label" style={{ display: "flex", alignItems: "flex-start", gap: "8px" }}>
            <input
              type="checkbox"
              checked={confirmHandover}
              onChange={(event) => setConfirmHandover(event.target.checked)}
              required
              disabled={busy}
            />
            <span>I confirm that the outgoing Admin account will be deactivated.</span>
          </label>
          <button
            className="btn-primary"
            type="submit"
            disabled={busy || !activeAdmin || !eligibleSuccessors.length || !confirmHandover}
          >
            {busy ? "Transferring access..." : "Transfer administrator access"}
          </button>
        </form>
      </div>

      <h3>Staff access</h3>
      <div className="responsive-table">
        <table className="data-table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Department access</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.email}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>
                  {user.role === "Admin" ? "All departments (Admin)" : (
                    <select
                      aria-label={`Department access for ${user.email}`}
                      value={user.department}
                      disabled={!user.active}
                      onChange={(event) => handleDepartmentChange(user.email, event.target.value)}
                    >
                      {DEPARTMENTS.map((value) => <option key={value}>{value}</option>)}
                    </select>
                  )}
                </td>
                <td>{user.active ? "Active" : "Inactive"}</td>
                <td>
                  {user.role !== "Admin" && (
                    <button className="secondary-button" type="button" onClick={() => handleActiveChange(user)}>
                      {user.active ? "Revoke access" : "Restore access"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={5}>No staff accounts created yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminUserManagement;
