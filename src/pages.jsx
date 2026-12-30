import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Search, Package, X, Check, ChevronRight, Printer, Download } from 'lucide-react'
import { repositories } from './database'

const money=(n,c='USD')=>new Intl.NumberFormat('en-US',{style:'currency',currency:c,maximumFractionDigits:0}).format(Number(n||0))

export function PageHeader({title,subtitle,action}){return <div className="page-header"><div><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>}
export function Table({headers,rows}){return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((row,i)=><tr key={i}>{row.map((c,j)=><td key={j}>{c}</td>)}</tr>):<tr><td colSpan={headers.length}><div className="empty">No records found</div></td></tr>}</tbody></table></div>}
export function Status({value}){return <span className={`status ${String(value).toLowerCase().replaceAll(' ','-')}`}>{value}</span>}
export function Modal({title,onClose,children}){return <div className="modal-backdrop"><div className="modal"><div className="modal-head"><h3>{title}</h3><button onClick={onClose}><X size={18}/></button></div>{children}</div></div>}

export function Locations({db,commit,user}) {
  const [open,setOpen]=useState(false)
  const [form,setForm]=useState({name:'',code:'',location:'',address:'',phone:'',type:'warehouse',description:''})
  const submit=e=>{e.preventDefault();commit(next=>repositories.createLocation(next,form,user));setOpen(false)}
  return <><PageHeader title="Locations" subtitle={`${db.warehouses.length} warehouses and ${db.shops.length} shops`} action={<button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={16}/> Add location</button>}/>{open&&<Modal title="Create location" onClose={()=>setOpen(false)}><form onSubmit={submit} className="form-grid"><label>Name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required/></label><label>Code<input value={form.code} onChange={e=>setForm({...form,code:e.target.value})}/></label><label>Type<select value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="warehouse">Warehouse</option></select></label><label>Area<input value={form.location} onChange={e=>setForm({...form,location:e.target.value})} required/></label><label>Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Create location</button></div></form></Modal>}<section className="panel"><Table headers={['Location','Code','Type','Area','Phone','Status']} rows={db.locations.map(l=>[l.name,l.code,l.type==='shop'?'Shop':'Warehouse',l.location,l.phone,<Status value={l.status||'Active'} />])}/></section></>
}

export function ShopsSellers({db,commit,user}) {
  const [shopOpen,setShopOpen]=useState(false)
  const [sellerOpen,setSellerOpen]=useState(false)
  const [shopForm,setShopForm]=useState({name:'',code:'',location:'',address:'',phone:''})
  const [sellerForm,setSellerForm]=useState({name:'',username:'',email:'',phone:'',password:'',locationId:db.shops[0]?.id||''})
  const createShop=e=>{
    e.preventDefault()
    if(commit(next=>repositories.createLocation(next,{...shopForm,type:'shop'},user))){
      setShopForm({name:'',code:'',location:'',address:'',phone:''})
      setShopOpen(false)
    }
  }
  const createSeller=e=>{
    e.preventDefault()
    if(commit(next=>repositories.createSeller(next,sellerForm,user))){
      setSellerForm({name:'',username:'',email:'',phone:'',password:'',locationId:db.shops[0]?.id||''})
      setSellerOpen(false)
    }
  }
  const shopRows=db.shops.map(shop=>[
    shop.name,
    shop.code,
    shop.location||shop.address||'—',
    shop.phone||'—',
    db.users.filter(seller=>seller.role==='SELLER'&&seller.locationId===shop.id).length,
    db.stock.filter(line=>line.locationId===shop.id).reduce((sum,line)=>sum+Number(line.quantity||0),0),
    <Status value={shop.status||'Active'} />,
  ])
  const sellerRows=db.users.filter(seller=>seller.role==='SELLER').map(seller=>[
    seller.name,
    seller.username||'—',
    seller.email||'—',
    seller.phone||'—',
    db.shops.find(shop=>shop.id===seller.locationId)?.name||'Shop not assigned',
  ])
  return <>
    <PageHeader title="Shops & sellers" subtitle="Register company shops and assign sellers to the shop where they work" action={<div className="page-actions"><button className="secondary-btn" onClick={()=>setShopOpen(true)}><Plus size={16}/> Add shop</button><button className="primary-btn" onClick={()=>setSellerOpen(true)} disabled={!db.shops.length}><Plus size={16}/> Add seller</button></div>} />
    <section className="panel management-panel"><div className="panel-head"><div><h3>Company shops</h3><p>{db.shops.length} registered {db.shops.length===1?'shop':'shops'}</p></div></div><Table headers={['Shop','Code','Area','Phone','Sellers','Stock units','Status']} rows={shopRows}/></section>
    <section className="panel management-panel"><div className="panel-head"><div><h3>Registered sellers</h3><p>Seller accounts and their assigned shops</p></div></div><Table headers={['Seller','Username','Email','Phone','Assigned shop']} rows={sellerRows}/></section>
    {shopOpen&&<Modal title="Register company shop" onClose={()=>setShopOpen(false)}><form onSubmit={createShop} className="form-grid"><label>Shop name<input value={shopForm.name} onChange={e=>setShopForm({...shopForm,name:e.target.value})} required/></label><label>Shop code<input value={shopForm.code} onChange={e=>setShopForm({...shopForm,code:e.target.value})} placeholder="Generated if empty"/></label><label>Area<input value={shopForm.location} onChange={e=>setShopForm({...shopForm,location:e.target.value})} required/></label><label>Phone<input type="tel" value={shopForm.phone} onChange={e=>setShopForm({...shopForm,phone:e.target.value})}/></label><label className="span-2">Address<input value={shopForm.address} onChange={e=>setShopForm({...shopForm,address:e.target.value})}/></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setShopOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Save shop</button></div></form></Modal>}
    {sellerOpen&&<Modal title="Register seller" onClose={()=>setSellerOpen(false)}><form onSubmit={createSeller} className="form-grid"><label>Seller name<input value={sellerForm.name} onChange={e=>setSellerForm({...sellerForm,name:e.target.value})} required/></label><label>Username<input value={sellerForm.username} onChange={e=>setSellerForm({...sellerForm,username:e.target.value})} autoComplete="off" required/></label><label>Email<input type="email" value={sellerForm.email} onChange={e=>setSellerForm({...sellerForm,email:e.target.value})}/></label><label>Phone<input type="tel" value={sellerForm.phone} onChange={e=>setSellerForm({...sellerForm,phone:e.target.value})}/></label><label>Password<input type="password" minLength="6" value={sellerForm.password} onChange={e=>setSellerForm({...sellerForm,password:e.target.value})} autoComplete="new-password" required/></label><label>Assigned shop<select value={sellerForm.locationId} onChange={e=>setSellerForm({...sellerForm,locationId:e.target.value})} required>{db.shops.map(shop=><option value={shop.id} key={shop.id}>{shop.name}</option>)}</select></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setSellerOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Save seller</button></div></form></Modal>}
  </>
}

