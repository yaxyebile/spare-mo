import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes, Navigate, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Warehouse, Store, Package, ShoppingCart, ArrowLeftRight, Users, Truck,
  ReceiptText, Calculator, BarChart3, Settings, LogOut, Search, Bell, Menu, Plus,
  ChevronRight, TrendingUp, TrendingDown, DollarSign, Boxes, AlertTriangle, Printer,
  MoreHorizontal, CreditCard, Banknote, X, Check, Tag
} from 'lucide-react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { emptyDB, saveDB, repositories, addLog, initializeDB, isSupabaseConfigured } from './database'
import { Locations, ShopsSellers, Warehouses, WarehouseDetail, Categories, Customers, Loans, SalesHistory, InvoiceReceipt, Accounting, Expenses, Reports, SettingsPage, Modal } from './pages'
import './styles.css'

const money = (n, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(Number(n || 0))
const qty = (n) => Number(n || 0).toLocaleString()

function App() {
  const [db, setDb] = useState(emptyDB)
  const [dbReady, setDbReady] = useState(false)
  const [connection, setConnection] = useState(isSupabaseConfigured() ? 'connecting' : 'error')
  const [databaseError, setDatabaseError] = useState('')
  const [user, setUser] = useState(null)
  const [sidebar, setSidebar] = useState(false)

  const restoreSession = (remoteDB) => {
    let saved = null
    try { saved = JSON.parse(sessionStorage.getItem('sparee-user') || 'null') } catch { sessionStorage.removeItem('sparee-user') }
    const remoteUser = remoteDB.users.find((item) => item.id === saved?.id && ['ADMIN', 'SELLER'].includes(item.role))
    if (remoteUser) setUser(remoteUser)
    else {
      sessionStorage.removeItem('sparee-user')
      setUser(null)
    }
  }

  useEffect(() => {
    let active = true
    initializeDB().then(({ db: initialDB, mode }) => {
      if (!active) return
      setDb(initialDB)
      restoreSession(initialDB)
      setConnection(mode)
      setDatabaseError('')
      setDbReady(true)
    }).catch((error) => {
      if (!active) return
      setDatabaseError(error.message || 'Could not connect to Supabase')
      setConnection('error')
      setDbReady(false)
    })
    const syncStatus = (event) => {
      if (event.detail?.status === 'error') {
        setConnection('error')
        setDatabaseError(event.detail.message)
      } else {
        setConnection('supabase')
        setDatabaseError('')
      }
    }
    window.addEventListener('sparee-db-sync', syncStatus)
    return () => {
      active = false
      window.removeEventListener('sparee-db-sync', syncStatus)
    }
  }, [])

  const reconnect = () => {
    setDbReady(false)
    setDatabaseError('')
    initializeDB().then(({ db: initialDB, mode }) => {
      setDb(initialDB)
      restoreSession(initialDB)
      setConnection(mode)
      setDatabaseError('')
      setDbReady(true)
    }).catch((error) => {
      setDatabaseError(error.message || 'Could not connect to Supabase')
      setConnection('error')
    })
  }

  const commit = (fn) => {
    const next = structuredClone(db)
    try {
      const result = fn(next)
      saveDB(next)
      setDb(next)
      return result === undefined ? true : result
    } catch (error) {
      alert(error.message)
      return false
    }
  }

  if (!dbReady) return <div className="database-screen"><div className="database-card"><div className="brand-mark">MP</div><h1>{databaseError ? 'Database connection failed' : 'Connecting to Supabase'}</h1><p>{databaseError || 'Loading your business data...'}</p>{databaseError && <button className="primary-btn" onClick={reconnect}>Try again</button>}</div></div>
  if (!user) return <Login db={db} onLogin={(u) => { sessionStorage.setItem('sparee-user', JSON.stringify(u)); setUser(u) }} />

  const logout = () => { sessionStorage.removeItem('sparee-user'); setUser(null) }
  const seller = user.role === 'SELLER'

  return (
    <BrowserRouter>
      <div className="app-shell">
        <aside className={`sidebar ${sidebar ? 'open' : ''}`}>
          <div className="brand"><div className="brand-mark">MP</div><div><strong>Macquul Spare Parts</strong><span>ERP & Accounting</span></div></div>
          <nav>
            <NavGroup label="Workspace">
              <SideLink to="/" icon={LayoutDashboard}>Dashboard</SideLink>
              {!seller && <SideLink to="/inventory" icon={Boxes}>Inventory</SideLink>}
              {user.role==='ADMIN' && <SideLink to="/warehouses" icon={Warehouse}>Warehouses</SideLink>}
              {seller && <SideLink to="/pos" icon={ShoppingCart}>Point of Sale</SideLink>}
              <SideLink to="/sales" icon={ReceiptText}>Sales</SideLink>
              {!seller && <SideLink to="/purchases" icon={Truck}>Purchases</SideLink>}
              {!seller && <SideLink to="/transfers" icon={ArrowLeftRight}>Transfers</SideLink>}
              {user.role==='ADMIN' && <SideLink to="/movements" icon={ArrowLeftRight}>Stock movements</SideLink>}
            </NavGroup>
            <NavGroup label="Management">
              <SideLink to="/products" icon={Package}>Products</SideLink>
              {user.role==='ADMIN' && <SideLink to="/categories" icon={Tag}>Categories</SideLink>}
              <SideLink to="/customers" icon={Users}>Customers</SideLink>
              <SideLink to="/loans" icon={CreditCard}>Loans & balances</SideLink>
              {user.role === 'ADMIN' && <SideLink to="/locations" icon={Warehouse}>Locations</SideLink>}
              {user.role === 'ADMIN' && <SideLink to="/shops-sellers" icon={Store}>Shops & sellers</SideLink>}
              {user.role === 'ADMIN' && <><SideLink to="/accounting" icon={Calculator}>Accounting</SideLink><SideLink to="/expenses" icon={ReceiptText}>Expenses</SideLink></>}
              {user.role === 'ADMIN' && <SideLink to="/reports" icon={BarChart3}>Reports</SideLink>}
            </NavGroup>
            {user.role === 'ADMIN' && <NavGroup label="System"><SideLink to="/settings" icon={Settings}>Settings</SideLink></NavGroup>}
          </nav>
          <div className="sidebar-user"><div className="avatar">{user.name.split(' ').map(x => x[0]).join('')}</div><div><strong>{user.name}</strong><span>{user.role}</span></div><button onClick={logout} title="Logout"><LogOut size={17} /></button></div>
        </aside>
        {sidebar && <div className="scrim" onClick={() => setSidebar(false)} />}
        <main className="main">
          <Topbar user={user} setSidebar={setSidebar} db={db} />
          <div className={`database-status ${connection}`} role="status">{connection === 'supabase' ? 'Supabase connected' : `Supabase sync issue: ${databaseError}`}</div>
          <div className="content">
            <Routes>
              <Route path="/" element={<Dashboard db={db} user={user} />} />
              <Route path="/inventory" element={!seller ? <Inventory db={db} user={user} commit={commit} /> : <Navigate to="/" />} />
              <Route path="/warehouses" element={user.role==='ADMIN' ? <Warehouses db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/warehouses/:warehouseId" element={user.role==='ADMIN' ? <WarehouseDetail db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/pos" element={user.role==='ADMIN'||user.role==='SELLER' ? <POS db={db} user={user} commit={commit} /> : <Navigate to="/" />} />
              <Route path="/sales" element={user.role==='ADMIN'||user.role==='SELLER' ? <SalesHistory db={db} user={user} /> : <Navigate to="/" />} />
              <Route path="/purchases" element={user.role==='ADMIN' ? <Purchases db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/transfers" element={user.role==='ADMIN' ? <Transfers db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/movements" element={user.role==='ADMIN' ? <Movements db={db} user={user} /> : <Navigate to="/" />} />
              <Route path="/products/new" element={user.role==='ADMIN' ? <ProductCreate db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/products" element={<Products db={db} admin={user.role==='ADMIN'} />} />
              <Route path="/categories" element={user.role==='ADMIN' ? <Categories db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/customers" element={<Customers db={db} admin={!seller} />} />
              <Route path="/loans" element={user.role==='ADMIN'||user.role==='SELLER' ? <Loans db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/locations" element={user.role==='ADMIN' ? <Locations db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/shops-sellers" element={user.role==='ADMIN' ? <ShopsSellers db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/accounting" element={!seller ? <Accounting db={db} /> : <Navigate to="/" />} />
              <Route path="/expenses" element={!seller ? <Expenses db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="/reports" element={!seller ? <Reports db={db} /> : <Navigate to="/" />} />
              <Route path="/settings" element={!seller ? <SettingsPage db={db} commit={commit} user={user} /> : <Navigate to="/" />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  )
}

function NavGroup({ label, children }) { return <div className="nav-group"><div className="nav-label">{label}</div>{children}</div> }
function SideLink({ to, icon: Icon, children }) { return <NavLink to={to} end={to === '/'} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Icon size={18} /><span>{children}</span></NavLink> }

function Topbar({ user, setSidebar, db }) {
  return <header className="topbar"><button className="menu-btn" onClick={() => setSidebar(true)}><Menu size={20} /></button><div className="global-search"><Search size={17} /><input placeholder="Search anything..." /><kbd>⌘ K</kbd></div><div className="top-actions"><button className="icon-btn"><Bell size={18} /><i /></button><div className="top-profile"><div className="avatar small">{user.name.split(' ').map(x => x[0]).join('')}</div><div><strong>{user.name}</strong><span>{db.settings.currency} · Ghana</span></div></div></div></header>
}

function Login({ db, onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const loginName = email.trim().toLowerCase()
    const u = db.users.find(x =>
      (x.email?.toLowerCase() === loginName || x.username?.toLowerCase() === loginName) &&
      x.password === password
    )
    if (!u) return setError('Invalid email, username or password')
    onLogin(u)
  }
  return <div className="login-page"><div className="login-panel"><div className="login-brand"><div className="brand-mark">MP</div><div><strong>Macquul Spare Parts</strong><span>ERP & Accounting</span></div></div><div className="login-card"><h1>Welcome back</h1><p>Sign in to manage your spare parts business</p>{error && <div className="alert error">{error}</div>}{!db.users.length && <div className="alert error">No user accounts are stored in Supabase yet. Add your admin account to sparee_users.</div>}<form onSubmit={submit}><label>Email address or username<input value={email} onChange={e => setEmail(e.target.value)} type="text" autoComplete="username" required /></label><label>Password<input value={password} onChange={e => setPassword(e.target.value)} type="password" autoComplete="current-password" required /></label><button className="primary-btn full" type="submit">Sign in</button></form></div></div><div className="login-art"><div className="art-content"><div className="art-tag">PREMIUM BUSINESS SYSTEM</div><h2>Every part.<br/>Every sale.<br/><span>One platform.</span></h2><p>Inventory, point of sale and accounting designed for modern spare parts businesses.</p></div></div></div>
}

function PageHeader({ title, subtitle, action }) {
  return <div className="page-header"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action}</div>
}

function Dashboard({ db, user }) {
  const seller = user.role === 'SELLER'
  const locationId = user.locationId
  const sales = seller ? db.sales.filter(s => s.locationId === locationId) : db.sales
  const totalSales = sales.reduce((s, x) => s + x.total, 0)
  const todayKey = new Date().toISOString().slice(0, 10)
  const todaySales = sales.filter(sale => String(sale.date).slice(0, 10) === todayKey).reduce((sum, sale) => sum + Number(sale.total || 0), 0)
  const warehouseStock = db.stock.filter(s => db.warehouses.some(w => w.id === s.locationId)).reduce((s, x) => s + x.quantity, 0)
  const shopStock = db.stock.filter(s => db.shops.some(w => w.id === s.locationId)).reduce((s, x) => s + x.quantity, 0)
  const inventoryValue = db.stock.reduce((s, x) => s + x.quantity * (x.avgCost || 0), 0)
  const expenses = db.expenses.reduce((s, x) => s + x.amount, 0)
  const cogs = db.sales.flatMap(s => s.items).reduce((s, i) => s + i.cost * i.quantity, 0)
  const grossProfit = totalSales - cogs
  const visibleExpenses = seller ? db.expenses.filter(expense => expense.locationId === locationId) : db.expenses
  const dailyTotals = new Map()
  const addDailyAmount = (date, key, amount) => {
    const dayKey = String(date || '').slice(0, 10)
    if (!dayKey) return
    const row = dailyTotals.get(dayKey) || { sales: 0, expense: 0 }
    row[key] += Number(amount || 0)
    dailyTotals.set(dayKey, row)
  }
  sales.forEach(sale => addDailyAmount(sale.date, 'sales', sale.total))
  visibleExpenses.forEach(expense => addDailyAmount(expense.date, 'expense', expense.amount))
  const chart = Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setHours(12, 0, 0, 0)
    day.setDate(day.getDate() - (6 - index))
    const date = day.toISOString().slice(0, 10)
    return { name: day.toLocaleDateString('en-US', { weekday: 'short' }), ...(dailyTotals.get(date) || { sales: 0, expense: 0 }) }
  })
  const lowStock = db.stock.filter(s => s.quantity < (db.settings.lowStockThreshold || 8) && (!seller || s.locationId === locationId)).length
  const cards = seller ? [
    ['Today’s Sales', money(todaySales, db.settings.currency), TrendingUp, 'green'],
    ['Transactions', sales.length, ReceiptText, 'gold'],
    ['Items Sold', sales.flatMap(s => s.items).reduce((n, i) => n + i.quantity, 0), ShoppingCart, 'blue'],
    ['Shop Stock', qty(shopStock), Boxes, 'purple'],
  ] : [
    ['Sales Today', money(todaySales, db.settings.currency), TrendingUp, 'green'],
    ['Inventory Value', money(inventoryValue, db.settings.currency), Boxes, 'blue'],
    ['Gross Profit', money(grossProfit, db.settings.currency), DollarSign, 'gold'],
    ['Total Expenses', money(expenses, db.settings.currency), TrendingDown, 'red'],
  ]
  return <>
    <PageHeader title={seller ? 'Good to see you' : 'Business Overview'} subtitle={seller ? `Sales performance for ${db.locations.find(l => l.id === locationId)?.name}` : 'Real-time performance across your operations'} action={<button className="secondary-btn" onClick={() => window.print()}><Printer size={16}/> Print report</button>} />
    <div className="stat-grid">{cards.map(([label, value, Icon, color]) => <div className="stat-card" key={label}><div className={`stat-icon ${color}`}><Icon size={20}/></div><div><span>{label}</span><strong>{value}</strong></div><button><MoreHorizontal size={18}/></button></div>)}</div>
    <div className="dashboard-grid">
      <section className="panel chart-panel"><div className="panel-head"><div><h3>Revenue overview</h3><p>Sales and expenses this week</p></div><select><option>This week</option></select></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chart}><defs><linearGradient id="sales" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#203F60" stopOpacity={0.25}/><stop offset="95%" stopColor="#203F60" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f5"/><XAxis dataKey="name" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="sales" stroke="#203F60" strokeWidth={2.5} fill="url(#sales)"/><Area type="monotone" dataKey="expense" stroke="#E6A23C" strokeWidth={2} fill="#E6A23C" fillOpacity={0.12}/></AreaChart></ResponsiveContainer></div></section>
      <section className="panel"><div className="panel-head"><div><h3>Stock health</h3><p>Inventory status</p></div></div><div className="stock-health"><div className="health-ring"><div><strong>{qty(warehouseStock + shopStock)}</strong><span>units</span></div></div><div className="health-list"><div><i className="dot green"/><span>Healthy stock</span><strong>{qty((warehouseStock + shopStock) - lowStock)}</strong></div><div><i className="dot orange"/><span>Low stock</span><strong>{lowStock}</strong></div><div><i className="dot red"/><span>Out of stock</span><strong>{db.stock.filter(s => s.quantity === 0).length}</strong></div></div></div></section>
    </div>
    <div className="dashboard-grid bottom">
      <section className="panel"><div className="panel-head"><div><h3>Recent sales</h3><p>Latest completed transactions</p></div><NavLink to="/pos">View all <ChevronRight size={14}/></NavLink></div><Table headers={['Invoice','Customer','Location','Amount','Status']} rows={sales.slice(0,5).map(s => [s.number, db.customers.find(c=>c.id===s.customerId)?.name || 'Walk-in', db.locations.find(l=>l.id===s.locationId)?.name, money(s.total,db.settings.currency), <Status value={s.status}/>])}/></section>
      <section className="panel"><div className="panel-head"><div><h3>Low stock alerts</h3><p>Products requiring attention</p></div></div><LowStock db={db} seller={seller} locationId={locationId}/></section>
    </div>
  </>
}

function Table({ headers, rows }) {
  return <div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{cell}</td>)}</tr>) : <tr><td colSpan={headers.length}><div className="empty">No records found</div></td></tr>}</tbody></table></div>
}

function Status({ value }) { const cls = String(value).toLowerCase().replace(' ', '-'); return <span className={`status ${cls}`}>{value}</span> }

function LowStock({ db, seller, locationId }) {
  const lines = db.stock.filter(s => s.quantity < (db.settings.lowStockThreshold || 8) && (!seller || s.locationId === locationId)).slice(0,5)
  if (!lines.length) return <div className="empty compact">All stock levels are healthy</div>
  return <div className="alert-list">{lines.map(s => { const p=db.products.find(x=>x.id===s.productId); return <div className="alert-row" key={s.productId+s.locationId}><div className="product-icon"><Package size={17}/></div><div><strong>{p?.name}</strong><span>{db.locations.find(l=>l.id===s.locationId)?.name}</span></div><b>{s.quantity} left</b></div> })}</div>
}

function POS({ db, user, commit }) {
  const seller = user.role === 'SELLER'
  const locationId = seller ? user.locationId : db.shops[0]?.id
  const [search, setSearch] = useState('')
  const [cart, setCart] = useState([])
  const [customerId, setCustomerId] = useState(db.customers[0]?.id || '')
  const [customerPhone, setCustomerPhone] = useState(db.customers[0]?.phone || '')
  const [payment, setPayment] = useState('Cash')
  const [paid, setPaid] = useState('')
  const [message, setMessage] = useState('')
  const [receiptSale, setReceiptSale] = useState(null)
  const products = db.products.filter(p => p.status === 'Active' && (!search || `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(search.toLowerCase())))
  const add = (p) => { setCart(c => { const found=c.find(i=>i.productId===p.id); return found ? c.map(i=>i.productId===p.id ? {...i,quantity:i.quantity+1}:i) : [...c,{productId:p.id,quantity:1,price:p.sellingPrice}] }) }
  const total = cart.reduce((s,i)=>s+i.quantity*Number(i.price),0)
  const checkout = () => {
    if (!cart.length) return setMessage('Add at least one product')
    const sale=commit(next=>repositories.createSale(next,{locationId,customerId,customerPhone,items:cart,paid:paid===''?total:Number(paid),paymentMethod:payment},user))
    if (sale && typeof sale === 'object') {
      setCart([])
      setPaid('')
      setMessage(`Sale ${sale.number} completed; invoice is ready to print`)
      setReceiptSale(sale)
      window.setTimeout(()=>window.print(),400)
    }
  }
  return <><PageHeader title="Point of Sale" subtitle={db.locations.find(l=>l.id===locationId)?.name}/><div className="pos-layout"><section className="pos-products"><div className="pos-search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, SKU or barcode..."/></div><div className="product-grid">{products.slice(0,20).map(p=>{const stock=db.stock.find(s=>s.productId===p.id&&s.locationId===locationId)?.quantity||0;return <button className="pos-product" key={p.id} onClick={()=>add(p)} disabled={stock<=0}><div className="pos-product-icon"><Package size={22}/></div><div><strong>{p.name}</strong><span>{p.sku} · {stock} in stock</span></div><b>{money(p.sellingPrice,db.settings.currency)}</b></button>})}</div></section><aside className="cart-panel"><div className="cart-head"><h3>Current sale</h3><button onClick={()=>setCart([])}>Clear</button></div>{message&&<div className="alert success">{message}</div>}<label>Customer<select value={customerId} onChange={e=>{const nextId=e.target.value;setCustomerId(nextId);setCustomerPhone(db.customers.find(c=>c.id===nextId)?.phone||'')}}><option value="">Walk-in customer</option>{db.customers.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Phone number<input type="tel" inputMode="tel" value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} placeholder="Enter customer phone number"/></label><div className="cart-items">{cart.length?cart.map(i=>{const p=db.products.find(x=>x.id===i.productId);return <div className="cart-row" key={i.productId}><div><strong>{p.name}</strong><span>{money(i.price,db.settings.currency)} each</span></div><div className="qty-control"><button onClick={()=>setCart(c=>c.map(x=>x.productId===i.productId?{...x,quantity:Math.max(1,x.quantity-1)}:x))}>−</button><b>{i.quantity}</b><button onClick={()=>setCart(c=>c.map(x=>x.productId===i.productId?{...x,quantity:x.quantity+1}:x))}>+</button></div><strong>{money(i.quantity*i.price,db.settings.currency)}</strong></div>}):<div className="empty compact">Cart is empty</div>}</div><div className="cart-summary"><div><span>Subtotal</span><strong>{money(total,db.settings.currency)}</strong></div><div><span>Tax</span><strong>{money(0,db.settings.currency)}</strong></div><div className="grand"><span>Total</span><strong>{money(total,db.settings.currency)}</strong></div></div><label>Payment method<select value={payment} onChange={e=>setPayment(e.target.value)}><option>Cash</option><option>Mobile Money</option><option>Bank Transfer</option><option>Other</option></select></label><label>Amount paid<input type="number" min="0" step="0.01" value={paid} onChange={e=>setPaid(e.target.value)} placeholder={total}/></label><button className="checkout-btn" onClick={checkout}><Check size={18}/> Complete sale</button></aside></div>{receiptSale&&<InvoiceReceipt sale={receiptSale} db={db} onClose={()=>setReceiptSale(null)}/>}</>
}

function Inventory({ db, user, commit }) {
  const [location,setLocation]=useState('all')
  const [search,setSearch]=useState('')
  const [adjustOpen,setAdjustOpen]=useState(false)
  const [adjustProduct,setAdjustProduct]=useState(db.products[0]?.id||'')
  const [adjustQuantity,setAdjustQuantity]=useState('')
  const [adjustType,setAdjustType]=useState('Stock Adjustment')
  const [adjustNotes,setAdjustNotes]=useState('')
  const adjustLocation = location
  const submitAdjustment = (e) => {
    e.preventDefault()
    if (adjustLocation==='all') return alert('Select a location before adjusting stock')
    const saved = commit(next => repositories.adjustStock(next,{locationId:adjustLocation,productId:adjustProduct,quantity:Number(adjustQuantity),type:adjustType,notes:adjustNotes},user))
    if (saved) {
      setAdjustOpen(false)
      setAdjustQuantity('')
      setAdjustNotes('')
    }
  }
  const rows=db.stock.filter(s=>(location==='all'||s.locationId===location)&&db.products.find(p=>p.id===s.productId)?.name.toLowerCase().includes(search.toLowerCase())).map(s=>{const p=db.products.find(x=>x.id===s.productId);return [p.name,p.sku,db.locations.find(l=>l.id===s.locationId)?.name,qty(s.quantity),money(s.quantity*(s.avgCost||p.purchasePrice),db.settings.currency),<Status value={s.quantity===0?'Out of stock':s.quantity<(db.settings.lowStockThreshold||8)?'Low stock':'In stock'}/>]})
  return <><PageHeader title="Inventory" subtitle="Stock levels across all warehouses and the shop" action={user.role==='ADMIN'&&<button className="primary-btn" onClick={()=>setAdjustOpen(true)}><Plus size={16}/> Adjust stock</button>}/>{adjustOpen&&<Modal title="Stock adjustment" onClose={()=>setAdjustOpen(false)}><form onSubmit={submitAdjustment} className="form-grid"><label>Location<select value={adjustLocation} onChange={e=>setLocation(e.target.value)}><option value="all">Select location</option>{db.locations.map(l=><option value={l.id} key={l.id}>{l.name}</option>)}</select></label><label>Product<select value={adjustProduct} onChange={e=>setAdjustProduct(e.target.value)}>{db.products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Adjustment type<select value={adjustType} onChange={e=>setAdjustType(e.target.value)}><option>Stock Adjustment</option><option>Damaged Stock</option><option>Lost Stock</option><option>Returned Stock</option></select></label><label>Quantity<input type="number" step="1" value={adjustQuantity} onChange={e=>setAdjustQuantity(e.target.value)} placeholder="Use negative value to decrease" required/></label><label className="span-2">Notes<input value={adjustNotes} onChange={e=>setAdjustNotes(e.target.value)} placeholder="Reason or reference"/></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setAdjustOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Post adjustment</button></div></form></Modal>}<section className="panel"><div className="toolbar"><div className="field-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search inventory"/></div><select value={location} onChange={e=>setLocation(e.target.value)}><option value="all">All locations</option>{db.locations.map(l=><option key={l.id} value={l.id}>{l.name}</option>)}</select></div><Table headers={['Product','SKU','Location','Quantity','Stock value','Status']} rows={rows}/></section></>
}

const rootElement = document.getElementById('root')
const appRoot = rootElement._reactAppRoot || (rootElement._reactAppRoot = createRoot(rootElement))
appRoot.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)

function Movements({ db, user }) {
  const movements = db.movements
  return <>
    <PageHeader title="Stock movements" subtitle="Complete warehouse and shop movement history" />
    <section className="panel"><Table headers={['Reference','Date','Product','Type','Source','Destination','Quantity']} rows={movements.map(m=>[
      m.reference,
      new Date(m.date).toLocaleString(),
      db.products.find(p=>p.id===m.productId)?.name || 'Unknown',
      m.type,
      db.locations.find(l=>l.id===m.sourceId)?.name || m.sourceId,
      db.locations.find(l=>l.id===m.destinationId)?.name || m.destinationId,
      m.quantity,
    ])}/></section>
  </>
}

function Purchases({ db, commit, user }) {
  const [open,setOpen]=useState(false)
  const [locationId,setLocationId]=useState(db.warehouses[0]?.id||'')
  const [productId,setProductId]=useState(db.products[0]?.id||'')
  const [quantity,setQuantity]=useState(10)
  const [cost,setCost]=useState(db.products[0]?.purchasePrice||0)
  const [sellingPrice,setSellingPrice]=useState(db.products[0]?.sellingPrice||0)
  const [paid,setPaid]=useState(0)
  const submit=e=>{
    e.preventDefault()
    const ok=commit(next=>repositories.recordPurchase(next,{locationId,items:[{productId,quantity:Number(quantity),cost:Number(cost),sellingPrice:Number(sellingPrice)}],paid:Number(paid)},user))
    if(ok)setOpen(false)
  }
  const visiblePurchases=db.purchases
  const rows=visiblePurchases.map(p=>[
    p.number,
    p.date,
    db.locations.find(l=>l.id===p.locationId)?.name||'Unknown',
    (p.items||[]).map(item=>`${db.products.find(product=>product.id===item.productId)?.name||'Product'} x ${item.quantity}`).join(', '),
    (p.items||[]).map(item=>`${money(item.cost,db.settings.currency)} buy / ${money(item.sellingPrice??db.products.find(product=>product.id===item.productId)?.sellingPrice,db.settings.currency)} sell`).join(', '),
    money(p.total,db.settings.currency),
    money(p.paid,db.settings.currency),
    <Status value={p.status}/> ,
  ])
  return <>
    <PageHeader title="Purchases" subtitle="Receive goods and record purchase and selling prices" action={<button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={16}/> New purchase</button>}/>
    {open&&<Modal title="Record stock purchase" onClose={()=>setOpen(false)}><form onSubmit={submit} className="form-grid">
      <label>Warehouse<select value={locationId} onChange={e=>setLocationId(e.target.value)} required>{db.warehouses.map(w=><option value={w.id} key={w.id}>{w.name}</option>)}</select></label>
      <label>Product<select value={productId} onChange={e=>{const product=db.products.find(p=>p.id===e.target.value);setProductId(e.target.value);setCost(product?.purchasePrice||0);setSellingPrice(product?.sellingPrice||0)}} required>{db.products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label>
      <label>Quantity<input type="number" min="1" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)} required/></label>
      <label>Purchase price per unit<input type="number" min="0" step="0.01" value={cost} onChange={e=>setCost(e.target.value)} required/></label>
      <label>Selling price per unit<input type="number" min="0" step="0.01" value={sellingPrice} onChange={e=>setSellingPrice(e.target.value)} required/></label>
      <label>Amount paid<input type="number" min="0" step="0.01" value={paid} onChange={e=>setPaid(e.target.value)} required/></label>
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setOpen(false)}>Cancel</button><button className="primary-btn" type="submit">Add stock to warehouse</button></div>
    </form></Modal>}
    <section className="panel"><Table headers={['Purchase','Date','Warehouse','Items','Unit buy / sell','Total cost','Paid','Status']} rows={rows}/></section>
  </>
}

function Transfers({ db, commit, user }) {
  const [open,setOpen]=useState(false)
  const [sourceId,setSourceId]=useState(db.warehouses[0]?.id||'')
  const [destinationId,setDestinationId]=useState(db.shops[0]?.id||'')
  const [productId,setProductId]=useState(db.products[0]?.id||'')
  const [quantity,setQuantity]=useState(10)
  const submit=e=>{e.preventDefault();commit(next=>repositories.createTransfer(next,{sourceId,destinationId,productId,quantity:Number(quantity),notes:'Transfer request'},user));setOpen(false)}
  const warehouseOptions = db.warehouses
  const visibleTransfers = db.transfers
  return <><PageHeader title="Stock transfers" subtitle="Move inventory from warehouses to retail shops" action={<button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={16}/> New transfer</button>}/>{open&&<Modal title="Create stock transfer" onClose={()=>setOpen(false)}><form onSubmit={submit} className="form-grid"><label>Source warehouse<select value={sourceId} onChange={e=>setSourceId(e.target.value)}>{warehouseOptions.map(w=><option value={w.id} key={w.id}>{w.name}</option>)}</select></label><label>Destination shop<select value={destinationId} onChange={e=>setDestinationId(e.target.value)}>{db.shops.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></label><label>Product<select value={productId} onChange={e=>setProductId(e.target.value)}>{db.products.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}</select></label><label>Quantity<input type="number" min="1" value={quantity} onChange={e=>setQuantity(e.target.value)} required/></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Create transfer</button></div></form></Modal>}<section className="panel"><Table headers={['Transfer','Date','Source','Destination','Product','Quantity','Status','Action']} rows={visibleTransfers.map(t=>[t.number,t.date,db.locations.find(l=>l.id===t.sourceId)?.name,db.locations.find(l=>l.id===t.destinationId)?.name,db.products.find(p=>p.id===t.productId)?.name,qty(t.quantity),<Status value={t.status}/>,t.status==='Received'?<span>—</span>:<button className="table-action" onClick={()=>commit(next=>repositories.receiveTransfer(next,t.id,user))}>Receive</button>])}/></section></>
}

function Products({ db, admin }) {
  const navigate=useNavigate()
  const [search,setSearch]=useState('')
  const [categoryFilter,setCategoryFilter]=useState('all')
  const rows=db.products.filter(p=>(categoryFilter==='all'||p.categoryId===categoryFilter)&&(p.name.toLowerCase().includes(search.toLowerCase())||p.sku.toLowerCase().includes(search.toLowerCase()))).map(p=>[p.name,p.sku,p.barcode,db.categories.find(c=>c.id===p.categoryId)?.name,money(p.purchasePrice,db.settings.currency),money(p.sellingPrice,db.settings.currency),<Status value={p.status}/>])
  return <><PageHeader title="Products" subtitle="Parts catalog and pricing" action={admin?<button className="primary-btn" onClick={()=>navigate('/products/new')}><Plus size={16}/> Add product</button>:null}/><section className="panel"><div className="toolbar"><div className="field-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search products"/></div><select value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All categories</option>{db.categories.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></div><Table headers={['Product','SKU','Barcode','Category','Purchase','Selling','Status']} rows={rows}/></section></>
}

function ProductCreate({db,commit,user}) {
  const navigate=useNavigate()
  const [form,setForm]=useState({name:'',sku:'',barcode:'',categoryId:db.categories[0]?.id||'',brandId:db.brands[0]?.id||'',purchasePrice:'',sellingPrice:'',wholesalePrice:'',minStock:'8',unit:'Piece',status:'Active'})
  const submit=e=>{
    e.preventDefault()
    if(commit(next=>repositories.createProduct(next,form,user)))navigate('/products')
  }
  return <>
    <PageHeader title="Add product" subtitle="Create a catalog item and assign it to a category" action={<button type="button" className="secondary-btn" onClick={()=>navigate('/products')}>Back to products</button>}/>
    <section className="panel"><form onSubmit={submit} className="form-grid">
      <label>Product name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required autoFocus/></label>
      <label>SKU<input value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})} required/></label>
      <label>Barcode<input value={form.barcode} onChange={e=>setForm({...form,barcode:e.target.value})}/></label>
      <label>Category<select value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})} required>{db.categories.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
      <label>Brand<select value={form.brandId} onChange={e=>setForm({...form,brandId:e.target.value})}>{db.brands.map(b=><option value={b.id} key={b.id}>{b.name}</option>)}</select></label>
      <label>Unit<input value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}/></label>
      <label>Minimum stock<input type="number" min="0" step="1" value={form.minStock} onChange={e=>setForm({...form,minStock:e.target.value})}/></label>
      <label>Purchase price<input type="number" min="0" step="0.01" value={form.purchasePrice} onChange={e=>setForm({...form,purchasePrice:e.target.value})} required/></label>
      <label>Selling price<input type="number" min="0" step="0.01" value={form.sellingPrice} onChange={e=>setForm({...form,sellingPrice:e.target.value})} required/></label>
      <label>Wholesale price<input type="number" min="0" step="0.01" value={form.wholesalePrice} onChange={e=>setForm({...form,wholesalePrice:e.target.value})}/></label>
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>navigate('/products')}>Cancel</button><button type="submit" className="primary-btn">Create product</button></div>
    </form></section>
  </>
}
