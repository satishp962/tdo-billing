CREATE SCHEMA IF NOT EXISTS tdo_billing;
REVOKE ALL ON SCHEMA tdo_billing FROM PUBLIC;

CREATE TABLE IF NOT EXISTS tdo_billing.metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS tdo_billing.settings(id INTEGER PRIMARY KEY CHECK(id=1),data JSONB NOT NULL CHECK(jsonb_typeof(data)='object'));
CREATE TABLE IF NOT EXISTS tdo_billing.clients(id TEXT PRIMARY KEY,position INTEGER NOT NULL,name TEXT NOT NULL,gstin TEXT NOT NULL,state TEXT NOT NULL,contact TEXT NOT NULL,email TEXT NOT NULL,site TEXT NOT NULL,guards INTEGER NOT NULL CHECK(guards>=0));
CREATE TABLE IF NOT EXISTS tdo_billing.invoices(id TEXT PRIMARY KEY,position INTEGER NOT NULL,number TEXT NOT NULL UNIQUE,client_id TEXT NOT NULL REFERENCES tdo_billing.clients(id) ON DELETE RESTRICT,date TEXT NOT NULL,due TEXT NOT NULL,description TEXT NOT NULL,quantity DOUBLE PRECISION NOT NULL,rate DOUBLE PRECISION NOT NULL,gst_rate DOUBLE PRECISION NOT NULL,rcm INTEGER NOT NULL CHECK(rcm IN(0,1)),paid DOUBLE PRECISION NOT NULL CHECK(paid>=0),status TEXT NOT NULL CHECK(status IN('draft','issued')),period_start TEXT,period_end TEXT,service_charge_rate DOUBLE PRECISION,sac TEXT,bank_details TEXT,bank_account JSONB,billing_address TEXT,client_snapshot JSONB,invoice_footer JSONB,batch_id TEXT,line_items_present INTEGER NOT NULL CHECK(line_items_present IN(0,1)));
CREATE INDEX IF NOT EXISTS invoices_client ON tdo_billing.invoices(client_id);
CREATE INDEX IF NOT EXISTS invoices_date ON tdo_billing.invoices(date);
CREATE INDEX IF NOT EXISTS invoices_status ON tdo_billing.invoices(status);
CREATE TABLE IF NOT EXISTS tdo_billing.invoice_lines(invoice_id TEXT NOT NULL REFERENCES tdo_billing.invoices(id) ON DELETE CASCADE,position INTEGER NOT NULL,description TEXT NOT NULL,sac TEXT NOT NULL,quantity DOUBLE PRECISION NOT NULL,rate DOUBLE PRECISION NOT NULL,PRIMARY KEY(invoice_id,position));
CREATE TABLE IF NOT EXISTS tdo_billing.invoice_sequences(period TEXT PRIMARY KEY,last_number BIGINT NOT NULL CHECK(last_number>=0));
CREATE TABLE IF NOT EXISTS tdo_billing.invoice_batches(id TEXT PRIMARY KEY,position INTEGER NOT NULL,month TEXT NOT NULL,created_at TEXT NOT NULL);
-- Membership survives draft deletion, so batch history can report removed tdo_billing.invoices.
CREATE TABLE IF NOT EXISTS tdo_billing.batch_members(batch_id TEXT NOT NULL REFERENCES tdo_billing.invoice_batches(id) ON DELETE CASCADE,position INTEGER NOT NULL,invoice_id TEXT NOT NULL,PRIMARY KEY(batch_id,position));

ALTER TABLE tdo_billing.metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.invoice_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.invoice_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.invoice_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE tdo_billing.batch_members ENABLE ROW LEVEL SECURITY;