export function Categories({db,commit,user}) {
  const [open,setOpen]=useState(false)
  const [name,setName]=useState('')
  const submit=e=>{
    e.preventDefault()
    const ok=commit(next=>repositories.createCategory(next,{name},user))
    if(ok){setOpen(false);setName('')}
  }
  return <>
    <PageHeader title="Product categories" subtitle="Create groups to organize the parts catalog" action={<button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={16}/> Add category</button>}/>
    {open&&<Modal title="Create product category" onClose={()=>setOpen(false)}><form onSubmit={submit} className="form-grid"><label className="span-2">Category name<input value={name} onChange={e=>setName(e.target.value)} placeholder="For example, Engine Parts" required autoFocus/></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Save category</button></div></form></Modal>}
    {db.categories.length===0?<section className="panel"><div className="empty">No categories yet. Add a category to organize products.</div></section>:<div className="category-grid">{db.categories.map(category=>{
      const products=db.products.filter(product=>product.categoryId===category.id)
      return <article className="category-card" key={category.id}><div className="category-mark"><Package size={19}/></div><div className="category-card-copy"><h3>{category.name}</h3><p>{products.length} {products.length===1?'product':'products'}</p></div><strong>{products.length}</strong></article>
    })}</div>}
  </>
}

export function Warehouses({db}) {
  const navigate=useNavigate()
  return <>
    <PageHeader title="Warehouses" subtitle="Choose a warehouse to view its inventory and manage stock" />
    {db.warehouses.length===0?<section className="panel"><div className="empty">No warehouses have been added yet.</div></section>:<div className="warehouse-grid">{db.warehouses.map(warehouse=>{
      const lines=db.stock.filter(s=>s.locationId===warehouse.id)
      const totalUnits=lines.reduce((sum,line)=>sum+Number(line.quantity||0),0)
      const stockValue=lines.reduce((sum,line)=>sum+Number(line.quantity||0)*Number(line.avgCost||db.products.find(p=>p.id===line.productId)?.purchasePrice||0),0)
      return <section className="warehouse-card" key={warehouse.id}>
        <button className="warehouse-card-toggle" type="button" aria-label={`Open ${warehouse.name}`} onClick={()=>navigate(`/warehouses/${warehouse.id}`)}>
          <div className="warehouse-card-head"><div><span className="warehouse-eyebrow">WAREHOUSE</span><h3>{warehouse.name}</h3><p>{warehouse.location||warehouse.address||'Location not set'}</p></div><ChevronRight className="warehouse-open-chevron" size={20}/></div>
          <div className="warehouse-summary"><div><span>Product types</span><strong>{lines.length}</strong></div><div><span>Total units</span><strong>{totalUnits.toLocaleString()}</strong></div><div><span>Stock value</span><strong>{money(stockValue,db.settings.currency)}</strong></div></div>
          <div className="warehouse-open-hint">Open warehouse</div>
        </button>
      </section>
    })}</div>}
  </>
}

export function WarehouseDetail({db,commit,user}) {
  const {warehouseId}=useParams()
  const navigate=useNavigate()
  const warehouse=db.warehouses.find(w=>w.id===warehouseId)
  if(!warehouse)return <><PageHeader title="Warehouse not found" subtitle="The selected warehouse could not be found." action={<button className="secondary-btn" onClick={()=>navigate('/warehouses')}>Back to warehouses</button>}/></>
  return <WarehouseWorkspace key={warehouse.id} db={db} commit={commit} user={user} warehouse={warehouse} onBack={()=>navigate('/warehouses')} />
}

