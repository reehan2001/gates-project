# HeMBDia frontend

Web app for the heavy menstrual bleeding research platform. This project is the frontend only.

## Run the app

You need Node.js 22.22.2 or newer.

1. Install packages: `npm install`
2. Copy `.env.example` to `.env.local`
3. Start the app: `npm run dev`
4. Open http://localhost:5173

## Commands

| Command             | What it does                   |
| ------------------- | ------------------------------ |
| `npm run dev`       | Starts the app for development |
| `npm run lint`      | Checks code rules              |
| `npm run typecheck` | Checks types                   |
| `npm run test`      | Runs the tests                 |
| `npm run build`     | Builds the app into `dist`     |
| `npm run format`    | Formats the code               |

## Login modes

`VITE_AUTH_MODE` is `mock` for local development or `msal` for real sign-in. Real sign-in is not built yet.

In mock mode, the sign-in buttons do nothing, so you can see the login page but not the home or pending pages. The tests cover those pages.

The "Create an account" form shows its confirmation screen in mock mode, but nothing is sent or stored. Sending the details, telling the administrators and notifying the person all need the backend.

`npm run build` stops with an error unless the mode is `msal`. To check the build while `.env.local` is set to mock, use PowerShell:

```powershell
$env:VITE_AUTH_MODE = 'msal'; npm run build; Remove-Item Env:VITE_AUTH_MODE
```

## Data Loader pages

In mock mode, open http://localhost:5173/dataloader to see the Data Loader pages without signing in. The records are made up and come from `src/dataloader/mockRecords.ts`. Changes are kept in memory, so they are lost when the page is refreshed. Deleted records go to the recycle bin and can be restored.

The pages ask for data only through the `RecordService` interface in `src/dataloader/RecordService.ts`. The backend version will replace `mockRecordService.ts`. Form fields, units and limits are in `src/dataloader/forms.ts`, and the study team must confirm them.

With real sign-in, only users with the Data Loader role can open these pages.

## Doctor pages

In mock mode, open http://localhost:5173/doctor. The patients are made up and come from `src/doctor/mockPatients.ts`. The Data Loader and Doctor pages keep separate made-up data until the backend exists, so a change in one does not show in the other.

The pages ask for data only through the `DoctorService` interface in `src/doctor/DoctorService.ts`. The diagnosis questions are in `src/doctor/diagnosisForm.ts`: Form 05 plus the HMB questions, which the study doctors must confirm.

Biomarkers (Chicago lab results) can be typed in or uploaded as `.xlsx` or `.csv`. The protocol lets only the Principal Investigator and co-investigators see them, so the pages need `canSeeBiomarkers` on the signed-in user. Mock mode turns it on. The backend must not send these results to anyone else. Units, limits and the file's column names in `src/doctor/biomarkers.ts` and `biomarkerFile.ts` must be confirmed by the Chicago lab.

The AI result is hidden until the doctor saves a complete diagnosis. The results shown are samples, because no model exists yet.

## Environment values

Every `VITE_` value is visible in the browser. Never put a secret in one.
