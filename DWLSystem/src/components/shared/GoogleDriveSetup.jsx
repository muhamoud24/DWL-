import { useEffect, useState } from "react";
import {
  getStorageConfiguration,
  listSpreadsheetTabs,
  saveStorageConfiguration,
  searchDriveItems,
} from "../../services/appApi";

const TABLES = [
  ["FILE_REGISTER", "Shipment File Register"],
  ["REQUISITION", "Requisitions"],
  ["COSTING", "Costing"],
  ["CRM_CLIENTS", "Client CRM"],
  ["SHIPMENT_DOCS", "Document index"],
  ["DOCUMENT_MOVEMENTS", "Document issue/return history"],
];

function GoogleDriveSetup() {
  const [configuration, setConfiguration] = useState({
    rootFolderId: "",
    rootFolderName: "",
    tables: {},
  });
  const [rootQuery, setRootQuery] = useState("");
  const [rootResults, setRootResults] = useState([]);
  const [tableQueries, setTableQueries] = useState({});
  const [tableResults, setTableResults] = useState({});
  const [tableTabs, setTableTabs] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getStorageConfiguration()
      .then((saved) => setConfiguration({
        rootFolderId: saved.rootFolderId || "",
        rootFolderName: saved.rootFolderName || "",
        tables: saved.tables || {},
      }))
      .catch((loadError) => {
        setError(loadError instanceof Error ? loadError.message : "Could not load Google Drive setup.");
      });
  }, []);

  async function searchRootFolders(event) {
    event.preventDefault();
    setError("");
    try {
      setRootResults(await searchDriveItems(rootQuery, "folder"));
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Could not search Drive folders.");
    }
  }

  async function searchSpreadsheets(tableKey) {
    setError("");
    try {
      const results = await searchDriveItems(tableQueries[tableKey] || "", "spreadsheet");
      setTableResults((previous) => ({ ...previous, [tableKey]: results }));
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : "Could not search spreadsheets.");
    }
  }

  async function selectSpreadsheet(tableKey, file) {
    setError("");
    try {
      const tabs = await listSpreadsheetTabs(file.id);
      setConfiguration((previous) => ({
        ...previous,
        tables: {
          ...previous.tables,
          [tableKey]: {
            spreadsheetId: file.id,
            spreadsheetName: file.name,
            tabName: tabs[0] || "",
            headerRow: 1,
          },
        },
      }));
      setTableTabs((previous) => ({ ...previous, [tableKey]: tabs }));
    } catch (tabsError) {
      setError(tabsError instanceof Error ? tabsError.message : "Could not read spreadsheet tabs.");
    }
  }

  function updateTable(tableKey, patch) {
    setConfiguration((previous) => ({
      ...previous,
      tables: {
        ...previous.tables,
        [tableKey]: { ...previous.tables[tableKey], ...patch },
      },
    }));
  }

  async function saveConfiguration(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await saveStorageConfiguration(configuration);
      setMessage("Google Drive and spreadsheet configuration saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save the configuration.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="drive-setup">
      <p className="scope-alert">
        Connect the existing company Drive and select its live spreadsheets.
        Folder and spreadsheet search uses the Google account authorized for
        this session. Every worker must be granted access to the selected Drive
        folder and spreadsheets by the company.
      </p>
      {message && <p className="form-success" role="status">{message}</p>}
      {error && <p className="login-error" role="alert">{error}</p>}

      <form className="admin-form-card" onSubmit={searchRootFolders}>
        <h3>1. Choose company Drive root folder</h3>
        <div className="setup-search-row">
          <input
            className="field-input"
            aria-label="Search Drive root folders"
            placeholder="Search by the exact company folder name"
            value={rootQuery}
            onChange={(event) => setRootQuery(event.target.value)}
          />
          <button className="secondary-button" type="submit">Search Drive</button>
        </div>
        {configuration.rootFolderId && (
          <p>Selected root: <strong>{configuration.rootFolderName}</strong></p>
        )}
        {rootResults.map((folder) => (
          <button
            key={folder.id}
            className={`drive-result ${configuration.rootFolderId === folder.id ? "is-selected" : ""}`}
            type="button"
            onClick={() => setConfiguration((previous) => ({
              ...previous,
              rootFolderId: folder.id,
              rootFolderName: folder.name,
            }))}
          >
            📁 {folder.name}
          </button>
        ))}
      </form>

      <form onSubmit={saveConfiguration}>
        <h3>2. Map existing Sheets to system tables</h3>
        <p className="setup-help">
          Search by the names already used in Drive, select the correct
          spreadsheet and tab, and confirm the row containing its column
          headings. Create a blank tab for Document issue/return history if one
          does not already exist, then map it separately;
          required headings are added at the end of the selected header row
          without reordering existing columns. No demo rows are created.
        </p>
        <div className="setup-table-list">
          {TABLES.map(([tableKey, label]) => {
            const table = configuration.tables[tableKey] || {};
            const tabs = tableTabs[tableKey] || [];
            return (
              <section className="admin-form-card setup-table-card" key={tableKey}>
                <h4>{label}</h4>
                <div className="setup-search-row">
                  <input
                    className="field-input"
                    aria-label={`Search ${label} spreadsheets`}
                    placeholder={`Search Drive for ${label}`}
                    value={tableQueries[tableKey] || ""}
                    onChange={(event) => setTableQueries((previous) => ({
                      ...previous,
                      [tableKey]: event.target.value,
                    }))}
                  />
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => searchSpreadsheets(tableKey)}
                  >
                    Find
                  </button>
                </div>
                {(tableResults[tableKey] || []).map((file) => (
                  <button
                    className="drive-result"
                    key={file.id}
                    type="button"
                    onClick={() => selectSpreadsheet(tableKey, file)}
                  >
                    📄 {file.name}
                  </button>
                ))}
                {table.spreadsheetId && (
                  <div className="mapping-options">
                    <p>Selected: <strong>{table.spreadsheetName}</strong></p>
                    <label className="field-label" htmlFor={`${tableKey}-tab`}>Sheet tab</label>
                    <select
                      id={`${tableKey}-tab`}
                      className="field-input"
                      value={table.tabName}
                      onChange={(event) => updateTable(tableKey, { tabName: event.target.value })}
                    >
                      {tabs.map((tab) => <option key={tab}>{tab}</option>)}
                      {!tabs.length && <option>{table.tabName}</option>}
                    </select>
                    <label className="field-label" htmlFor={`${tableKey}-header-row`}>Header row number</label>
                    <input
                      id={`${tableKey}-header-row`}
                      className="field-input"
                      type="number"
                      min="1"
                      value={table.headerRow || 1}
                      onChange={(event) => updateTable(tableKey, { headerRow: Number(event.target.value) })}
                      required
                    />
                  </div>
                )}
              </section>
            );
          })}
        </div>
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? "Saving..." : "Save Google Workspace Setup"}
        </button>
      </form>
    </div>
  );
}

export default GoogleDriveSetup;