function WarehouseWorkspace({db,commit,user,warehouse,onBack}) {
  const [receiveOpen,setReceiveOpen]=useState(false)
  const [transferOpen,setTransferOpen]=useState(false)
  const [receiveForm,setReceiveForm]=useState({productId:db.products[0]?.id||'',quantity:'1',cost:String(db.products[0]?.purchasePrice||0),sellingPrice:String(db.products[0]?.sellingPrice||0),paid:'0'})
  const [transferForm,setTransferForm]=useState({shopId:db.shops[0]?.id||'',productId:db.products[0]?.id||'',quantity:'1'})
  const lines=db.stock.filter(s=>s.locationId===warehouse.id)
  const totalUnits=lines.reduce((sum,line)=>sum+Number(line.quantity||0),0)
  const stockValue=lines.reduce((sum,line)=>sum+Number(line.quantity||0)*Number(line.avgCost||db.products.find(p=>p.id===line.productId)?.purchasePrice||0),0)
  const pendingTransfers=db.transfers.filter(t=>t.sourceId===warehouse.id&&t.status==='Pending')

  const submitReceive=(e)=>{
    e.preventDefault()
    const ok=commit(next=>repositories.recordPurchase(next,{locationId:warehouse.id,items:[{productId:receiveForm.productId,quantity:Number(receiveForm.quantity),cost:Number(receiveForm.cost),sellingPrice:Number(receiveForm.sellingPrice)}],paid:Number(receiveForm.paid)},user))
    if(ok)setReceiveOpen(false)
  }
  const submitTransfer=(e)=>{
    e.preventDefault()
    const ok=commit(next=>repositories.createTransfer(next,{sourceId:warehouse.id,destinationId:transferForm.shopId,productId:transferForm.productId,quantity:Number(transferForm.quantity),notes:'Warehouse to shop transfer'},user))
    if(ok)setTransferOpen(false)
  }

  return <>
    <button className="secondary-btn warehouse-back-button" onClick={onBack}>Back to warehouses</button>
    <PageHeader title={warehouse.name} subtitle={`${warehouse.location||warehouse.address||'Location not set'} · ${totalUnits.toLocaleString()} units · Stock value ${money(stockValue,db.settings.currency)}`} action={<div className="warehouse-card-actions"><button className="secondary-btn" onClick={()=>setReceiveOpen(true)}>Receive stock</button><button className="primary-btn" onClick={()=>setTransferOpen(true)} disabled={!db.shops.length}>Transfer to shop</button></div>} />
    <section className="warehouse-card">
      <div className="warehouse-section-head"><div><span className="warehouse-eyebrow">INVENTORY</span><h3>Items in this warehouse</h3><p>{lines.length} product types</p></div></div>
      {lines.length===0?<div className="empty compact">No stock in this warehouse yet.</div>:<div className="warehouse-stock-grid">{lines.map(line=>{
        const product=db.products.find(p=>p.id===line.productId)
        if(!product)return null
        const unitCost=line.avgCost||product.purchasePrice
        const stockStatus=line.quantity===0?'Out of stock':line.quantity<(db.settings.lowStockThreshold||8)?'Low stock':'In stock'
        return <article className="warehouse-stock-card" key={`${line.locationId}-${line.productId}`}>
          <div className="warehouse-stock-title"><div><h4>{product.name}</h4><span>{product.sku}</span></div><Status value={stockStatus}/></div>
          <div className="warehouse-stock-metrics"><div><span>Quantity</span><strong>{Number(line.quantity||0).toLocaleString()}</strong></div><div><span>Average cost</span><strong>{money(unitCost,db.settings.currency)}</strong></div><div><span>Stock value</span><strong>{money(line.quantity*unitCost,db.settings.currency)}</strong></div></div>
        </article>
      })}</div>}
    </section>
    <section className="warehouse-transfers-section" style={{marginTop:14}}>
      <div className="warehouse-section-head"><div><span className="warehouse-eyebrow">STOCK FLOW</span><h3>Transfers awaiting receipt</h3><p>Confirm arrival to update this warehouse and the shop.</p></div></div>
      {pendingTransfers.length===0?<div className="empty compact">No transfers are waiting for receipt.</div>:<div className="warehouse-transfer-grid">{pendingTransfers.map(t=><article className="warehouse-transfer-card" key={t.id}>
        <div className="warehouse-transfer-title"><div><span className="warehouse-eyebrow">{t.number}</span><h4>{db.products.find(p=>p.id===t.productId)?.name||'Unknown product'}</h4></div><Status value={t.status}/></div>
        <div className="warehouse-transfer-details"><div><span>From</span><strong>{warehouse.name}</strong></div><div><span>To</span><strong>{db.locations.find(l=>l.id===t.destinationId)?.name||'Unknown'}</strong></div><div><span>Quantity</span><strong>{Number(t.quantity||0).toLocaleString()}</strong></div><div><span>Date</span><strong>{t.date}</strong></div></div>
        <button className="primary-btn" onClick={()=>commit(next=>repositories.receiveTransfer(next,t.id,user))}>Receive transfer</button>
      </article>)}</div>}
    </section>
    {receiveOpen&&<Modal title="Receive stock into warehouse" onClose={()=>setReceiveOpen(false)}>
      <form onSubmit={submitReceive} className="form-grid">
        <label>Warehouse<input value={warehouse.name} readOnly/></label>
        <label>Product<select value={receiveForm.productId} onChange={e=>{const product=db.products.find(p=>p.id===e.target.value);setReceiveForm({...receiveForm,productId:e.target.value,cost:String(product?.purchasePrice||0),sellingPrice:String(product?.sellingPrice||0)})}} required>{db.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Quantity<input type="number" min="1" step="1" value={receiveForm.quantity} onChange={e=>setReceiveForm({...receiveForm,quantity:e.target.value})} required/></label>
        <label>Purchase price per unit<input type="number" min="0" step="0.01" value={receiveForm.cost} onChange={e=>setReceiveForm({...receiveForm,cost:e.target.value})} required/></label>
        <label>Selling price per unit<input type="number" min="0" step="0.01" value={receiveForm.sellingPrice} onChange={e=>setReceiveForm({...receiveForm,sellingPrice:e.target.value})} required/></label>
        <label>Amount paid<input type="number" min="0" step="0.01" value={receiveForm.paid} onChange={e=>setReceiveForm({...receiveForm,paid:e.target.value})} required/></label>
        <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setReceiveOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Add to inventory</button></div>
      </form>
    </Modal>}
    {transferOpen&&<Modal title="Transfer warehouse stock to shop" onClose={()=>setTransferOpen(false)}>
      <form onSubmit={submitTransfer} className="form-grid">
        <label>Source warehouse<input value={warehouse.name} readOnly/></label>
        <label>Destination shop<select value={transferForm.shopId} onChange={e=>setTransferForm({...transferForm,shopId:e.target.value})} required>{db.shops.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label>Product<select value={transferForm.productId} onChange={e=>setTransferForm({...transferForm,productId:e.target.value})} required>{db.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Quantity<input type="number" min="1" step="1" value={transferForm.quantity} onChange={e=>setTransferForm({...transferForm,quantity:e.target.value})} required/></label>
        <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setTransferOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Create transfer</button></div>
      </form>
    </Modal>}
  </>
}

export function Customers({db,admin}) {
  const [search,setSearch]=useState('')
  const rows=db.customers.filter(c=>c.name.toLowerCase().includes(search.toLowerCase())).map(c=>[c.code,c.name,c.phone||'—',money(c.balance||0,db.settings.currency),money(c.creditLimit||0,db.settings.currency),<Status value={(c.balance||0)>0?'Balance due':'Clear'} />])
  return <><PageHeader title="Customers" subtitle="Customer accounts and outstanding balances"/><section className="panel"><div className="toolbar"><div className="field-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search customers"/></div></div><Table headers={['Code','Customer','Phone','Balance','Credit limit','Status']} rows={rows}/></section></>
}

export function SalesHistory({db,user}) {
  const [search,setSearch]=useState('')
  const [selectedSaleId,setSelectedSaleId]=useState('')
  const [printingAll,setPrintingAll]=useState(false)
  const sales=user.role==='SELLER'?db.sales.filter(sale=>sale.locationId===user.locationId):db.sales
  const visibleSales=sales.filter(sale=>{
    const customer=db.customers.find(c=>c.id===sale.customerId)
    const query=search.toLowerCase()
    return sale.number.toLowerCase().includes(query)||(customer?.name||'').toLowerCase().includes(query)||String(sale.customerPhone||'').toLowerCase().includes(query)
  })
  const selectedSale=sales.find(sale=>sale.id===selectedSaleId)
  const totalUnits=sales.reduce((sum,sale)=>sum+sale.items.reduce((itemSum,item)=>itemSum+Number(item.quantity||0),0),0)
  const totalSales=sales.reduce((sum,sale)=>sum+Number(sale.total||0),0)
  const totalPaid=sales.reduce((sum,sale)=>sum+Number(sale.paid||0),0)
  const totalBalance=sales.reduce((sum,sale)=>sum+Math.max(0,Number(sale.total||0)-Number(sale.paid||0)),0)
  const saleItemsText=sale=>(sale.items||[]).map(item=>{
    const product=db.products.find(p=>p.id===item.productId)
    return `${product?.name||'Product'} (${product?.sku||''}) x ${item.quantity} @ ${money(item.price,db.settings.currency)}`
  }).join('; ')
  const downloadSalesExcel=()=>{
    const headers=['Invoice number','Date','Customer','Phone number','Shop','Products sold','Total units','Sale total','Amount paid','Balance due','Payment method','Status']
    const records=sales.map(sale=>[
      sale.number,
      sale.date,
      db.customers.find(c=>c.id===sale.customerId)?.name||'Walk-in Customer',
      sale.customerPhone||'',
      db.locations.find(l=>l.id===sale.locationId)?.name||'Unknown',
      saleItemsText(sale),
      sale.items.reduce((sum,item)=>sum+Number(item.quantity||0),0),
      Number(sale.total||0),
      Number(sale.paid||0),
      Math.max(0,Number(sale.total||0)-Number(sale.paid||0)),
      sale.paymentMethod||'Cash',
      sale.status||'',
    ])
    records.push(['TOTAL','','','','','',totalUnits,totalSales,totalPaid,totalBalance,'',''])
    const csvCell=value=>{
      let text=String(value??'')
      if(typeof value==='string'&&/^[=+@\-]/.test(text))text=`'${text}`
      return `"${text.replaceAll('"','""')}"`
    }
    const csv='\uFEFF'+[headers,...records].map(row=>row.map(csvCell).join(',')).join('\r\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url
    link.download=`sales-report-${new Date().toISOString().slice(0,10)}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const printAllSales=()=>{
    setPrintingAll(true)
    window.setTimeout(()=>{
      document.body.classList.add('print-sales-report')
      window.print()
      document.body.classList.remove('print-sales-report')
      setPrintingAll(false)
    },100)
  }
  const rows=visibleSales.map(sale=>{
    const balance=Math.max(0,Number(sale.total||0)-Number(sale.paid||0))
    return [sale.number,sale.date,db.customers.find(c=>c.id===sale.customerId)?.name||'Walk-in Customer',sale.customerPhone||'—',db.locations.find(l=>l.id===sale.locationId)?.name||'Unknown',sale.items.reduce((sum,item)=>sum+Number(item.quantity||0),0),money(sale.total,db.settings.currency),money(sale.paid,db.settings.currency),money(balance,db.settings.currency),<Status value={sale.status}/>,<button className="table-action" onClick={()=>setSelectedSaleId(sale.id)}>Invoice</button>]
  })
  return <>
    <PageHeader title="Sales" subtitle={user.role==='SELLER'?'Sales recorded at your shop':'All recorded sales and invoices'} action={<div className="sales-export-actions"><button className="secondary-btn" onClick={printAllSales} disabled={!sales.length}><Printer size={15}/> Print / Save PDF</button><button className="primary-btn" onClick={downloadSalesExcel} disabled={!sales.length}><Download size={15}/> Download Excel</button></div>} />
    <section className="panel"><div className="toolbar"><div className="field-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search invoice, customer or phone"/></div></div><Table headers={['Invoice','Date','Customer','Phone','Shop','Units','Total','Paid','Balance','Status','Receipt']} rows={rows}/></section>
    {selectedSale&&<InvoiceReceipt sale={selectedSale} db={db} onClose={()=>setSelectedSaleId('')}/>}
    {printingAll&&<section className="sales-print-sheet" aria-label="All sales report">
      <header className="sales-print-heading"><div><h1>{db.settings.businessName||'Macquul Spare Parts'}</h1><p>All sales report</p></div><div><span>Generated</span><strong>{new Date().toLocaleString()}</strong></div></header>
      <div className="sales-print-summary"><div><span>Invoices</span><strong>{sales.length}</strong></div><div><span>Units sold</span><strong>{totalUnits.toLocaleString()}</strong></div><div><span>Total sales</span><strong>{money(totalSales,db.settings.currency)}</strong></div><div><span>Total paid</span><strong>{money(totalPaid,db.settings.currency)}</strong></div><div><span>Balance due</span><strong>{money(totalBalance,db.settings.currency)}</strong></div></div>
      <table className="sales-print-table"><thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Phone</th><th>Shop</th><th>Items sold</th><th>Units</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead><tbody>{sales.map(sale=><tr key={sale.id}><td>{sale.number}</td><td>{sale.date}</td><td>{db.customers.find(c=>c.id===sale.customerId)?.name||'Walk-in Customer'}</td><td>{sale.customerPhone||'—'}</td><td>{db.locations.find(l=>l.id===sale.locationId)?.name||'Unknown'}</td><td>{saleItemsText(sale)}</td><td>{sale.items.reduce((sum,item)=>sum+Number(item.quantity||0),0)}</td><td>{money(sale.total,db.settings.currency)}</td><td>{money(sale.paid,db.settings.currency)}</td><td>{money(Math.max(0,sale.total-sale.paid),db.settings.currency)}</td><td>{sale.status}</td></tr>)}</tbody><tfoot><tr><th colSpan="6">TOTAL</th><th>{totalUnits.toLocaleString()}</th><th>{money(totalSales,db.settings.currency)}</th><th>{money(totalPaid,db.settings.currency)}</th><th>{money(totalBalance,db.settings.currency)}</th><th/></tr></tfoot></table>
    </section>}
  </>
}

export function Loans({db,commit,user}) {
  const seller=user.role==='SELLER'
  const loans=(db.loans||[]).filter(loan=>!seller||loan.locationId===user.locationId)
  const [open,setOpen]=useState(false)
  const [paymentLoan,setPaymentLoan]=useState(null)
  const [balancePaymentCustomer,setBalancePaymentCustomer]=useState(null)
  const [balancePaymentForm,setBalancePaymentForm]=useState({amount:'',date:new Date().toISOString().slice(0,10),method:'Cash'})
  const [dueCustomer,setDueCustomer]=useState(null)
  const [balanceDueDate,setBalanceDueDate]=useState('')
  const emptyLoanForm=()=>({customerName:'',customerPhone:'',description:'',amount:'',date:new Date().toISOString().slice(0,10),dueDate:'',method:'Cash'})
  const [form,setForm]=useState(emptyLoanForm)
  const [paymentForm,setPaymentForm]=useState({amount:'',date:new Date().toISOString().slice(0,10),method:'Cash'})
  const openBalance=loans.reduce((sum,loan)=>sum+Number(loan.balance||0),0)
  const shopSalesBalance=seller?db.sales.filter(sale=>sale.locationId===user.locationId).reduce((sum,sale)=>sum+Math.max(0,Number(sale.total||0)-Number(sale.paid||0)),0):0
  const customerBalance=seller?shopSalesBalance+openBalance:db.customers.reduce((sum,customer)=>sum+Number(customer.balance||0),0)
  const openLoans=loans.filter(loan=>Number(loan.balance||0)>0)
  const balancesOwedRows=db.customers.map(customer=>{
    const customerSales=db.sales.filter(sale=>sale.customerId===customer.id&&(!seller||sale.locationId===user.locationId))
    const salesBalance=customerSales.reduce((sum,sale)=>sum+Math.max(0,Number(sale.total||0)-Number(sale.paid||0)),0)
    const customerLoans=loans.filter(loan=>loan.customerId===customer.id)
    const loanBalance=customerLoans.reduce((sum,loan)=>sum+Number(loan.balance||0),0)
    const totalBalance=seller?salesBalance+loanBalance:Math.max(0,Number(customer.balance||0),salesBalance+loanBalance)
    const otherBalance=seller?0:Math.max(0,totalBalance-salesBalance-loanBalance)
    const loanDueDate=customerLoans.filter(loan=>Number(loan.balance||0)>0&&loan.dueDate).map(loan=>loan.dueDate).sort()[0]||''
    const dueDate=customer.balanceDueDate||loanDueDate
    return {customer,salesBalance,loanBalance,otherBalance,totalBalance,dueDate}
  }).filter(row=>row.totalBalance>0).map(row=>seller?[
    row.customer.name,
    row.customer.phone||'—',
    money(row.salesBalance,db.settings.currency),
    money(row.loanBalance,db.settings.currency),
    money(row.totalBalance,db.settings.currency),
    row.dueDate||'Not set',
    <div className="balance-actions"><button className="table-action" onClick={()=>beginBalancePayment(row)}>Record payment</button><button className="table-action" onClick={()=>{setDueCustomer(row.customer);setBalanceDueDate(row.customer.balanceDueDate||row.dueDate||'')}}>Set due date</button></div>,
  ]:[
    row.customer.name,
    row.customer.phone||'—',
    money(row.salesBalance,db.settings.currency),
    money(row.loanBalance,db.settings.currency),
    money(row.otherBalance,db.settings.currency),
    money(row.totalBalance,db.settings.currency),
    row.dueDate||'Not set',
    <div className="balance-actions"><button className="table-action" onClick={()=>beginBalancePayment(row)}>Record payment</button><button className="table-action" onClick={()=>{setDueCustomer(row.customer);setBalanceDueDate(row.customer.balanceDueDate||row.dueDate||'')}}>Set due date</button></div>,
  ])
  const submitLoan=e=>{
    e.preventDefault()
    const ok=commit(next=>repositories.recordLoan(next,form,user))
    if(ok){setOpen(false);setForm(emptyLoanForm())}
  }
  const beginPayment=loan=>{
    setPaymentLoan(loan)
    setPaymentForm({amount:String(loan.balance),date:new Date().toISOString().slice(0,10),method:'Cash'})
  }
  const submitPayment=e=>{
    e.preventDefault()
    if(commit(next=>repositories.recordLoanPayment(next,paymentLoan.id,paymentForm,user)))setPaymentLoan(null)
  }
  const beginBalancePayment=row=>{
    setBalancePaymentCustomer({customer:row.customer,balance:row.totalBalance})
    setBalancePaymentForm({amount:String(row.totalBalance),date:new Date().toISOString().slice(0,10),method:'Cash'})
  }
  const submitBalancePayment=e=>{
    e.preventDefault()
    if(commit(next=>repositories.recordCustomerBalancePayment(next,{customerId:balancePaymentCustomer.customer.id,...balancePaymentForm},user)))setBalancePaymentCustomer(null)
  }
  const submitBalanceDueDate=e=>{
    e.preventDefault()
    if(commit(next=>repositories.setCustomerBalanceDueDate(next,{customerId:dueCustomer.id,dueDate:balanceDueDate},user)))setDueCustomer(null)
  }
  const rows=loans.map(loan=>{
    const customer=db.customers.find(entry=>entry.id===loan.customerId)
    return [loan.number,loan.date,loan.customerName||customer?.name||'Unknown customer',loan.customerPhone||customer?.phone||'—',loan.description,money(loan.amount,db.settings.currency),money(loan.paid,db.settings.currency),money(loan.balance,db.settings.currency),loan.dueDate||'—',<Status value={loan.status}/>,Number(loan.balance)>0?<button className="table-action" onClick={()=>beginPayment(loan)}>Record payment</button>:'—']
  })
  const paymentRows=(db.loanPayments||[]).map(payment=>{
    const loan=loans.find(entry=>entry.id===payment.loanId)
    const customer=db.customers.find(entry=>entry.id===loan?.customerId)
    return [loan?.number||'Loan',payment.date,loan?.customerName||customer?.name||'Unknown customer',loan?.customerPhone||customer?.phone||'—',payment.method,money(payment.amount,db.settings.currency)]
  })
  const balancePaymentRows=(db.customerBalancePayments||[]).filter(payment=>!seller||payment.locationId===user.locationId).map(payment=>{
    const customer=db.customers.find(entry=>entry.id===payment.customerId)
    return [payment.date,customer?.name||'Unknown customer',customer?.phone||'—',payment.method,money(payment.amount,db.settings.currency)]
  })
  return <>
    <PageHeader title="Loans & balances" subtitle={seller?'Record loans and repayments for your shop':'Record customer loans and track repayments'} action={<button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={16}/> Record loan</button>}/>
    <div className="loan-summary-grid"><section className="loan-summary-card"><span>Outstanding loans</span><strong>{money(openBalance,db.settings.currency)}</strong><small>{openLoans.length} unpaid {openLoans.length===1?'loan':'loans'}</small></section><section className="loan-summary-card"><span>All customer balances</span><strong>{money(customerBalance,db.settings.currency)}</strong><small>Includes unpaid sales and loans</small></section></div>
    <section className="panel" style={{marginBottom:14}}><div className="panel-head"><div><h3>Balances owed by customers</h3><p>All customer money still owed to the business</p></div></div><Table headers={seller?['Customer','Phone','Unpaid sales','Open loans','Total owed','Due date','Action']:['Customer','Phone','Unpaid sales','Open loans','Other balance','Total owed','Due date','Action']} rows={balancesOwedRows}/></section>
    <section className="panel" style={{marginBottom:14}}><div className="panel-head"><div><h3>Customer balance payments</h3><p>Payments received against customer balances</p></div></div><Table headers={['Date','Customer','Phone','Method','Amount received']} rows={balancePaymentRows}/></section>
    <section className="panel"><div className="panel-head"><div><h3>Customer loans</h3><p>Loan amounts and balances still owed</p></div></div><Table headers={['Loan','Date','Customer','Phone','Description','Amount','Paid','Balance','Due date','Status','Action']} rows={rows}/></section>
    <section className="panel" style={{marginTop:14}}><div className="panel-head"><div><h3>Loan repayments</h3><p>Payments received against recorded loans</p></div></div><Table headers={['Loan','Date','Customer','Phone','Method','Amount received']} rows={paymentRows}/></section>
    {open&&<Modal title="Record customer loan" onClose={()=>setOpen(false)}><form onSubmit={submitLoan} className="form-grid">
      <label>Customer name<input value={form.customerName} onChange={e=>setForm({...form,customerName:e.target.value})} placeholder="Enter customer name" required/></label>
      <label>Phone number<input type="tel" inputMode="tel" value={form.customerPhone} onChange={e=>setForm({...form,customerPhone:e.target.value})} placeholder="Enter customer phone number" required/></label>
      <label>Loan amount<input type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required/></label>
      <label>Date issued<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} required/></label>
      <label>Due date<input type="date" value={form.dueDate} onChange={e=>setForm({...form,dueDate:e.target.value})}/></label>
      <label>Given from<select value={form.method} onChange={e=>setForm({...form,method:e.target.value})}><option>Cash</option><option>Bank</option></select></label>
      <label className="span-2">Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Reason or note for the loan"/></label>
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Save loan</button></div>
    </form></Modal>}
    {paymentLoan&&<Modal title={`Record payment · ${paymentLoan.number}`} onClose={()=>setPaymentLoan(null)}><form onSubmit={submitPayment} className="form-grid">
      <label>Remaining balance<input value={money(paymentLoan.balance,db.settings.currency)} readOnly/></label>
      <label>Amount received<input type="number" min="0.01" max={paymentLoan.balance} step="0.01" value={paymentForm.amount} onChange={e=>setPaymentForm({...paymentForm,amount:e.target.value})} required/></label>
      <label>Payment date<input type="date" value={paymentForm.date} onChange={e=>setPaymentForm({...paymentForm,date:e.target.value})} required/></label>
      <label>Received by<select value={paymentForm.method} onChange={e=>setPaymentForm({...paymentForm,method:e.target.value})}><option>Cash</option><option>Bank</option></select></label>
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setPaymentLoan(null)}>Cancel</button><button type="submit" className="primary-btn">Save payment</button></div>
    </form></Modal>}
    {dueCustomer&&<Modal title={`Set due date · ${dueCustomer.name}`} onClose={()=>setDueCustomer(null)}><form onSubmit={submitBalanceDueDate} className="form-grid">
      <label className="span-2">Due date<input type="date" value={balanceDueDate} onChange={e=>setBalanceDueDate(e.target.value)}/></label>
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setDueCustomer(null)}>Cancel</button><button type="submit" className="primary-btn">Save due date</button></div>
    </form></Modal>}
    {balancePaymentCustomer&&<Modal title={`Record payment · ${balancePaymentCustomer.customer.name}`} onClose={()=>setBalancePaymentCustomer(null)}><form onSubmit={submitBalancePayment} className="form-grid">
      <label>Current balance<input value={money(balancePaymentCustomer.balance,db.settings.currency)} readOnly/></label>
      <label>Amount received<input type="number" min="0.01" max={balancePaymentCustomer.balance} step="0.01" value={balancePaymentForm.amount} onChange={e=>setBalancePaymentForm({...balancePaymentForm,amount:e.target.value})} required/></label>
      <label>Payment date<input type="date" value={balancePaymentForm.date} onChange={e=>setBalancePaymentForm({...balancePaymentForm,date:e.target.value})} required/></label>
      <label>Payment method<select value={balancePaymentForm.method} onChange={e=>setBalancePaymentForm({...balancePaymentForm,method:e.target.value})}><option>Cash</option><option>Bank</option></select></label>
      <div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setBalancePaymentCustomer(null)}>Cancel</button><button type="submit" className="primary-btn">Save payment</button></div>
    </form></Modal>}
  </>
}

export function InvoiceReceipt({sale,db,onClose}) {
  if(!sale)return null
  const customer=db.customers.find(c=>c.id===sale.customerId)
  const location=db.locations.find(l=>l.id===sale.locationId)
  const date=new Date(`${sale.date}T00:00:00`).toLocaleDateString()
  const balance=Number(sale.total||0)-Number(sale.paid||0)
  return <div className="modal-backdrop invoice-backdrop"><div className="modal invoice-modal">
    <div className="modal-head invoice-modal-head"><h3>Invoice {sale.number}</h3><button onClick={onClose}><X size={18}/></button></div>
    <div id="invoice-print-area" className="invoice-print-area">
      <header className="invoice-business"><strong>{db.settings.businessName||'Macquul Spare Parts'}</strong><span>{location?.name||'Shop'}</span>{db.settings.address&&<span>{db.settings.address}</span>}{db.settings.phone&&<span>{db.settings.phone}</span>}</header>
      <div className="invoice-rule"/>
      <div className="invoice-heading"><h2>SALES RECEIPT</h2><strong>{sale.number}</strong></div>
      <div className="invoice-meta"><div><span>Date</span><strong>{date}</strong></div><div><span>Customer</span><strong>{customer?.name||'Walk-in Customer'}</strong></div>{sale.customerPhone&&<div><span>Phone</span><strong>{sale.customerPhone}</strong></div>}<div><span>Cashier</span><strong>{db.users.find(u=>u.id===sale.sellerId)?.name||'Staff'}</strong></div><div><span>Payment</span><strong>{sale.paymentMethod||'Cash'}</strong></div></div>
      <table className="invoice-item-table"><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Amount</th></tr></thead><tbody>{sale.items.map((item,index)=>{
        const product=db.products.find(p=>p.id===item.productId)
        return <tr key={`${item.productId}-${index}`}><td>{product?.name||'Product'}<small>{product?.sku||''}</small></td><td>{item.quantity}</td><td>{money(item.price,db.settings.currency)}</td><td>{money(item.price*item.quantity,db.settings.currency)}</td></tr>
      })}</tbody></table>
      <div className="invoice-totals"><div><span>Total</span><strong>{money(sale.total,db.settings.currency)}</strong></div><div><span>Paid</span><strong>{money(sale.paid,db.settings.currency)}</strong></div>{balance>0&&<div><span>Balance due</span><strong>{money(balance,db.settings.currency)}</strong></div>}{balance<0&&<div><span>Change</span><strong>{money(Math.abs(balance),db.settings.currency)}</strong></div>}</div>
      <footer className="invoice-thanks">Thank you for your business.</footer>
    </div>
    <div className="invoice-actions"><button className="secondary-btn" onClick={onClose}>Close</button><button className="primary-btn" onClick={()=>window.print()}>Print / Save PDF</button></div>
  </div></div>
}

export function Accounting({db}) {
  const balances={}
  db.journal.forEach(j=>j.lines.forEach(l=>{balances[l.accountId]=(balances[l.accountId]||0)+l.debit-l.credit}))
  return <><PageHeader title="Accounting" subtitle="Chart of accounts and general ledger"/><div className="account-grid"><section className="panel"><div className="panel-head"><div><h3>Chart of accounts</h3><p>Ledger accounts</p></div></div><Table headers={['Code','Account','Type','Balance']} rows={db.accounts.map(a=>[a.code,a.name,a.type,money(balances[a.id]||0,db.settings.currency)])}/></section><section className="panel"><div className="panel-head"><div><h3>Journal entries</h3><p>Balanced double-entry transactions</p></div></div><Table headers={['Reference','Date','Description','Debit','Credit']} rows={db.journal.slice(0,12).map(j=>{const debit=j.lines.reduce((s,l)=>s+l.debit,0);return [j.reference,j.date,j.description,money(debit,db.settings.currency),money(debit,db.settings.currency)]})}/></section></div></>
}

export function Expenses({db,commit,user}) {
  const [open,setOpen]=useState(false)
  const [form,setForm]=useState({category:'Rent',description:'',amount:'',method:'Cash',date:new Date().toISOString().slice(0,10),locationId:db.locations[0]?.id||''})
  const submit=e=>{e.preventDefault();commit(next=>repositories.recordExpense(next,form,user));setOpen(false)}
  return <><PageHeader title="Expenses" subtitle="Operating costs and journal postings" action={<button className="primary-btn" onClick={()=>setOpen(true)}><Plus size={16}/> Add expense</button>}/>{open&&<Modal title="Record expense" onClose={()=>setOpen(false)}><form onSubmit={submit} className="form-grid"><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Rent</option><option>Salaries</option><option>Transport</option><option>Electricity</option><option>Internet</option><option>Maintenance</option><option>Other Expenses</option></select></label><label>Amount<input type="number" min="0.01" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})} required/></label><label>Payment method<select value={form.method} onChange={e=>setForm({...form,method:e.target.value})}><option>Cash</option><option>Bank</option></select></label><label>Date<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} required/></label><label className="span-2">Description<input value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required/></label><div className="form-actions"><button type="button" className="secondary-btn" onClick={()=>setOpen(false)}>Cancel</button><button type="submit" className="primary-btn">Post expense</button></div></form></Modal>}<section className="panel"><Table headers={['Expense','Date','Category','Description','Method','Amount']} rows={db.expenses.map(x=>[x.number,x.date,x.category,x.description,x.method,money(x.amount,db.settings.currency)])}/></section></>
}

export function Reports({db}) {
  const sales=db.sales.reduce((s,x)=>s+x.total,0)
  const cogs=db.sales.flatMap(s=>s.items).reduce((s,i)=>s+i.cost*i.quantity,0)
  const expenses=db.expenses.reduce((s,x)=>s+x.amount,0)
  const inventory=db.stock.reduce((s,x)=>s+x.quantity*(x.avgCost||0),0)
  const ar=db.customers.reduce((s,c)=>s+(c.balance||0),0)
  const ap=db.accounts.find(a=>a.id==='acc-ap')?db.journal.flatMap(j=>j.lines).filter(l=>l.accountId==='acc-ap').reduce((s,l)=>s+l.credit-l.debit,0):0
  return <><PageHeader title="Financial reports" subtitle="Reports generated from recorded transactions"/><div className="report-grid">{[
    ['Profit & Loss',sales,cogs,expenses,sales-cogs-expenses],
    ['Balance Sheet',inventory,ar,ap,inventory+ar-ap],
  ].map(r=><section className="panel report-card" key={r[0]}><div className="panel-head"><div><h3>{r[0]}</h3><p>Period to date</p></div></div><div className="report-lines"><div><span>Revenue / Assets</span><strong>{money(r[1],db.settings.currency)}</strong></div><div><span>Cost / Receivables</span><strong>{money(r[2],db.settings.currency)}</strong></div><div><span>Expenses / Payables</span><strong>{money(r[3],db.settings.currency)}</strong></div><div className="report-total"><span>{r[0]==='Profit & Loss'?'Net profit':'Net position'}</span><strong>{money(r[4],db.settings.currency)}</strong></div></div></section>)}</div><section className="panel"><div className="panel-head"><div><h3>Sales summary</h3><p>Daily transactions</p></div></div><Table headers={['Invoice','Date','Shop','Customer','Paid','Total']} rows={db.sales.map(s=>[s.number,s.date,db.locations.find(l=>l.id===s.locationId)?.name,db.customers.find(c=>c.id===s.customerId)?.name,money(s.paid,db.settings.currency),money(s.total,db.settings.currency)])}/></section></>
}

export function SettingsPage({db,commit,user}) {
  const [form,setForm]=useState({...db.settings})
  const save=e=>{e.preventDefault();commit(next=>{next.settings={...form};next.logs.unshift({id:`log-${Date.now()}`,date:new Date().toISOString(),user:user.name,action:'Settings Changed',record:'SYSTEM',description:'Business settings updated'})})}
  return <><PageHeader title="System settings" subtitle="Business profile and application preferences"/><div className="settings-grid"><section className="panel"><div className="panel-head"><div><h3>Business information</h3><p>Used on invoices and statements</p></div></div><form onSubmit={save} className="form-grid settings-form"><label>Business name<input value={form.businessName} onChange={e=>setForm({...form,businessName:e.target.value})}/></label><label>Currency<select value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}><option>USD</option><option>GHS</option><option>EUR</option><option>GBP</option></select></label><label>Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label className="span-2">Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>Low stock threshold<input type="number" min="0" value={form.lowStockThreshold} onChange={e=>setForm({...form,lowStockThreshold:Number(e.target.value)})}/></label><label>Negative stock<select value={String(form.allowNegativeStock)} onChange={e=>setForm({...form,allowNegativeStock:e.target.value==='true'})}><option value="false">Disabled</option><option value="true">Enabled</option></select></label><div className="form-actions"><button className="primary-btn" type="submit">Save settings</button></div></form></section></div></>
}
