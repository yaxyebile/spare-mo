-- Optional starter dataset for a private prototype.
-- Run schema.sql first, then run this file to seed Supabase (not LocalStorage).

insert into public.sparee_users (id, data) values
  ('user-admin', jsonb_build_object(
    'id', 'user-admin', 'name', 'James Mensah', 'email', 'admin@sparee.com',
    'username', 'admin', 'password', 'admin123', 'role', 'ADMIN', 'locationId', null
  )),
  ('user-seller-1', jsonb_build_object(
    'id', 'user-seller-1', 'name', 'Ama Boateng', 'email', 'ama@sparee.com',
    'username', 'seller1', 'password', 'seller123', 'role', 'SELLER', 'locationId', 'shop-1'
  ))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_locations (id, data) values
  ('wh-1', jsonb_build_object('id', 'wh-1', 'name', 'Central Main Warehouse', 'code', 'WH-001', 'location', 'Accra Central', 'address', '12 Industrial Avenue', 'phone', '+233 30 123 4567', 'status', 'Active', 'type', 'warehouse')),
  ('shop-1', jsonb_build_object('id', 'shop-1', 'name', 'Accra Retail Shop', 'code', 'SHOP-001', 'location', 'Osu, Accra', 'address', '45 Oxford Street', 'phone', '+233 24 111 2233', 'status', 'Active', 'type', 'shop'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_categories (id, data) values
  ('cat-1', jsonb_build_object('id', 'cat-1', 'name', 'Engine Parts')),
  ('cat-2', jsonb_build_object('id', 'cat-2', 'name', 'Brake Systems')),
  ('cat-3', jsonb_build_object('id', 'cat-3', 'name', 'Filters')),
  ('cat-4', jsonb_build_object('id', 'cat-4', 'name', 'Electrical'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_brands (id, data) values
  ('brand-1', jsonb_build_object('id', 'brand-1', 'name', 'Bosch')),
  ('brand-2', jsonb_build_object('id', 'brand-2', 'name', 'NGK')),
  ('brand-3', jsonb_build_object('id', 'brand-3', 'name', 'Denso'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_products (id, data) values
  ('prod-1', jsonb_build_object('id', 'prod-1', 'name', 'Oil Filter', 'sku', 'OF-001', 'barcode', '899000100001', 'categoryId', 'cat-3', 'brandId', 'brand-1', 'purchasePrice', 18, 'sellingPrice', 32, 'wholesalePrice', 28.16, 'minStock', 8, 'unit', 'Piece', 'status', 'Active', 'compatibleVehicle', 'Toyota / Honda / Nissan')),
  ('prod-2', jsonb_build_object('id', 'prod-2', 'name', 'Brake Pad Set', 'sku', 'BP-201', 'barcode', '899000100002', 'categoryId', 'cat-2', 'brandId', 'brand-3', 'purchasePrice', 38, 'sellingPrice', 65, 'wholesalePrice', 57.2, 'minStock', 8, 'unit', 'Piece', 'status', 'Active', 'compatibleVehicle', 'Toyota / Honda / Nissan')),
  ('prod-3', jsonb_build_object('id', 'prod-3', 'name', 'Spark Plug', 'sku', 'SP-110', 'barcode', '899000100003', 'categoryId', 'cat-4', 'brandId', 'brand-2', 'purchasePrice', 7, 'sellingPrice', 14, 'wholesalePrice', 12.32, 'minStock', 8, 'unit', 'Piece', 'status', 'Active', 'compatibleVehicle', 'Toyota / Honda / Nissan'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_customers (id, data) values
  ('cus-1', jsonb_build_object('id', 'cus-1', 'name', 'Walk-in Customer', 'phone', '', 'code', 'CUS-001', 'balance', 0, 'creditLimit', 0)),
  ('cus-2', jsonb_build_object('id', 'cus-2', 'name', 'Kwame Auto Garage', 'phone', '+233 24 500 3000', 'code', 'CUS-002', 'balance', 70, 'creditLimit', 3000))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_stock (id, data) values
  ('wh-1:prod-1', jsonb_build_object('productId', 'prod-1', 'locationId', 'wh-1', 'quantity', 40, 'avgCost', 18)),
  ('shop-1:prod-1', jsonb_build_object('productId', 'prod-1', 'locationId', 'shop-1', 'quantity', 20, 'avgCost', 18)),
  ('wh-1:prod-2', jsonb_build_object('productId', 'prod-2', 'locationId', 'wh-1', 'quantity', 30, 'avgCost', 38)),
  ('shop-1:prod-2', jsonb_build_object('productId', 'prod-2', 'locationId', 'shop-1', 'quantity', 8, 'avgCost', 38)),
  ('wh-1:prod-3', jsonb_build_object('productId', 'prod-3', 'locationId', 'wh-1', 'quantity', 30, 'avgCost', 7)),
  ('shop-1:prod-3', jsonb_build_object('productId', 'prod-3', 'locationId', 'shop-1', 'quantity', 12, 'avgCost', 7))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_accounts (id, data) values
  ('acc-cash', jsonb_build_object('id', 'acc-cash', 'code', '1000', 'name', 'Cash', 'type', 'Assets')),
  ('acc-bank', jsonb_build_object('id', 'acc-bank', 'code', '1010', 'name', 'Bank', 'type', 'Assets')),
  ('acc-ar', jsonb_build_object('id', 'acc-ar', 'code', '1100', 'name', 'Accounts Receivable', 'type', 'Assets')),
  ('acc-loans', jsonb_build_object('id', 'acc-loans', 'code', '1150', 'name', 'Loans Receivable', 'type', 'Assets')),
  ('acc-inventory', jsonb_build_object('id', 'acc-inventory', 'code', '1200', 'name', 'Inventory', 'type', 'Assets')),
  ('acc-ap', jsonb_build_object('id', 'acc-ap', 'code', '2000', 'name', 'Accounts Payable', 'type', 'Liabilities')),
  ('acc-capital', jsonb_build_object('id', 'acc-capital', 'code', '3000', 'name', 'Owner Capital', 'type', 'Equity')),
  ('acc-sales', jsonb_build_object('id', 'acc-sales', 'code', '4000', 'name', 'Sales Revenue', 'type', 'Income')),
  ('acc-cogs', jsonb_build_object('id', 'acc-cogs', 'code', '5000', 'name', 'Cost of Goods Sold', 'type', 'Cost of Goods Sold')),
  ('acc-rent', jsonb_build_object('id', 'acc-rent', 'code', '5100', 'name', 'Rent', 'type', 'Expenses')),
  ('acc-salary', jsonb_build_object('id', 'acc-salary', 'code', '5200', 'name', 'Salaries', 'type', 'Expenses')),
  ('acc-transport', jsonb_build_object('id', 'acc-transport', 'code', '5300', 'name', 'Transport', 'type', 'Expenses'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_sales (id, data) values
  ('sale-1', jsonb_build_object(
    'id', 'sale-1', 'number', 'INV-1001', 'date', to_char(current_date, 'YYYY-MM-DD'),
    'customerId', 'cus-2', 'locationId', 'shop-1', 'sellerId', 'user-seller-1',
    'items', jsonb_build_array(jsonb_build_object('productId', 'prod-1', 'quantity', 2, 'price', 32, 'cost', 18)),
    'total', 64, 'paid', 64, 'status', 'Paid', 'paymentMethod', 'Cash'
  ))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_purchases (id, data) values
  ('pur-1', jsonb_build_object(
    'id', 'pur-1', 'number', 'PO-1001', 'date', to_char(current_date, 'YYYY-MM-DD'), 'locationId', 'wh-1',
    'items', jsonb_build_array(jsonb_build_object('productId', 'prod-2', 'quantity', 10, 'cost', 38, 'sellingPrice', 65)),
    'total', 380, 'paid', 200, 'status', 'Partially Paid'
  ))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_transfers (id, data) values
  ('tr-1', jsonb_build_object('id', 'tr-1', 'number', 'TR-1001', 'date', to_char(current_date, 'YYYY-MM-DD'), 'sourceId', 'wh-1', 'destinationId', 'shop-1', 'productId', 'prod-1', 'quantity', 10, 'status', 'Received', 'notes', 'Opening shop transfer'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_loans (id, data) values
  ('loan-1', jsonb_build_object('id', 'loan-1', 'number', 'LOAN-1001', 'date', to_char(current_date, 'YYYY-MM-DD'), 'dueDate', to_char(current_date + 30, 'YYYY-MM-DD'), 'locationId', 'shop-1', 'customerId', 'cus-2', 'customerName', 'Kwame Auto Garage', 'customerPhone', '+233 24 500 3000', 'description', 'Customer loan', 'amount', 100, 'paid', 30, 'balance', 70, 'method', 'Cash', 'status', 'Outstanding'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_loan_payments (id, data) values
  ('loan-payment-1', jsonb_build_object('id', 'loan-payment-1', 'loanId', 'loan-1', 'date', to_char(current_date, 'YYYY-MM-DD'), 'amount', 20, 'method', 'Cash')),
  ('loan-payment-2', jsonb_build_object('id', 'loan-payment-2', 'loanId', 'loan-1', 'date', to_char(current_date, 'YYYY-MM-DD'), 'amount', 10, 'method', 'Cash'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_customer_balance_payments (id, data) values
  ('balance-payment-1', jsonb_build_object('id', 'balance-payment-1', 'customerId', 'cus-2', 'locationId', 'shop-1', 'date', to_char(current_date, 'YYYY-MM-DD'), 'amount', 10, 'method', 'Cash', 'salesPaid', 0, 'loansPaid', 10, 'otherBalancePaid', 0))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_expenses (id, data) values
  ('exp-1', jsonb_build_object('id', 'exp-1', 'number', 'EXP-1001', 'date', to_char(current_date, 'YYYY-MM-DD'), 'category', 'Rent', 'description', 'Monthly shop rent', 'amount', 300, 'method', 'Cash', 'locationId', 'shop-1'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_journal_entries (id, data) values
  ('jnl-1', jsonb_build_object('id', 'jnl-1', 'date', to_char(current_date, 'YYYY-MM-DD'), 'reference', 'OPEN', 'description', 'Opening owner capital', 'lines', jsonb_build_array(jsonb_build_object('accountId', 'acc-cash', 'debit', 5000, 'credit', 0), jsonb_build_object('accountId', 'acc-capital', 'debit', 0, 'credit', 5000)))),
  ('jnl-2', jsonb_build_object('id', 'jnl-2', 'date', to_char(current_date, 'YYYY-MM-DD'), 'reference', 'INV-1001', 'description', 'Customer sale', 'lines', jsonb_build_array(jsonb_build_object('accountId', 'acc-cash', 'debit', 64, 'credit', 0), jsonb_build_object('accountId', 'acc-sales', 'debit', 0, 'credit', 64)))),
  ('jnl-3', jsonb_build_object('id', 'jnl-3', 'date', to_char(current_date, 'YYYY-MM-DD'), 'reference', 'INV-1001', 'description', 'Cost of goods sold', 'lines', jsonb_build_array(jsonb_build_object('accountId', 'acc-cogs', 'debit', 36, 'credit', 0), jsonb_build_object('accountId', 'acc-inventory', 'debit', 0, 'credit', 36)))),
  ('jnl-4', jsonb_build_object('id', 'jnl-4', 'date', to_char(current_date, 'YYYY-MM-DD'), 'reference', 'EXP-1001', 'description', 'Business expense', 'lines', jsonb_build_array(jsonb_build_object('accountId', 'acc-rent', 'debit', 300, 'credit', 0), jsonb_build_object('accountId', 'acc-cash', 'debit', 0, 'credit', 300)))),
  ('jnl-5', jsonb_build_object('id', 'jnl-5', 'date', to_char(current_date, 'YYYY-MM-DD'), 'reference', 'LOAN-1001', 'description', 'Loan issued to Kwame Auto Garage', 'lines', jsonb_build_array(jsonb_build_object('accountId', 'acc-loans', 'debit', 100, 'credit', 0), jsonb_build_object('accountId', 'acc-cash', 'debit', 0, 'credit', 100))))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_stock_movements (id, data) values
  ('mov-1', jsonb_build_object('id', 'mov-1', 'date', now(), 'productId', 'prod-1', 'sourceId', 'wh-1', 'destinationId', 'wh-1', 'quantity', 50, 'type', 'Opening Balance', 'reference', 'OPEN', 'userId', 'user-admin', 'notes', 'Initial stock')),
  ('mov-2', jsonb_build_object('id', 'mov-2', 'date', now(), 'productId', 'prod-1', 'sourceId', 'wh-1', 'destinationId', 'shop-1', 'quantity', 10, 'type', 'Transfer', 'reference', 'TR-1001', 'userId', 'user-admin', 'notes', 'Opening shop transfer')),
  ('mov-3', jsonb_build_object('id', 'mov-3', 'date', now(), 'productId', 'prod-1', 'sourceId', 'shop-1', 'destinationId', 'Customer', 'quantity', 2, 'type', 'Sale', 'reference', 'INV-1001', 'userId', 'user-seller-1', 'notes', 'Sale completed'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_activity_logs (id, data) values
  ('demo-log-1', jsonb_build_object('id', 'demo-log-1', 'date', now(), 'user', 'System', 'action', 'Demo data initialized', 'record', 'SYSTEM', 'description', 'Starter dataset inserted into Supabase'))
on conflict (id) do update set data = excluded.data;

insert into public.sparee_settings (id, data) values
  ('main', jsonb_build_object('businessName', 'Macquul Spare Parts', 'currency', 'USD', 'address', '12 Industrial Avenue, Accra', 'phone', '+233 30 123 4567', 'email', 'accounts@sparee.com', 'logo', '', 'taxRate', 0, 'lowStockThreshold', 8, 'allowNegativeStock', false, 'invoicePrefix', 'INV', 'theme', 'light'))
on conflict (id) do update set data = excluded.data;
