import { createClient } from '@supabase/supabase-js'

const REMOTE_COLLECTIONS = {
  users: 'sparee_users',
  locations: 'sparee_locations',
  products: 'sparee_products',
  categories: 'sparee_categories',
  brands: 'sparee_brands',
  customers: 'sparee_customers',
  stock: 'sparee_stock',
  sales: 'sparee_sales',
  purchases: 'sparee_purchases',
  transfers: 'sparee_transfers',
  loans: 'sparee_loans',
  loanPayments: 'sparee_loan_payments',
  customerBalancePayments: 'sparee_customer_balance_payments',
  accounts: 'sparee_accounts',
  expenses: 'sparee_expenses',
  journal: 'sparee_journal_entries',
  movements: 'sparee_stock_movements',
  logs: 'sparee_activity_logs',
}
const SETTINGS_TABLE = 'sparee_settings'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null
let persistenceQueue = Promise.resolve()

const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
const today = () => new Date().toISOString().slice(0, 10)

export function emptyDB() {
  return { users: [], warehouses: [], shops: [], locations: [], products: [], categories: [], brands: [], customers: [], stock: [], sales: [], purchases: [], transfers: [], loans: [], loanPayments: [], customerBalancePayments: [], accounts: [], expenses: [], journal: [], movements: [], settings: {}, logs: [] }
}
function normalizeDB(input) {
  const db = structuredClone(input || emptyDB())
  db.users ||= []
  db.products ||= []
  db.categories ||= []
  db.brands ||= []
  db.customers ||= []
  db.stock ||= []
  db.sales ||= []
  db.purchases ||= []
  db.transfers ||= []
  db.expenses ||= []
  db.journal ||= []
  db.movements ||= []
  db.logs ||= []
  db.settings ||= {}
  db.loans ||= []
  db.loanPayments ||= []
  db.customerBalancePayments ||= []
  db.accounts ||= []
  delete db.suppliers
  db.purchases?.forEach((purchase) => { delete purchase.supplierId })
  db.users = db.users.filter((u) => u.role !== 'WAREHOUSE_SELLER' && u.role !== 'WAREHOUSE_ADMIN')
  db.locations ||= [...(db.warehouses || []), ...(db.shops || [])]
  db.warehouses ||= db.locations.filter((location) => location.type === 'warehouse')
  db.shops ||= db.locations.filter((location) => location.type === 'shop')
  const locationMap = new Map([...db.locations, ...db.warehouses, ...db.shops].map((location) => [location.id, location]))
  db.locations = [...locationMap.values()]
  db.warehouses = db.locations.filter((location) => location.type === 'warehouse')
  db.shops = db.locations.filter((location) => location.type === 'shop')
  return db
}

export function isSupabaseConfigured() {
  return Boolean(supabase)
}

export async function initializeDB() {
  if (!supabase) throw new Error('Supabase settings are missing. Restart Vite after updating .env.local.')

  const entries = await Promise.all(Object.entries(REMOTE_COLLECTIONS).map(async ([key, table]) => {
    const data = await readCollection(table)
    return [key, data.map((row) => row.data)]
  }))
  const { data: settingsRows, error: settingsError } = await supabase
    .from(SETTINGS_TABLE)
    .select('data')
    .eq('id', 'main')
    .maybeSingle()
  if (settingsError) throw settingsError

  const remoteState = Object.fromEntries(entries)
  remoteState.settings = settingsRows?.data || {}
  return { db: normalizeDB(remoteState), mode: 'supabase' }
}

async function readCollection(table) {
  const pageSize = 1000
  const records = []
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select('id,data')
      .range(start, start + pageSize - 1)
    if (error) throw error
    records.push(...data)
    if (data.length < pageSize) return records
  }
}

