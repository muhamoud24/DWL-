import { useEffect, useState } from "react";
import {
  createDocumentationScope,
  listDocumentationScopes,
  listDriveFiles,
  listDriveFolders,
  resolveDocumentationFolder,
  uploadShipmentDocument,
} from "../../services/appApi";
import { getRequiredDocsForScope } from "../../config/permissionsAndSchema";

function DocumentationVault({ currentUser }) {
  const [scopes, setScopes] = useState([]);
  const [selectedScope, setSelectedScope] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [fileFolders, setFileFolders] = useState([]);
  const [selectedFileNo, setSelectedFileNo] = useState("");
  const [activeFolder, setActiveFolder] = useState(null);
  const [driveFiles, setDriveFiles] = useState([]);
  const [docType, setDocType] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [updatingFile, setUpdatingFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [previewFile, setPreviewFile] = useState(null);
  const [newScopeName, setNewScopeName] = useState("");
  const [creatingScope, setCreatingScope] = useState(false);
  const canCreateScope = currentUser?.role === "Admin" ||
    (currentUser?.selectedDepartment || currentUser?.department) === "Operations";

  useEffect(() => {
    listDocumentationScopes()
      .then(async (availableScopes) => {
        setScopes(availableScopes);
        if (availableScopes.length) {
          setSelectedScope(availableScopes[0]);
          setCustomers(await listDriveFolders(availableScopes[0].id));
        }
      })
      .catch((loadError) => {
        setError(loadError instanceof Error ? loadError.message : "Could not load Drive folders.");
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleScopeChange(scope) {
    setSelectedScope(scope);
    setSelectedCustomer("");
    setFileFolders([]);
    setSelectedFileNo("");
    setActiveFolder(null);
    setDriveFiles([]);
    setError("");
    try {
      setCustomers(await listDriveFolders(scope.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load client folders.");
    }
  }

  async function handleCreateScope(event) {
    event.preventDefault();
    setError("");
    setStatusMsg("");
    setCreatingScope(true);
    try {
      const created = await createDocumentationScope(newScopeName);
      const availableScopes = await listDocumentationScopes();
      setScopes(availableScopes);
      const selected = availableScopes.find((scope) => scope.id === created.id) || created;
      setSelectedScope(selected);
      setCustomers(await listDriveFolders(selected.id));
      setSelectedCustomer("");
      setFileFolders([]);
      setSelectedFileNo("");
      setActiveFolder(null);
      setDriveFiles([]);
      setNewScopeName("");
      setStatusMsg(`Scope folder "${selected.name}" is ready. It uses the default document checklist.`);
    } catch (scopeError) {
      setError(scopeError instanceof Error ? scopeError.message : "Could not create the scope folder.");
    } finally {
      setCreatingScope(false);
    }
  }

  async function handleCustomerChange(customerName) {
    setSelectedCustomer(customerName);
    setSelectedFileNo("");
    setActiveFolder(null);
    setDriveFiles([]);
    setError("");
    const folder = customers.find((item) => item.name === customerName);
    if (!folder) {
      setFileFolders([]);
      return;
    }
    try {
      setFileFolders(await listDriveFolders(folder.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load shipment folders.");
    }
  }

  async function openShipmentFolder() {
    setError("");
    setStatusMsg("");
    if (!selectedScope || !selectedCustomer.trim() || !selectedFileNo.trim()) {
      setError("Choose a scope, client, and File No first.");
      return;
    }
    setLoading(true);
    try {
      const folder = await resolveDocumentationFolder(
        selectedScope.name,
        selectedCustomer.trim(),
        selectedFileNo.trim(),
      );
      setActiveFolder(folder);
      setDriveFiles(await listDriveFiles(folder.id));
    } catch (folderError) {
      setError(folderError instanceof Error ? folderError.message : "Could not open the shipment folder.");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setStatusMsg("");
    if (!activeFolder || !uploadFile || !docType.trim()) {
      setError("Open a shipment folder, choose a document type, and select a file.");
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error("Could not read the selected file."));
        reader.readAsDataURL(uploadFile);
      });
      const files = await uploadShipmentDocument({
        scope: selectedScope.name,
        customerName: selectedCustomer.trim(),
        fileNo: selectedFileNo.trim(),
        docType: docType.trim(),
        fileName: uploadFile.name,
        mimeType: uploadFile.type,
        base64Data,
        existingDriveFileId: updatingFile?.id || "",
        uploadedBy: currentUser?.email || "",
      });
      setDriveFiles(files);
      setStatusMsg(
        `${updatingFile ? "Updated" : "Attached"} "${docType}" in Google Drive: ${activeFolder.path}`,
      );
      setDocType("");
      setUploadFile(null);
      setUpdatingFile(null);
      form.reset();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The Google Drive upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function beginUpdate(file) {
    setUpdatingFile(file);
    setDocType(file.docType || "");
    setStatusMsg("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (loading && scopes.length === 0) {
    return <p className="app-loading">Loading company Drive folders...</p>;
  }

  const suggestedDocTypes = getRequiredDocsForScope(selectedScope?.name);

  return (
    <div className="documentation-vault">
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>Company Drive Documentation</h3>
      <p className="setup-help">
        Browse the configured company folder by its existing names. Documents
        are stored in Google Drive under scope → client → File No; the document
        index is recorded in the configured Google Sheet. No document data is
        saved in this browser.
      </p>

      {error && <p className="login-error" role="alert">{error}</p>}
      {statusMsg && <p className="form-success" role="status">{statusMsg}</p>}

      {canCreateScope && (
        <form className="admin-form-card" onSubmit={handleCreateScope}>
          <h4>Create a scope of work</h4>
          <p className="setup-help">
            Scope folders are created under the configured Drive root. New scopes use the shared default document checklist.
          </p>
          <div className="documentation-folder-fields">
            <div className="field-group">
              <label className="field-label" htmlFor="new-documentation-scope">Scope name</label>
              <input
                id="new-documentation-scope"
                className="field-input"
                value={newScopeName}
                onChange={(event) => setNewScopeName(event.target.value)}
                maxLength={60}
                required
              />
            </div>
            <button className="secondary-button" type="submit" disabled={creatingScope}>
              {creatingScope ? "Creating..." : "Create scope folder"}
            </button>
          </div>
        </form>
      )}

      {scopes.length === 0 ? (
        <p className="scope-alert">No scope folders found. Ask an administrator to configure the company Drive root.</p>
      ) : (
        <>
          <div className="scope-folder-list" aria-label="Drive scope folders">
            {scopes.map((scope) => (
              <button
                key={scope.id}
                type="button"
                className={`nav-btn ${selectedScope?.id === scope.id ? "is-active" : ""}`}
                onClick={() => handleScopeChange(scope)}
              >
                📁 {scope.name}
              </button>
            ))}
          </div>

          <section className="admin-form-card documentation-folder-picker">
            <h4>Open shipment folder</h4>
            <div className="documentation-folder-fields">
              <div className="field-group">
                <label className="field-label" htmlFor="documentation-customer">Client folder</label>
                <input
                  id="documentation-customer"
                  className="field-input"
                  list="documentation-customers"
                  value={selectedCustomer}
                  onChange={(event) => handleCustomerChange(event.target.value)}
                  placeholder="Choose an existing client folder"
                />
                <datalist id="documentation-customers">
                  {customers.map((folder) => <option key={folder.id} value={folder.name} />)}
                </datalist>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="documentation-file-no">File No folder</label>
                <input
                  id="documentation-file-no"
                  className="field-input"
                  list="documentation-file-folders"
                  value={selectedFileNo}
                  onChange={(event) => {
                    setSelectedFileNo(event.target.value);
                    setActiveFolder(null);
                    setDriveFiles([]);
                  }}
                  placeholder="Choose an existing File No or enter a new one"
                />
                <datalist id="documentation-file-folders">
                  {fileFolders.map((folder) => <option key={folder.id} value={folder.name} />)}
                </datalist>
              </div>
              <button className="secondary-button" type="button" onClick={openShipmentFolder} disabled={loading}>
                {loading ? "Opening..." : "Open / create folder"}
              </button>
            </div>
            {activeFolder && <p className="setup-help">Folder: <strong>{activeFolder.path}</strong></p>}
          </section>

          {activeFolder && (
            <form className="admin-form-card documentation-upload-form" onSubmit={handleUpload}>
              <h4>{updatingFile ? `Replace: ${updatingFile.name}` : "Attach a document"}</h4>
              <div className="documentation-folder-fields">
                <div className="field-group">
                  <label className="field-label" htmlFor="documentation-type">Document type</label>
                  <input
                    id="documentation-type"
                    className="field-input"
                    list="required-document-types"
                    value={docType}
                    onChange={(event) => setDocType(event.target.value)}
                    required
                  />
                  <datalist id="required-document-types">
                    {suggestedDocTypes.map((type) => <option key={type} value={type} />)}
                  </datalist>
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="documentation-file">PDF or image</label>
                  <input
                    id="documentation-file"
                    type="file"
                    accept="application/pdf,image/*"
                    onChange={(event) => setUploadFile(event.target.files?.[0] || null)}
                    required
                  />
                </div>
                <button className="btn-primary" type="submit" disabled={uploading}>
                  {uploading ? "Uploading to Drive..." : updatingFile ? "Replace Drive file" : "Attach to Drive"}
                </button>
                {updatingFile && (
                  <button className="secondary-button" type="button" onClick={() => {
                    setUpdatingFile(null);
                    setDocType("");
                  }}>
                    Cancel replace
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="responsive-table documentation-files">
            <table className="data-table">
              <thead>
                <tr><th>FILE NAME</th><th>DOCUMENT TYPE</th><th>UPDATED</th><th>GOOGLE DRIVE</th><th>ACTION</th></tr>
              </thead>
              <tbody>
                {!activeFolder ? (
                  <tr><td colSpan={5}>Open a shipment folder to list its Drive files.</td></tr>
                ) : driveFiles.length === 0 ? (
                  <tr><td colSpan={5}>This shipment folder has no documents yet.</td></tr>
                ) : driveFiles.map((file) => (
                  <tr key={file.id}>
                    <td>{file.name}</td>
                    <td>{file.docType || "—"}</td>
                    <td>{file.modifiedTime ? new Date(file.modifiedTime).toLocaleString() : "—"}</td>
                    <td><a href={file.webViewLink} target="_blank" rel="noreferrer">Open in Drive</a></td>
                    <td className="documentation-actions">
                      <button className="secondary-button" type="button" onClick={() => setPreviewFile(file)}>Preview</button>
                      <button className="secondary-button" type="button" onClick={() => beginUpdate(file)}>Replace</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {previewFile && (
        <div className="document-preview-backdrop" role="presentation" onClick={() => setPreviewFile(null)}>
          <section className="document-preview" role="dialog" aria-modal="true" aria-label={`Preview ${previewFile.name}`} onClick={(event) => event.stopPropagation()}>
            <div className="document-preview-heading">
              <strong>{previewFile.name}</strong>
              <button className="secondary-button" type="button" onClick={() => setPreviewFile(null)}>Close</button>
            </div>
            <iframe
              title={`Google Drive preview: ${previewFile.name}`}
              src={`https://drive.google.com/file/d/${encodeURIComponent(previewFile.id)}/preview`}
              allow="autoplay"
            />
          </section>
        </div>
      )}
    </div>
  );
}

export default DocumentationVault;
