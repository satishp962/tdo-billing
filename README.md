# Sentinel — security agency billing

A responsive Next.js full-stack application with client/site records, guard counts, GST invoices, draft/issue workflow, partial payments, printable invoices, and monthly GST preparation exports.

## Run locally

```sh
node --version # Node.js 22.13 or later
npm install
npm run dev
```

Open http://localhost:3000. New installations start with empty client and invoice lists. Set legal details in Settings before generating reports.

Data is stored in your Supabase PostgreSQL database. Copy `.env.example` to `.env.local`, configure `SUPABASE_DB_URL` using **Supabase → Connect → Session pooler**, and keep this credential server-only. The app verifies encrypted PostgreSQL connections using Supabase’s CA certificate. Download it from Database → Settings → SSL Configuration and save it as `supabase/prod-ca-2021.crt` (or set `SUPABASE_DB_CA_PATH`). Keep this certificate available on the deployed server. Do not prefix credentials with `NEXT_PUBLIC_`.

```sh
npm run db:check
npm run db:migrate
npm run dev
```

The migration in `supabase/migrations/001_billing.sql` creates a private `tdo_billing` schema with separate tables for clients, invoices, line items, settings, batches, batch membership and invoice counters. RLS is enabled and the schema is not exposed to public API roles. The server connects using the database owner credential. The existing password-based application login remains in use.

Supabase is the sole data source. New database initialization creates empty client and invoice tables. The app does not read, write or restore any local JSON data files. Failure to connect is reported instead of silently falling back to local storage.

Every save is transactional and protected by a PostgreSQL advisory transaction lock, including invoice number allocation and bulk actions. This supports multiple app instances without overlapping invoice numbers. The current store adapter rewrites the agency snapshot inside that transaction; it is intended for this single-agency application.

Never commit `.env.local` or database credentials.

Storage integration tests use an isolated temporary PostgreSQL schema and `TEST_DATABASE_URL`. Run `npm test` with that variable configured to include them; otherwise they are skipped.

## GST scope

- CGST/SGST for same-state supplies and IGST for interstate supplies.
- Explicit reverse-charge selection per invoice; confirm applicability with your accountant.
- GSTR-1 JSON includes regular B2B and B2CS. Interstate unregistered invoices above ₹1 lakh are blocked because B2CL reporting is not implemented. Amendments, credit/debit notes, exports, HSN summaries and document summaries are not implemented. Validate and complete applicable sections using the current GSTN offline utility before portal upload. Portal acceptance has not been tested.
- GSTR-3B export is a **sales working paper**, not complete portal upload JSON. ITC, inward reverse charge, exempt purchases, interest and other tables require reconciliation in the official utility. Never upload the working paper as a finished return.
- Draft invoices are excluded. Reverse-charge output tax is excluded from agency receivables and forward-charge GSTR-3B liability.

GSTN references: https://tutorial.gst.gov.in/userguide/returns/Creation_of_Outward_Supplies_Return_in_GSTR-1.htm and https://tutorial.gst.gov.in/userguide/returns/Create_and_Submit_GSTR3B.htm

## Production

Use an authenticated private deployment with a durable database, authorization and audit logs before entering real client data. Set APP_PASSWORD in the server environment to enable agency password login at /login. Sessions use signed, HttpOnly, SameSite cookies that expire after eight hours. Use HTTPS in production. Sign out clears the browser session. Login attempts are limited in memory per server instance. Development mode without a password offers an explicit preview entry; production requires APP_PASSWORD unless ALLOW_LOCAL_PREVIEW=true is deliberately set for a local build check. Authentication is a shared agency password, not per-user access control. Invoices retain saved client snapshots and invoice-specific address, bank and footer overrides. The application is not a complete accounting or GST filing system.

```sh
npm test
npm run build
npm start
```

## UI components

The UI uses official shadcn/ui components in `components/ui`, with Radix UI and Tailwind CSS v4. Theme variables and the responsive application layout live in `app/globals.css`. Add components with `npx shadcn@latest add <component>`. The production build uses Webpack because the local sandbox blocks the port required by Turbopack’s PostCSS worker.

## Login and navigation

The login card and collapsible sidebar follow shadcn block patterns. Geist Variable is bundled locally through @fontsource-variable/geist. The sidebar becomes a drawer on phones. The login endpoint checks same-origin requests and protects all data and export API routes with a signed session. Production requires a configured Supabase database and HTTPS.
