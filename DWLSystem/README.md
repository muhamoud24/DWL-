# DIAMOND Worldwide Logistics Operations System

The application is a React interface served by Google Apps Script. Production
business records are read from and written to the company's configured Google
Sheets; documents are stored in Google Drive. There is no production
browser-local business-data database, demo account, or seeded business data.
Development-only local test mode uses fictional records saved in the current
browser and never connects to company Sheets or Drive.

## Build and deploy

1. Install Node.js and dependencies:

   ```sh
   npm install
   ```

2. Build the Apps Script HTML entry point:

   ```sh
   npm run build:gas
   ```

   This creates `gas/Index.html` with the production JavaScript and CSS embedded
   for Apps Script HTML Service.

3. Create a standalone Apps Script project for the company and copy its script
   ID into a local copy of `.clasp.json.example`, named `.clasp.json`. Do not
   commit `.clasp.json`.

4. Install and authenticate the Apps Script CLI if it is not already available:

   ```sh
   npm install --global @google/clasp
   clasp login
   clasp push
   clasp deploy --description "Initial deployment"
   ```

5. In Apps Script project settings, set the web app to **Execute as: User
   accessing the web app** and choose the intended company account audience.
   The manifest allows Google-account access; app passwords and the admin
   account list still restrict access to provisioned workers. Deploy the app
   from the Apps Script UI or clasp and share its URL with authorized users.
6. In Apps Script project settings, add the script property
   `BOOTSTRAP_ADMIN_SECRET` with a unique, temporary secret. Do not put this
   value in source control or share it in chat.

7. In the linked Google Cloud project, enable the Google Drive API. The Apps
   Script manifest enables the Advanced Drive service, used for Shared Drive
   aware search and file operations.

## First-time company setup

1. Open the deployed web-app URL using the intended administrator's Google
   account. The admin creates the first app password using the one-time setup
   secret. The backend deletes the secret after successful setup.
2. In **Drive Setup**, choose the company's Drive root and map each logical
   table to its existing spreadsheet, tab, and header row:
   File Register, Requisitions, Costing, Client CRM, and Document Index.
   The setup validates that mapped spreadsheets are within the selected root.
   Missing required column headings are appended to the selected header row;
   no business rows are created.
   File Register supports any combination of the five scopes of work (Air,
   CHB, IHE, IHI, TBL). Multiple selections are stored comma-separated in the
   existing SCOPE column, and Operations combines their required-document
   checklists.
3. In **User Management**, the admin creates each worker's login/password,
   assigns one department, and can reset credentials or deactivate an account.
   A worker must use the Google account matching the email assigned by the
   admin. Grant each worker Google Drive and Sheets permissions to the selected
   company resources as needed; app department permissions do not replace
   Google Drive permissions.
4. Verify an empty dashboard, then test with a non-production File No:
   create a File Register row, create matching Requisition and Costing rows,
   edit the register's client/booking/container, and confirm those shared
   fields update in every related row. Confirm document uploads land under
   `scope / client / File No` in the selected Drive root.

## Google Sheets signing

The **Document Signing** tab is available in each department workspace. Each
signer uploads their own signature image and optional stamp; the images are
stored in that Google account's private Drive app data and are not exposed to
other users. The app removes near-white backgrounds before saving the PNG.
Apps Script requests the `drive.appdata` OAuth scope for this private storage;
users may need to authorize the updated deployment. Clearing an asset
overwrites its active image with a blank PNG because Drive does not allow
individual app-data files to be trashed.

The signer selects an existing File No folder, a Google Sheets document, its
tab, and an empty cell. An administrator must first assign the document's
signing category; workers cannot assign or change it. The app creates one
separate signed copy in the same Drive folder, adds the signature image plus
the signer's name and signing time, and records entries in a hidden
`_DWL_SIGNATURE_LOG` tab. Further signers add their own signature to that same
copy at a different cell. The original Sheet is not edited. Configured
business-table spreadsheets are excluded.

Signing access is enforced by the Apps Script backend: Operations and Finance
can sign Requisition and Costing documents; all four departments can sign
Shipment and Other documents; admins can sign any category. This is a
department-level policy, not a per-document named-signer or ordered-approval
workflow. Workers need Google Drive permission to view the source and create
or edit files in the destination folder. Signed-copy access follows the
company Drive folder's sharing rules. The signature record is an in-app
approval and is not a legally certified or tamper-proof digital signature.
Test this workflow with non-production Google Sheets after the company Drive
and Apps Script permissions are configured.

## Local checks

```sh
npm run build
npm run build:gas
npm run lint
```

For a read-only visual preview, run `npm run dev` and open
`http://localhost:5173/?preview=admin`. For interactive testing with fictional
records, open `http://localhost:5173/?preview=test`. This separate test mode
supports local CRUD for file register, requisition, costing, and CRM records;
changes persist in that browser's local storage. Use **Reset to sample data**
or **Clear test data** from the warning banner to manage the dataset. Signing,
uploads, user administration, and Drive setup remain unavailable because they
require Google services. Do not enter real business or personal data in local
test mode. Both modes are restricted to localhost in Vite development,
disabled in production builds, and never call Apps Script. Use the deployed
Apps Script URL and non-production Google resources for authorized integration
testing. No company Drive IDs, credentials, or spreadsheet contents belong in
the repository.
