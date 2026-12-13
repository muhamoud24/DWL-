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

   This creates a small `gas/Index.html` shell and serves the production
   JavaScript from `gas/AppBundle.gs` through Apps Script. Keeping the JavaScript
   out of the inline HTML avoids Apps Script HTML frame truncation.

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
   File Register, Requisitions, Costing, Client CRM, Document Index, and a
   dedicated Document issue/return history sheet.
   The setup validates that mapped spreadsheets are within the selected root.
   Missing required column headings are appended to the selected header row;
   existing columns are not reordered, and no business rows are created.
   Document Tracking stores the complete issue/return history separately from
   the document index.
3. In **User Management**, the admin creates each worker's login/password,
   assigns one department, and can reset credentials or deactivate an account.
   A worker must use the Google account matching the email assigned by the
   admin. Grant each worker Google Drive and Sheets permissions to the selected
   company resources as needed; app department permissions do not replace
   Google Drive permissions. For an in-app admin handover, first create and
   activate the successor's staff account. In **Transfer administrator
   access**, the current admin selects that account, confirms their current
   password, and confirms deactivation. The successor becomes the sole app
   administrator; the outgoing account is deactivated and signed out.
   This transfers only the DIAMOND app role, not Apps Script project ownership
   or the underlying Google Drive/Sheets ownership.
4. Verify an empty dashboard, then test with a non-production File No:
   create a File Register row and a Requisition. Selecting the File No fills
   its client, booking/AWB, and container from the register. Finance approval
   creates a linked planned Costing row; marking it paid moves the fixed
   requisition amount to actual cost. Disapproval stays in Requisitions and
   removes only its linked Costing row. Editing the register synchronizes its
   shared fields in related rows.
5. In **Documentation**, Operations can create scope folders under the
   configured Drive root. Built-in scopes retain their document checklists;
   new scopes use the shared default checklist. **Document Tracking** records
   received dates and attachments, keeps every issue/return event, shows
   missing required documents, and downloads an Excel-compatible `.xls`
   report. Operations can configure the missing-document alert age.
6. To recover the administrator password, request an email code from the
   login screen. The code is valid for 10 minutes, permits at most five
   attempts, and can be requested once per minute. Apps Script needs the
   `script.send_mail` OAuth permission; authorize the updated deployment.
   To send recovery codes to a dedicated administrator mailbox, add the
   `ADMIN_RECOVERY_EMAIL` script property in **Project Settings → Script
   Properties**. If it is unset, codes go to the registered administrator's
   Google account. Only the Apps Script project owner should change this
   destination. The property does not grant mail permission; the account
   executing the web app must still authorize mail and have available quota.
   Failed sends are logged in Apps Script Executions and their error is
   returned to the login page for diagnosis. To trigger the mail authorization
   prompt without sending a test message, open the Apps Script editor as the
   registered administrator, run `authorizeAdminRecoveryMail`, and approve the
   requested permission.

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
supports local CRUD for file register, requisition, costing, CRM, document
metadata, scope names, and issue/return history; changes persist in that
browser's local storage. Attachments are simulated as metadata only and are
never uploaded to Drive in local mode. Requisition approval, payment, and
Costing synchronization can be tested with sample records. Use **Reset to
sample data** or **Clear test data** from the warning banner to manage the
dataset. Signing, user administration, and Drive setup remain unavailable
because they require Google services. Do not enter real business or personal
data in local test mode. Both modes are restricted to localhost in Vite
development, disabled in production builds, and never call Apps Script. Use
the deployed Apps Script URL and non-production Google resources for authorized
integration testing. No company Drive IDs, credentials, or spreadsheet
contents belong in the repository.
