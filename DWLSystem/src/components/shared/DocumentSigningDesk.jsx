import { useEffect, useMemo, useState } from "react";
import {
  getMySigningAssets,
  getSigningDocumentInfo,
  isLocalPreviewMode,
  listDocumentationScopes,
  listDriveFiles,
  listDriveFolders,
  removeMySigningAsset,
  saveMySigningAsset,
  setGoogleSheetSigningCategory,
  signGoogleSheet,
} from "../../services/appApi";
import {
  getAllowedSigningCategories,
  SIGNING_CATEGORIES,
} from "../../config/permissionsAndSchema";

const GOOGLE_SHEET_MIME = "application/vnd.google-apps.spreadsheet";

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });
}

function cleanImageBackground(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1000 / image.width, 600 / image.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        reject(new Error("Your browser could not prepare the signature image."));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      let visiblePixels = 0;
      for (let index = 0; index < imageData.data.length; index += 4) {
        const red = imageData.data[index];
        const green = imageData.data[index + 1];
        const blue = imageData.data[index + 2];
        if (red > 220 && green > 220 && blue > 220) {
          imageData.data[index + 3] = Math.round(
            imageData.data[index + 3] * Math.max(0, (255 - Math.min(red, green, blue)) / 35),
          );
        }
        if (imageData.data[index + 3] > 20) visiblePixels += 1;
      }
      if (!visiblePixels) {
        reject(new Error("The image appears blank after removing its white background."));
        return;
      }
      context.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    image.onerror = () => reject(new Error("The selected file is not a readable image."));
    image.src = dataUrl;
  });
}