export function saveDB(db, { replaceAll = false } = {}) {
  const snapshot = structuredClone(db)
  if (!supabase) return Promise.resolve(false)

  persistenceQueue = persistenceQueue.catch(() => {}).then(async () => {
    const collections = Object.entries(REMOTE_COLLECTIONS).map(([key, table]) => {
      const rows = (snapshot[key] || []).map((record) => ({
        id: key === 'stock' ? `${record.locationId}:${record.productId}` : String(record.id),
        data: record,
      }))
      return syncCollection(table, rows, replaceAll)
    })
    collections.push(syncCollection(SETTINGS_TABLE, [{ id: 'main', data: snapshot.settings || {} }], replaceAll))
    await Promise.all(collections)
    window.dispatchEvent(new CustomEvent('sparee-db-sync', { detail: { status: 'synced' } }))
    return snapshot
  }).catch((error) => {
    window.dispatchEvent(new CustomEvent('sparee-db-sync', {
      detail: { status: 'error', message: error.message || 'Supabase save failed' },
    }))
    return false
  })
  return persistenceQueue
}

async function syncCollection(table, rows, replaceAll) {
  if (rows.length) {
    const { error: upsertError } = await supabase.from(table).upsert(rows, { onConflict: 'id' })
    if (upsertError) throw upsertError
  }
  if (!replaceAll) return

  const { data: existing, error: readError } = await supabase.from(table).select('id')
  if (readError) throw readError

  const keepIds = new Set(rows.map((row) => row.id))
  const staleIds = existing.map((row) => row.id).filter((id) => !keepIds.has(id))
  if (staleIds.length) {
    const { error: deleteError } = await supabase.from(table).delete().in('id', staleIds)
    if (deleteError) throw deleteError
  }
}

export function addLog(db, user, action, record, description) {
  db.logs.unshift({ id: uid('log'), date: new Date().toISOString(), user: user?.name || 'System', action, record, description })
  db.logs = db.logs.slice(0, 500)
}

function postJournal(db, reference, description, lines) {
  const debit = lines.reduce((s, l) => s + Number(l.debit || 0), 0)
  const credit = lines.reduce((s, l) => s + Number(l.credit || 0), 0)
  if (Math.abs(debit - credit) > 0.005) throw new Error('Journal entry is not balanced')
  db.journal.push({ id: uid('jnl'), date: today(), reference, description, lines })
}