function DocumentSigningDesk({ currentUser, activeDepartment }) {
  const [assets, setAssets] = useState({ signatureDataUrl: "", stampDataUrl: "" });
  const [scopes, setScopes] = useState([]);
  const [selectedScope, setSelectedScope] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [fileFolders, setFileFolders] = useState([]);
  const [selectedFileNo, setSelectedFileNo] = useState("");
  const [activeFolder, setActiveFolder] = useState(null);
  const [driveFiles, setDriveFiles] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [documentInfo, setDocumentInfo] = useState(null);
  const [sheetName, setSheetName] = useState("");
  const [signatureCell, setSignatureCell] = useState("");
  const [stampCell, setStampCell] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const previewMode = isLocalPreviewMode();

  const signingCategories = useMemo(
    () => getAllowedSigningCategories(currentUser, activeDepartment),
    [currentUser, activeDepartment],
  );

  useEffect(() => {
    Promise.all([getMySigningAssets(), listDocumentationScopes()])
      .then(([personalAssets, availableScopes]) => {
        setAssets(personalAssets);
        setScopes(availableScopes);
        if (availableScopes.length) {
          setSelectedScope(availableScopes[0]);
          return listDriveFolders(availableScopes[0].id);
        }
        return [];
      })
      .then(setCustomers)
      .catch((loadError) => {
        setError(loadError instanceof Error ? loadError.message : "Could not load the signing workspace.");
      })
      .finally(() => setLoading(false));
  }, [currentUser, activeDepartment]);

  async function handleScopeChange(scope) {
    setSelectedScope(scope);
    setSelectedCustomer("");
    setFileFolders([]);
    setSelectedFileNo("");
    setActiveFolder(null);
    setDriveFiles([]);
    setSelectedDocument(null);
    setDocumentInfo(null);
    setError("");
    try {
      setCustomers(await listDriveFolders(scope.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load client folders.");
    }
  }

  async function handleCustomerChange(customerName) {
    setSelectedCustomer(customerName);
    setSelectedFileNo("");
    setActiveFolder(null);
    setDriveFiles([]);
    setSelectedDocument(null);
    setDocumentInfo(null);
    const customer = customers.find((folder) => folder.name === customerName);
    if (!customer) {
      setFileFolders([]);
      return;
    }
    try {
      setFileFolders(await listDriveFolders(customer.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load File No folders.");
    }
  }

  async function openShipmentFolder() {
    setError("");
    setStatus("");
    const folder = fileFolders.find((item) => item.name === selectedFileNo.trim());
    if (!folder) {
      setError("Choose an existing File No folder. The signing desk does not create folders.");
      return;
    }
    setLoading(true);
    try {
      setActiveFolder(folder);
      setDriveFiles(await listDriveFiles(folder.id));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not list documents in this folder.");
    } finally {
      setLoading(false);
    }
  }

  async function saveAsset(assetType, event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError("");
    setStatus("");
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
      setError("Choose an image smaller than 10 MB.");
      input.value = "";
      return;
    }
    setWorking(true);
    try {
      const sourceDataUrl = await readFileAsDataUrl(file);
      const pngDataUrl = await cleanImageBackground(sourceDataUrl);
      setAssets(await saveMySigningAsset(assetType, pngDataUrl));
      setStatus(`Your personal ${assetType} was saved privately to your Google Drive app data.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : `Could not save your ${assetType}.`);
    } finally {
      input.value = "";
      setWorking(false);
    }
  }

  async function deleteAsset(assetType) {
    setError("");
    setStatus("");
    setWorking(true);
    try {
      setAssets(await removeMySigningAsset(assetType));
      setStatus(`Your personal ${assetType} was cleared from your signing profile.`);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : `Could not remove your ${assetType}.`);
    } finally {
      setWorking(false);
    }
  }

  async function chooseDocument(file) {
    setError("");
    setStatus("");
    setSelectedDocument(file);
    setDocumentInfo(null);
    setSheetName("");
    setSignatureCell("");
    setStampCell("");
    if (!file.signingCategory) {
      setError("An administrator must assign a signing category to this document first.");
      return;
    }
    setLoading(true);
    try {
      const info = await getSigningDocumentInfo(file.id);
      setDocumentInfo(info);
      setSheetName(info.tabs[0] || "");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not open this Google Sheet for signing.");
    } finally {
      setLoading(false);
    }
  }

  async function assignCategory(file, nextCategory) {
    setError("");
    setStatus("");
    setWorking(true);
    try {
      const result = await setGoogleSheetSigningCategory(file.id, nextCategory);
      setDriveFiles((currentFiles) => currentFiles.map((currentFile) => (
        currentFile.id === file.id
          ? { ...currentFile, signingCategory: result.signingCategory }
          : currentFile
      )));
      setStatus(`Signing category assigned to "${file.name}".`);
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : "Could not assign a signing category.");
    } finally {
      setWorking(false);
    }
  }

  async function signDocument(event) {
    event.preventDefault();
    setError("");
    setStatus("");
    if (!selectedDocument || !sheetName || !signatureCell.trim()) {
      setError("Choose a spreadsheet tab and a signature cell.");
      return;
    }
    setWorking(true);
    try {
      const result = await signGoogleSheet(
        selectedDocument.id,
        sheetName,
        signatureCell.trim(),
        stampCell.trim(),
      );
      setStatus(`Signed copy saved as "${result.name}". The original Google Sheet was not changed.`);
      if (activeFolder) setDriveFiles(await listDriveFiles(activeFolder.id));
      setDocumentInfo(await getSigningDocumentInfo(selectedDocument.id));
    } catch (signError) {
      setError(signError instanceof Error ? signError.message : "Could not create the signed Google Sheets copy.");
    } finally {
      setWorking(false);
    }
  }

  const googleSheets = driveFiles.filter((file) => file.mimeType === GOOGLE_SHEET_MIME);
  const isAdmin = currentUser?.role === "Admin";

  if (loading && scopes.length === 0) {
    return <p className="app-loading">Loading signing workspace...</p>;
  }

  return (
    <div className="document-signing-desk">
      <h3 style={{ marginTop: 0, color: "#0f172a" }}>Document Signing Desk</h3>
      <p className="setup-help">
        Each account manages its own private signature and optional stamp. Signing creates or updates a separate Google Sheets copy;
        the source sheet remains unchanged. An administrator assigns each document's signing category, and signers act independently
        only in categories authorized for their department.
      </p>
      {error && <p className="login-error" role="alert">{error}</p>}
      {status && <p className="form-success" role="status">{status}</p>}
      {previewMode && (
        <p className="scope-alert">
          Local preview is read-only. Signature assets and company Drive documents are available only in the deployed app.
        </p>
      )}

      <section className="admin-form-card signing-assets">
        <h4>My private signature and stamp</h4>
        <p className="setup-help">
          Upload an image of your own signature and, if needed, your stamp. A white background is made transparent.
          The source images are private to your Google account and are not shared with other users. Once placed, the signature is
          visible to people who can access the signed copy in Google Drive.
        </p>
        <div className="signing-assets-grid">
          {[
            { key: "signature", label: "Signature", data: assets.signatureDataUrl },
            { key: "stamp", label: "Stamp (optional)", data: assets.stampDataUrl },
          ].map((asset) => (
            <div className="signing-asset-card" key={asset.key}>
              <strong>{asset.label}</strong>
              {asset.data ? (
                <img className="signing-asset-preview" src={asset.data} alt={`Your saved ${asset.key}`} />
              ) : (
                <span className="signing-asset-empty">Not set</span>
              )}
              <label className="secondary-button signing-upload-label">
                {asset.data ? "Replace image" : "Upload image"}
                <input
                  type="file"
                  accept="image/*"
                  disabled={working || previewMode}
                  onChange={(event) => saveAsset(asset.key, event)}
                />
              </label>
              {asset.data && (
                <button className="secondary-button" type="button" disabled={working || previewMode} onClick={() => deleteAsset(asset.key)}>
                  Clear image
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {scopes.length === 0 ? (
        <p className="scope-alert">No company Drive folders are available. Ask an administrator to configure the Drive root.</p>
      ) : (
        <>
          <section className="admin-form-card signing-folder-picker">
            <h4>Find a Google Sheets document</h4>
            <div className="scope-folder-list" aria-label="Drive scope folders">
              {scopes.map((scope) => (
                <button
                  key={scope.id}
                  type="button"
                  className={`nav-btn ${selectedScope?.id === scope.id ? "is-active" : ""}`}
                  onClick={() => handleScopeChange(scope)}
                >
                  {scope.name}
                </button>
              ))}
            </div>
            <div className="documentation-folder-fields">
              <div className="field-group">
                <label className="field-label" htmlFor="signing-client">Client folder</label>
                <input
                  id="signing-client"
                  className="field-input"
                  list="signing-clients"
                  value={selectedCustomer}
                  onChange={(event) => handleCustomerChange(event.target.value)}
                  placeholder="Choose an existing client folder"
                />
                <datalist id="signing-clients">
                  {customers.map((folder) => <option key={folder.id} value={folder.name} />)}
                </datalist>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="signing-file-no">File No folder</label>
                <input
                  id="signing-file-no"
                  className="field-input"
                  list="signing-file-numbers"
                  value={selectedFileNo}
                  onChange={(event) => {
                    setSelectedFileNo(event.target.value);
                    setActiveFolder(null);
                    setDriveFiles([]);
                  }}
                  placeholder="Choose an existing File No"
                />
                <datalist id="signing-file-numbers">
                  {fileFolders.map((folder) => <option key={folder.id} value={folder.name} />)}
                </datalist>
              </div>
              <button className="secondary-button" type="button" onClick={openShipmentFolder} disabled={loading}>
                {loading ? "Loading..." : "List documents"}
              </button>
            </div>
            {activeFolder && <p className="setup-help">Folder: <strong>{activeFolder.name}</strong></p>}
          </section>

          <div className="responsive-table documentation-files">
            <table className="data-table">
              <thead>
                <tr><th>GOOGLE SHEET</th><th>UPDATED</th><th>SIGNING CATEGORY</th><th>ACTION</th></tr>
              </thead>
              <tbody>
                {!activeFolder ? (
                  <tr><td colSpan={4}>Choose an existing File No folder to list Google Sheets.</td></tr>
                ) : googleSheets.length === 0 ? (
                  <tr><td colSpan={4}>No Google Sheets documents were found in this File No folder.</td></tr>
                ) : googleSheets.map((file) => (
                  <tr key={file.id}>
                    <td>{file.name}</td>
                    <td>{file.modifiedTime ? new Date(file.modifiedTime).toLocaleString() : "—"}</td>
                    <td>
                      {file.isSignedCopy
                        ? "Signed copy"
                        : SIGNING_CATEGORIES.find((item) => item.key === file.signingCategory)?.label || "Unassigned"}
                      {isAdmin && !file.isSignedCopy && (
                        <select
                          className="field-input signing-category-select"
                          aria-label={`Assign signing category for ${file.name}`}
                          value={file.signingCategory || ""}
                          disabled={working || previewMode || driveFiles.some((item) => item.isSignedCopy && item.originalFileId === file.id)}
                          onChange={(event) => {
                            if (event.target.value) assignCategory(file, event.target.value);
                          }}
                        >
                          <option value="">Unassigned</option>
                          {SIGNING_CATEGORIES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="documentation-actions">
                      <a className="secondary-button" href={file.webViewLink} target="_blank" rel="noreferrer">Open</a>
                      {!file.isSignedCopy && file.signingCategory &&
                        signingCategories.some((item) => item.key === file.signingCategory) && (
                        <button className="secondary-button" type="button" onClick={() => chooseDocument(file)}>
                          Sign / add my signature
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedDocument && (
        <form className="admin-form-card signing-form" onSubmit={signDocument}>
          <h4>Sign: {selectedDocument.name}</h4>
          <p className="setup-help">
            Your image is inserted over the selected cell. Your name and signing time are placed in the next three and four rows.
            Use a different signature cell for each signer. Assigned category:{" "}
            <strong>{SIGNING_CATEGORIES.find((item) => item.key === documentInfo?.signingCategory)?.label || "—"}</strong>.
            This records an in-app approval, not a legally certified digital signature.
          </p>
          {documentInfo?.signedCopy && (
            <p className="form-success">
              A signed copy already exists. Your signature will be added to that copy, not create another copy.
              {documentInfo.signedCopy.webViewLink && (
                <> <a href={documentInfo.signedCopy.webViewLink} target="_blank" rel="noreferrer">Open signed copy</a></>
              )}
            </p>
          )}
          {signingCategories.length === 0 ? (
            <p className="scope-alert">Your department is not configured for signing.</p>
          ) : (
            <div className="documentation-folder-fields">
              <div className="field-group">
                <label className="field-label" htmlFor="signing-tab">Sheet tab</label>
                <select
                  id="signing-tab"
                  className="field-input"
                  value={sheetName}
                  onChange={(event) => setSheetName(event.target.value)}
                  required
                >
                  {documentInfo?.tabs.map((tab) => <option key={tab} value={tab}>{tab}</option>)}
                </select>
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="signature-cell">Signature cell</label>
                <input
                  id="signature-cell"
                  className="field-input"
                  value={signatureCell}
                  onChange={(event) => setSignatureCell(event.target.value)}
                  placeholder="Example: H20"
                  pattern="\\$?[A-Za-z]{1,3}\\$?[1-9][0-9]*"
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="stamp-cell">Stamp cell (optional)</label>
                <input
                  id="stamp-cell"
                  className="field-input"
                  value={stampCell}
                  onChange={(event) => setStampCell(event.target.value)}
                  placeholder="Example: K20"
                  pattern="\\$?[A-Za-z]{1,3}\\$?[1-9][0-9]*"
                />
              </div>
              <button className="btn-primary" type="submit" disabled={previewMode || working || loading || !assets.signatureDataUrl || !documentInfo?.tabs.length}>
                {working ? "Creating signed copy..." : "Sign Google Sheet"}
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  );
}

export default DocumentSigningDesk;