export const repositories = {
  createLocation(db, data, user) {
    if (user?.role !== 'ADMIN') throw new Error('Only an admin can create a shop or warehouse')
    const type = data.type === 'shop' ? 'shop' : 'warehouse'
    const name = String(data.name || '').trim()
    if (!name) throw new Error('Location name is required')
    const location = { ...data, name, type, id: uid(type === 'shop' ? 'shop' : 'wh'), code: data.code || `${type === 'shop' ? 'SHOP' : 'WH'}-${String(db.locations.length + 1).padStart(3, '0')}`, status: 'Active' }
    db.locations.push(location)
    if (location.type === 'shop') db.shops.push(location); else db.warehouses.push(location)
    addLog(db, user, 'Location Created', location.code, `${location.name} was created`)
  },
  createSeller(db, data, user) {
    if (user?.role !== 'ADMIN') throw new Error('Only an admin can register a seller')
    const name = String(data.name || '').trim()
    const username = String(data.username || '').trim().toLowerCase()
    const email = String(data.email || '').trim().toLowerCase()
    const password = String(data.password || '')
    if (!name || !username || !password || !data.locationId) throw new Error('Name, username, password and shop are required')
    if (password.length < 6) throw new Error('Password must be at least 6 characters')
    if (!db.shops.some((shop) => shop.id === data.locationId)) throw new Error('Select a valid shop for this seller')
    if (db.users.some((existing) => existing.username?.toLowerCase() === username)) throw new Error('This username is already in use')
    if (email && db.users.some((existing) => existing.email?.toLowerCase() === email)) throw new Error('This email is already in use')
    const seller = { id: uid('user-seller'), name, username, email, phone: String(data.phone || '').trim(), password, role: 'SELLER', locationId: data.locationId }
    db.users.push(seller)
    addLog(db, user, 'Seller Created', username, `${name} was assigned to ${db.shops.find((shop) => shop.id === data.locationId).name}`)
    return seller
  },
  createCategory(db, data, user) {
    const name = String(data.name || '').trim()
    if (!name) throw new Error('Category name is required')
    if (db.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) throw new Error('This category already exists')
    const category = { id: uid('cat'), name }
    db.categories.push(category)
    addLog(db, user, 'Category Created', category.id, `${category.name} was created`)
  },
  createProduct(db, data, user) {
    const product = { ...data, id: uid('prod'), sku: data.sku || `SKU-${Date.now()}`, status: data.status || 'Active', purchasePrice: Number(data.purchasePrice), sellingPrice: Number(data.sellingPrice), wholesalePrice: Number(data.wholesalePrice || data.sellingPrice * 0.88), minStock: Number(data.minStock || 8) }
    db.products.push(product)
    addLog(db, user, 'Product Created', product.sku, `${product.name} was created`)
  },
  recordPurchase(db, data, user) {
    if (user.role !== 'ADMIN') throw new Error('This role cannot record purchases')
    if (!data.locationId || !data.items?.length) throw new Error('Warehouse and items are required')
    data.items.forEach((item) => {
      if (!db.products.some((product) => product.id === item.productId)) throw new Error('Select a valid product')
      if (!Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0) throw new Error('Quantity must be greater than zero')
      if (!Number.isFinite(Number(item.cost)) || Number(item.cost) < 0) throw new Error('Purchase price must be zero or greater')
      if (item.sellingPrice !== undefined && (!Number.isFinite(Number(item.sellingPrice)) || Number(item.sellingPrice) < 0)) throw new Error('Selling price must be zero or greater')
    })
    const number = `PO-${Date.now().toString().slice(-6)}`
    const total = data.items.reduce((s, i) => s + Number(i.quantity) * Number(i.cost), 0)
    const paid = Number(data.paid ?? 0)
    if (!Number.isFinite(paid) || paid < 0 || paid > total) throw new Error('Amount paid must be between zero and the purchase total')
    data.items.forEach((item) => {
      const product = db.products.find((p) => p.id === item.productId)
      product.purchasePrice = Number(item.cost)
      if (item.sellingPrice !== undefined) product.sellingPrice = Number(item.sellingPrice)
      const line = db.stock.find((s) => s.productId === item.productId && s.locationId === data.locationId)
      if (line) {
        const totalQty = line.quantity + Number(item.quantity)
        line.avgCost = ((line.avgCost * line.quantity) + (Number(item.cost) * Number(item.quantity))) / totalQty
        line.quantity = totalQty
      } else db.stock.push({ productId: item.productId, locationId: data.locationId, quantity: Number(item.quantity), avgCost: Number(item.cost) })
      db.movements.push({ id: uid('mov'), date: new Date().toISOString(), productId: item.productId, sourceId: 'Purchase', destinationId: data.locationId, quantity: Number(item.quantity), type: 'Purchase', reference: number, userId: user.id, notes: 'Stock purchase received' })
    })
    postJournal(db, number, 'Inventory purchase', [
      { accountId: 'acc-inventory', debit: total, credit: 0 },
      { accountId: 'acc-ap', debit: 0, credit: total - paid },
      ...(paid ? [{ accountId: 'acc-cash', debit: 0, credit: paid }] : []),
    ])
    const purchase = { id: uid('pur'), number, date: today(), ...data, total, paid, status: paid >= total ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid' }
    db.purchases.unshift(purchase)
    addLog(db, user, 'Purchase Created', number, `Purchase total ${total}`)
  },
  createTransfer(db, data, user) {
    if (user.role !== 'ADMIN') throw new Error('This role cannot create stock transfers')
    if (!data.sourceId || !data.destinationId || !data.productId || Number(data.quantity) <= 0) throw new Error('Complete transfer information is required')
    const source = db.stock.find((s) => s.productId === data.productId && s.locationId === data.sourceId)
    if (!source || source.quantity < Number(data.quantity)) throw new Error('Insufficient source stock')
    const transfer = { id: uid('tr'), number: `TR-${Date.now().toString().slice(-6)}`, date: data.date || today(), sourceId: data.sourceId, destinationId: data.destinationId, productId: data.productId, quantity: Number(data.quantity), status: 'Pending', notes: data.notes || '' }
    db.transfers.unshift(transfer)
    addLog(db, user, 'Stock Transferred', transfer.number, `Pending transfer created`)
  },
  receiveTransfer(db, transferId, user) {
    if (user.role !== 'ADMIN') throw new Error('This role cannot receive stock transfers')
    const transfer = db.transfers.find((t) => t.id === transferId)
    if (!transfer) throw new Error('Transfer not found')
    if (transfer.status === 'Received' || transfer.status === 'Rejected') throw new Error('Transfer has already been finalized')
    const source = db.stock.find((s) => s.productId === transfer.productId && s.locationId === transfer.sourceId)
    if (!source || source.quantity < transfer.quantity) throw new Error('Insufficient source stock')
    source.quantity -= transfer.quantity
    let destination = db.stock.find((s) => s.productId === transfer.productId && s.locationId === transfer.destinationId)
    if (destination) destination.quantity += transfer.quantity
    else db.stock.push({ productId: transfer.productId, locationId: transfer.destinationId, quantity: transfer.quantity, avgCost: source.avgCost })
    transfer.status = 'Received'
    db.movements.unshift({ id: uid('mov'), date: new Date().toISOString(), productId: transfer.productId, sourceId: transfer.sourceId, destinationId: transfer.destinationId, quantity: transfer.quantity, type: 'Transfer', reference: transfer.number, userId: user.id, notes: transfer.notes })
    addLog(db, user, 'Stock Received', transfer.number, `${transfer.quantity} units moved`)
  },
  adjustStock(db, data, user) {
    if (user.role !== 'ADMIN') throw new Error('This role cannot adjust stock')
    const line = db.stock.find((s) => s.productId === data.productId && s.locationId === data.locationId)
    if (!line) throw new Error('Stock record not found')
    const quantity = Number(data.quantity)
    if (!quantity) throw new Error('Adjustment quantity is required')
    if (line.quantity + quantity < 0 && !db.settings.allowNegativeStock) throw new Error('Adjustment would create negative stock')
    line.quantity += quantity
    const reference = `ADJ-${Date.now().toString().slice(-6)}`
    db.movements.unshift({
      id: uid('mov'), date: new Date().toISOString(), productId: data.productId,
      sourceId: data.locationId, destinationId: data.locationId, quantity: Math.abs(quantity),
      type: data.type || 'Stock Adjustment', reference, userId: user.id,
      notes: data.notes || (quantity > 0 ? 'Stock adjustment increase' : 'Stock adjustment decrease'),
    })
    addLog(db, user, 'Stock Adjusted', reference, `${quantity > 0 ? '+' : ''}${quantity} units`)
  },
  createSale(db, data, user) {
    if (user.role !== 'ADMIN' && user.role !== 'SELLER') throw new Error('This role cannot create sales')
    if (user.role === 'SELLER' && data.locationId !== user.locationId) throw new Error('Seller can only create sales for the assigned shop')
    if (!data.items?.length) throw new Error('Cart is empty')
    if (!data.locationId) throw new Error('A selling location is required')
    const prefix = String(db.settings.invoicePrefix || 'INV').trim() || 'INV'
    const lastNumber = db.sales.reduce((last, sale) => {
      const value = String(sale.number || '')
      if (!value.startsWith(`${prefix}-`)) return last
      const suffix = Number(value.slice(prefix.length + 1))
      return Number.isFinite(suffix) ? Math.max(last, suffix) : last
    }, 1000)
    const number = `${prefix}-${String(lastNumber + 1).padStart(4, '0')}`
    let total = 0
    const resolvedItems = []
    for (const item of data.items) {
      const stock = db.stock.find((s) => s.productId === item.productId && s.locationId === data.locationId)
      if (!stock || stock.quantity < item.quantity) throw new Error(`Insufficient stock for ${db.products.find((p) => p.id === item.productId)?.name}`)
    }
    data.items.forEach((item) => {
      const stock = db.stock.find((s) => s.productId === item.productId && s.locationId === data.locationId)
      const product = db.products.find((p) => p.id === item.productId)
      stock.quantity -= item.quantity
      const cost = stock.avgCost || product.purchasePrice
      const price = Number(item.price || product.sellingPrice)
      total += price * item.quantity
      resolvedItems.push({ productId: item.productId, quantity: item.quantity, price, cost })
      db.movements.unshift({ id: uid('mov'), date: new Date().toISOString(), productId: item.productId, sourceId: data.locationId, destinationId: 'Customer', quantity: item.quantity, type: 'Sale', reference: number, userId: user.id, notes: 'Sale completed' })
    })
    const paid = Number(data.paid || 0)
    if (!Number.isFinite(paid) || paid < 0 || paid > total) throw new Error('Amount paid must be between zero and the sale total')
    const sale = { id: uid('sale'), number, date: today(), customerId: data.customerId || null, customerPhone: String(data.customerPhone || '').trim(), locationId: data.locationId, sellerId: user.id, items: resolvedItems, total, paid, status: paid >= total ? 'Paid' : paid > 0 ? 'Partial' : 'Credit', paymentMethod: data.paymentMethod || 'Cash' }
    db.sales.unshift(sale)
    const cogs = resolvedItems.reduce((s, i) => s + i.cost * i.quantity, 0)
    postJournal(db, number, 'Customer sale', [
      ...(paid > 0 ? [{ accountId: 'acc-cash', debit: paid, credit: 0 }] : []),
      ...(paid < total ? [{ accountId: 'acc-ar', debit: total - paid, credit: 0 }] : []),
      { accountId: 'acc-sales', debit: 0, credit: total },
    ])
    postJournal(db, number, 'Cost of goods sold', [
      { accountId: 'acc-cogs', debit: cogs, credit: 0 },
      { accountId: 'acc-inventory', debit: 0, credit: cogs },
    ])
    const customer = db.customers.find((c) => c.id === sale.customerId)
    if (customer) customer.balance = Number(customer.balance || 0) + (total - paid)
    addLog(db, user, 'Sale Created', number, `Sale total ${total}`)
    return sale
  },
  recordLoan(db, data, user) {
    if (user.role !== 'ADMIN' && user.role !== 'SELLER') throw new Error('This role cannot record loans')
    const customerName = String(data.customerName || '').trim()
    const customerPhone = String(data.customerPhone || '').trim()
    const amount = Number(data.amount)
    if (!customerName || !customerPhone) throw new Error('Customer name and phone number are required')
    if (user.role === 'SELLER' && !user.locationId) throw new Error('Seller is not assigned to a shop')
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Loan amount must be greater than zero')
    const normalizedPhone = customerPhone.replace(/[^\d+]/g, '')
    let customer = db.customers.find((entry) => String(entry.phone || '').replace(/[^\d+]/g, '') === normalizedPhone)
    if (!customer) {
      let customerNumber = db.customers.length + 1
      while (db.customers.some((entry) => entry.code === `CUS-${String(customerNumber).padStart(3, '0')}`)) customerNumber += 1
      customer = { id: uid('cus'), name: customerName, phone: customerPhone, code: `CUS-${String(customerNumber).padStart(3, '0')}`, balance: 0, creditLimit: 0 }
      db.customers.push(customer)
    } else {
      customer.name = customerName
      customer.phone = customerPhone
    }
    const method = data.method === 'Bank' ? 'Bank' : 'Cash'
    const lastNumber = db.loans.reduce((last, loan) => {
      const match = String(loan.number || '').match(/^LOAN-(\d+)$/)
      return match ? Math.max(last, Number(match[1])) : last
    }, 1000)
    const number = `LOAN-${String(lastNumber + 1).padStart(4, '0')}`
    const loan = {
      id: uid('loan'), number, date: data.date || today(), dueDate: data.dueDate || '', locationId: user.role === 'SELLER' ? user.locationId : (data.locationId || null),
      customerId: customer.id, customerName, customerPhone, description: String(data.description || '').trim() || 'Customer loan',
      amount, paid: 0, balance: amount, method, status: 'Outstanding',
    }
    db.loans.unshift(loan)
    customer.balance = Number(customer.balance || 0) + amount
    postJournal(db, number, `Loan issued to ${customer.name}`, [
      { accountId: 'acc-loans', debit: amount, credit: 0 },
      { accountId: method === 'Bank' ? 'acc-bank' : 'acc-cash', debit: 0, credit: amount },
    ])
    addLog(db, user, 'Loan Recorded', number, `${customer.name} owes ${amount}`)
    return loan
  },
  recordLoanPayment(db, loanId, data, user) {
    if (user.role !== 'ADMIN' && user.role !== 'SELLER') throw new Error('This role cannot record loan payments')
    const loan = db.loans.find((entry) => entry.id === loanId)
    if (!loan) throw new Error('Loan not found')
    if (user.role === 'SELLER' && loan.locationId !== user.locationId) throw new Error('Seller can only update loans for the assigned shop')
    const amount = Number(data.amount)
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Payment must be greater than zero')
    if (amount > Number(loan.balance || 0)) throw new Error('Payment cannot be greater than the remaining loan balance')
    const method = data.method === 'Bank' ? 'Bank' : 'Cash'
    const customer = db.customers.find((entry) => entry.id === loan.customerId)
    loan.paid = Number(loan.paid || 0) + amount
    loan.balance = Number(loan.balance || 0) - amount
    loan.status = loan.balance <= 0 ? 'Paid' : 'Outstanding'
    if (customer) customer.balance = Math.max(0, Number(customer.balance || 0) - amount)
    const payment = { id: uid('loan-payment'), loanId, date: data.date || today(), amount, method }
    db.loanPayments.unshift(payment)
    const reference = `PAY-${loan.number}`
    postJournal(db, reference, `Loan payment from ${customer?.name || 'Customer'}`, [
      { accountId: method === 'Bank' ? 'acc-bank' : 'acc-cash', debit: amount, credit: 0 },
      { accountId: 'acc-loans', debit: 0, credit: amount },
    ])
    addLog(db, user, 'Loan Payment Recorded', reference, `Payment ${amount} for ${loan.number}`)
    return payment
  },
  setCustomerBalanceDueDate(db, data, user) {
    if (user.role !== 'ADMIN' && user.role !== 'SELLER') throw new Error('This role cannot change customer due dates')
    const customer = db.customers.find((entry) => entry.id === data.customerId)
    if (!customer) throw new Error('Customer not found')
    if (user.role === 'SELLER') {
      const hasShopBalance = db.sales.some((sale) => sale.customerId === customer.id && sale.locationId === user.locationId && Number(sale.total) > Number(sale.paid)) ||
        db.loans.some((loan) => loan.customerId === customer.id && loan.locationId === user.locationId && Number(loan.balance) > 0)
      if (!hasShopBalance) throw new Error('Seller can only set due dates for balances at the assigned shop')
    }
    const dueDate = String(data.dueDate || '')
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new Error('Enter a valid due date')
    customer.balanceDueDate = dueDate
    addLog(db, user, dueDate ? 'Customer Due Date Set' : 'Customer Due Date Cleared', customer.code, dueDate ? `${customer.name} due date: ${dueDate}` : `${customer.name} due date cleared`)
  },
  recordCustomerBalancePayment(db, data, user) {
    if (user.role !== 'ADMIN' && user.role !== 'SELLER') throw new Error('This role cannot record customer payments')
    const customer = db.customers.find((entry) => entry.id === data.customerId)
    const amount = Number(data.amount)
    if (!customer) throw new Error('Customer not found')
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Payment must be greater than zero')
    const sales = db.sales.filter((sale) => sale.customerId === customer.id && Number(sale.total) > Number(sale.paid) && (user.role !== 'SELLER' || sale.locationId === user.locationId)).sort((a, b) => String(a.date).localeCompare(String(b.date)))
    const loans = db.loans.filter((loan) => loan.customerId === customer.id && Number(loan.balance) > 0 && (user.role !== 'SELLER' || loan.locationId === user.locationId)).sort((a, b) => String(a.date).localeCompare(String(b.date)))
    const salesDue = sales.reduce((sum, sale) => sum + Math.max(0, Number(sale.total) - Number(sale.paid)), 0)
    const loansDue = loans.reduce((sum, loan) => sum + Number(loan.balance || 0), 0)
    const allowedBalance = user.role === 'SELLER' ? salesDue + loansDue : Math.max(Number(customer.balance || 0), salesDue + loansDue)
    if (allowedBalance <= 0) throw new Error('This customer has no outstanding balance')
    if (amount > allowedBalance) throw new Error('Payment cannot be greater than the customer balance')
    let remaining = amount
    let salesPaid = 0
    let loansPaid = 0
    for (const sale of sales) {
      if (remaining <= 0) break
      const due = Math.max(0, Number(sale.total) - Number(sale.paid))
      const applied = Math.min(due, remaining)
      sale.paid = Number(sale.paid || 0) + applied
      sale.status = sale.paid >= sale.total ? 'Paid' : sale.paid > 0 ? 'Partial' : 'Credit'
      remaining -= applied
      salesPaid += applied
    }
    for (const loan of loans) {
      if (remaining <= 0) break
      const applied = Math.min(Number(loan.balance || 0), remaining)
      loan.paid = Number(loan.paid || 0) + applied
      loan.balance = Number(loan.balance || 0) - applied
      loan.status = loan.balance <= 0 ? 'Paid' : 'Outstanding'
      loansPaid += applied
      remaining -= applied
      if (applied > 0) db.loanPayments.unshift({ id: uid('loan-payment'), loanId: loan.id, date: data.date || today(), amount: applied, method: data.method || 'Cash' })
    }
    const otherBalancePaid = Math.max(0, remaining)
    customer.balance = Math.max(0, Number(customer.balance || 0) - amount)
    const method = data.method === 'Bank' ? 'Bank' : 'Cash'
    const payment = { id: uid('balance-payment'), customerId: customer.id, locationId: user.role === 'SELLER' ? user.locationId : null, date: data.date || today(), amount, method, salesPaid, loansPaid, otherBalancePaid }
    db.customerBalancePayments.unshift(payment)
    const reference = uid('BALPAY').toUpperCase()
    const receivablePaid = salesPaid + otherBalancePaid
    postJournal(db, reference, `Balance payment from ${customer.name}`, [
      { accountId: method === 'Bank' ? 'acc-bank' : 'acc-cash', debit: amount, credit: 0 },
      ...(receivablePaid > 0 ? [{ accountId: 'acc-ar', debit: 0, credit: receivablePaid }] : []),
      ...(loansPaid > 0 ? [{ accountId: 'acc-loans', debit: 0, credit: loansPaid }] : []),
    ])
    addLog(db, user, 'Customer Balance Payment', reference, `${customer.name} paid ${amount}`)
    return payment
  },
  recordExpense(db, data, user) {
    if (!data.description || Number(data.amount) <= 0) throw new Error('Description and amount are required')
    const number = `EXP-${Date.now().toString().slice(-6)}`
    const expense = { id: uid('exp'), number, date: data.date || today(), category: data.category, description: data.description, amount: Number(data.amount), method: data.method, locationId: data.locationId }
    db.expenses.unshift(expense)
    const accountMap = { Rent: 'acc-rent', Salaries: 'acc-salary', Transport: 'acc-transport' }
    postJournal(db, number, 'Business expense', [
      { accountId: accountMap[data.category] || 'acc-rent', debit: expense.amount, credit: 0 },
      { accountId: data.method === 'Bank' ? 'acc-bank' : 'acc-cash', debit: 0, credit: expense.amount },
    ])
    addLog(db, user, 'Expense Recorded', number, `${expense.category}: ${expense.amount}`)
  },
}
