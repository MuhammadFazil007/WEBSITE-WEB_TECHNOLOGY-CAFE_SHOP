/* ═══════════════════════════════════════════════════════
   CAFÉ MANAGEMENT SYSTEM — app.js
   Static front-end with localStorage persistence
   ═══════════════════════════════════════════════════════ */

// ─── DATA STORE ─────────────────────────────────────────────
const DB = {
  get: k => JSON.parse(localStorage.getItem('cms_' + k) || 'null'),
  set: (k, v) => localStorage.setItem('cms_' + k, JSON.stringify(v)),
  load: () => {
    if (!DB.get('menu')) DB.set('menu', [
      { id:1, name:'Coffee',    category:'Drink',  price:250, desc:'Classic espresso blend' },
      { id:2, name:'Tea',       category:'Drink',  price:200, desc:'Fresh brewed tea' },
      { id:3, name:'Burger',    category:'Food',   price:350, desc:'Grilled chicken burger' },
      { id:4, name:'Sandwich',  category:'Food',   price:280, desc:'Club sandwich' },
      { id:5, name:'Croissant', category:'Pastry', price:180, desc:'Butter croissant' },
    ]);
    if (!DB.get('customers')) DB.set('customers', [
      { id:1, name:'Rahat',    phone:'0321-5371954', email:'rahat@gmail.com',    address:'Bahria Phase 4' },
      { id:2, name:'Mubashir', phone:'0332-1925761', email:'mubashir@gmail.com', address:'Ghauri Town Phase 2' },
      { id:3, name:'Nadeem',   phone:'0319-2291562', email:'nadeem@gmail.com',   address:'Satelite Town' },
      { id:4, name:'Bilal',    phone:'0333-1290433', email:'bilal@gmail.com',    address:'Lal Kurti RWP' },
    ]);
    if (!DB.get('orders'))   DB.set('orders', []);
    if (!DB.get('bills'))    DB.set('bills', []);
    if (!DB.get('idCounters')) DB.set('idCounters', { menu:6, customer:5, order:1, bill:1 });
  },
  nextId: (type) => {
    const c = DB.get('idCounters');
    const id = c[type]++;
    DB.set('idCounters', c);
    return id;
  }
};

// ─── NAVIGATION ─────────────────────────────────────────────
const pageTitles = {
  dashboard: ['Dashboard', 'Welcome back, Admin'],
  menu:      ['Menu Management', 'Add, edit & manage menu items'],
  customers: ['Customer Management', 'Manage customer records'],
  orders:    ['Order Management', 'Place and track orders'],
  billing:   ['Billing & Payment', 'Generate bills and process payments'],
  reports:   ['Reports', 'Sales & analytics overview'],
};

function navigate(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');
  const [title, sub] = pageTitles[page];
  document.getElementById('pageTitle').textContent = title;
  document.getElementById('pageSubtitle').textContent = sub;
  // Refresh page data
  if (page === 'dashboard')  refreshDashboard();
  if (page === 'menu')       renderMenuTable();
  if (page === 'customers')  renderCustTable();
  if (page === 'orders')     { renderOrderItems(); renderOrderHistory(); refreshCustDatalist(); }
  if (page === 'billing')    { refreshBillDatalist(); renderBillHistory(); }
  if (page === 'reports')    refreshReports();
}

// ─── AUTH ────────────────────────────────────────────────────
function doLogin() {
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value.trim();
  if ((u === 'admin' && p === 'admin123') || (u && p)) {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('appShell').style.display = 'flex';
    navigate('dashboard');
    toast('Welcome back, ' + (u === 'admin' ? 'Admin' : u) + '!', 'success');
  } else {
    toast('Invalid credentials. Try admin / admin123', 'error');
  }
}
function doLogout() {
  document.getElementById('appShell').style.display = 'none';
  document.getElementById('loginPage').style.display = 'flex';
  document.getElementById('loginUser').value = '';
  document.getElementById('loginPass').value = '';
  toast('Logged out successfully.', 'info');
}
function togglePw() {
  const pw = document.getElementById('loginPass');
  pw.type = document.getElementById('showPw').checked ? 'text' : 'password';
}
document.getElementById('loginPass').addEventListener('keydown', e => { if(e.key==='Enter') doLogin(); });
document.getElementById('loginUser').addEventListener('keydown', e => { if(e.key==='Enter') doLogin(); });

// ─── HELPERS ────────────────────────────────────────────────
function toast(msg, type = 'info') {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.textContent = msg;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3100);
}
function fmt(n) { return 'RS ' + Number(n).toLocaleString(); }
function today() { return new Date().toISOString().split('T')[0]; }
function fmtDate(d) { return new Date(d).toLocaleDateString('en-PK', { day:'2-digit', month:'short', year:'numeric' }); }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function badgeClass(cat) {
  return { Drink:'badge-drink', Food:'badge-food', Pastry:'badge-pastry', Other:'badge-other' }[cat] || 'badge-other';
}

// ─── TOPBAR DATE ────────────────────────────────────────────
function updateDate() {
  document.getElementById('topbarDate').textContent =
    new Date().toLocaleDateString('en-PK', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}
updateDate();
setInterval(updateDate, 60000);

// ═══════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════
function refreshDashboard() {
  const menu = DB.get('menu') || [];
  const customers = DB.get('customers') || [];
  const orders = DB.get('orders') || [];
  const todayStr = today();
  const todaySales = orders
    .filter(o => o.date === todayStr)
    .reduce((s, o) => s + o.total, 0);

  document.getElementById('dash-sales').textContent = fmt(todaySales);
  document.getElementById('dash-date-lbl').textContent = fmtDate(todayStr);
  document.getElementById('dash-orders').textContent = orders.length;
  document.getElementById('dash-customers').textContent = customers.length;
  document.getElementById('dash-menu').textContent = menu.length;

  // Recent orders (last 5)
  const tbody = document.getElementById('dash-orders-body');
  const recent = [...orders].reverse().slice(0, 5);
  if (recent.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-icon">📋</div><p>No orders yet</p></div></td></tr>`;
  } else {
    tbody.innerHTML = recent.map(o => `
      <tr>
        <td>#ORD-${String(o.id).padStart(3,'0')}</td>
        <td>${o.customer}</td>
        <td>${fmt(o.total)}</td>
        <td>${fmtDate(o.date)}</td>
      </tr>`).join('');
  }

  // Weekly chart
  buildWeeklyChart('weeklyChart', orders);
}

function buildWeeklyChart(containerId, orders) {
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0=Sun
  const weekSales = days.map((d, i) => {
    const offset = i + 1 - dayOfWeek; // Mon=1
    const dt = new Date(now);
    dt.setDate(now.getDate() + offset);
    const dStr = dt.toISOString().split('T')[0];
    return { label: d, total: orders.filter(o => o.date === dStr).reduce((s, o) => s + o.total, 0) };
  });
  const maxVal = Math.max(...weekSales.map(w => w.total), 1);
  const chart = document.getElementById(containerId);
  chart.innerHTML = weekSales.map(w => {
    const pct = Math.max((w.total / maxVal) * 100, 4);
    return `
      <div class="bar-wrap">
        <div class="bar" style="height:${pct}%" title="${w.label}: ${fmt(w.total)}">
          ${w.total > 0 ? `<span class="bar-val">${w.total}</span>` : ''}
        </div>
        <span class="bar-label">${w.label}</span>
      </div>`;
  }).join('');
}

// ═══════════════════════════════════════════════════════════
// MENU MANAGEMENT
// ═══════════════════════════════════════════════════════════
function renderMenuTable(filter = '') {
  const menu = DB.get('menu') || [];
  const tbody = document.getElementById('menuTableBody');
  const filtered = filter
    ? menu.filter(m => m.name.toLowerCase().includes(filter.toLowerCase()) || m.category.toLowerCase().includes(filter.toLowerCase()))
    : menu;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">🍽️</div><p>No menu items found</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(m => `
    <tr>
      <td>${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td><span class="badge ${badgeClass(m.category)}">${m.category}</span></td>
      <td>${fmt(m.price)}</td>
      <td>${m.desc || '—'}</td>
      <td>
        <div class="actions">
          <button class="btn btn-outline btn-sm" onclick="editMenuItem(${m.id})">✏️ Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteMenuItem(${m.id})">🗑️ Del</button>
        </div>
      </td>
    </tr>`).join('');
}

function saveMenuItem() {
  const name = document.getElementById('menuName').value.trim();
  const cat  = document.getElementById('menuCategory').value;
  const price = parseFloat(document.getElementById('menuPrice').value);
  const desc  = document.getElementById('menuDesc').value.trim();
  const editId = document.getElementById('menuEditId').value;

  if (!name || !cat || isNaN(price) || price < 0) {
    toast('Please fill in Item Name, Category, and a valid Price.', 'error'); return;
  }
  const menu = DB.get('menu') || [];
  if (editId) {
    const idx = menu.findIndex(m => m.id == editId);
    if (idx > -1) {
      menu[idx] = { ...menu[idx], name, category: cat, price, desc };
      DB.set('menu', menu);
      toast(`"${name}" updated successfully.`, 'success');
    }
  } else {
    menu.push({ id: DB.nextId('menu'), name, category: cat, price, desc });
    DB.set('menu', menu);
    toast(`"${name}" added to menu.`, 'success');
  }
  clearMenuForm();
  renderMenuTable();
}

function editMenuItem(id) {
  const menu = DB.get('menu') || [];
  const item = menu.find(m => m.id === id);
  if (!item) return;
  document.getElementById('menuEditId').value = id;
  document.getElementById('menuName').value = item.name;
  document.getElementById('menuCategory').value = item.category;
  document.getElementById('menuPrice').value = item.price;
  document.getElementById('menuDesc').value = item.desc || '';
  document.getElementById('menuFormTitle').textContent = 'Edit Menu Item';
  document.getElementById('menuSaveLabel').textContent = 'Update Item';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteMenuItem(id) {
  const menu = DB.get('menu') || [];
  const item = menu.find(m => m.id === id);
  if (!item) return;
  if (!confirm(`Delete "${item.name}" from the menu?`)) return;
  DB.set('menu', menu.filter(m => m.id !== id));
  toast(`"${item.name}" deleted.`, 'info');
  renderMenuTable();
}

function clearMenuForm() {
  ['menuEditId','menuName','menuPrice','menuDesc'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('menuCategory').value = '';
  document.getElementById('menuFormTitle').textContent = 'Add Menu Item';
  document.getElementById('menuSaveLabel').textContent = 'Add Item';
}

function filterMenu(q) { renderMenuTable(q); }

// ═══════════════════════════════════════════════════════════
// CUSTOMER MANAGEMENT
// ═══════════════════════════════════════════════════════════
function renderCustTable(filter = '') {
  const custs = DB.get('customers') || [];
  const tbody = document.getElementById('custTableBody');
  const filtered = filter
    ? custs.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()) || (c.phone && c.phone.includes(filter)))
    : custs;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">👥</div><p>No customers found</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(c => `
    <tr>
      <td>${c.id}</td>
      <td><strong>${c.name}</strong></td>
      <td>${c.phone || '—'}</td>
      <td>${c.email || '—'}</td>
      <td>${c.address || '—'}</td>
      <td>
        <div class="actions">
          <button class="btn btn-outline btn-sm" onclick="editCustomer(${c.id})">✏️ Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteCustomer(${c.id})">🗑️ Del</button>
        </div>
      </td>
    </tr>`).join('');
}

function saveCustomer() {
  const name    = document.getElementById('custName').value.trim();
  const phone   = document.getElementById('custPhone').value.trim();
  const email   = document.getElementById('custEmail').value.trim();
  const address = document.getElementById('custAddress').value.trim();
  const editId  = document.getElementById('custEditId').value;

  if (!name) { toast('Customer name is required.', 'error'); return; }
  const custs = DB.get('customers') || [];
  if (editId) {
    const idx = custs.findIndex(c => c.id == editId);
    if (idx > -1) { custs[idx] = { ...custs[idx], name, phone, email, address }; }
    DB.set('customers', custs);
    toast(`Customer "${name}" updated.`, 'success');
  } else {
    custs.push({ id: DB.nextId('customer'), name, phone, email, address });
    DB.set('customers', custs);
    toast(`Customer "${name}" added.`, 'success');
  }
  clearCustForm();
  renderCustTable();
}

function editCustomer(id) {
  const custs = DB.get('customers') || [];
  const c = custs.find(x => x.id === id);
  if (!c) return;
  document.getElementById('custEditId').value = id;
  document.getElementById('custName').value = c.name;
  document.getElementById('custPhone').value = c.phone || '';
  document.getElementById('custEmail').value = c.email || '';
  document.getElementById('custAddress').value = c.address || '';
  document.getElementById('custFormTitle').textContent = 'Edit Customer';
  document.getElementById('custSaveLabel').textContent = 'Update Customer';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteCustomer(id) {
  const custs = DB.get('customers') || [];
  const c = custs.find(x => x.id === id);
  if (!c) return;
  if (!confirm(`Delete customer "${c.name}"?`)) return;
  DB.set('customers', custs.filter(x => x.id !== id));
  toast(`Customer "${c.name}" deleted.`, 'info');
  renderCustTable();
}

function clearCustForm() {
  ['custEditId','custName','custPhone','custEmail','custAddress'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('custFormTitle').textContent = 'Add Customer';
  document.getElementById('custSaveLabel').textContent = 'Add Customer';
}

function filterCustomers(q) { renderCustTable(q); }

function refreshCustDatalist() {
  const custs = DB.get('customers') || [];
  const dl = document.getElementById('custDatalist');
  dl.innerHTML = custs.map(c => `<option value="${c.name}">`).join('');
}

// ═══════════════════════════════════════════════════════════
// ORDER MANAGEMENT
// ═══════════════════════════════════════════════════════════
let orderTotal = 0;

function renderOrderItems() {
  const menu = DB.get('menu') || [];
  const tbody = document.getElementById('orderItemsBody');
  document.getElementById('orderDate').value = today();
  if (menu.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon">🍽️</div><p>No menu items. Add items in Menu first.</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = menu.map(m => `
    <tr id="order-row-${m.id}">
      <td>${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td><span class="badge ${badgeClass(m.category)}">${m.category}</span></td>
      <td>${fmt(m.price)}</td>
      <td><input class="qty-input" type="number" min="0" value="0" id="qty-${m.id}" oninput="calcOrderTotal()" /></td>
      <td class="line-total" id="line-${m.id}">RS 0</td>
    </tr>`).join('');
  calcOrderTotal();
}

function calcOrderTotal() {
  const menu = DB.get('menu') || [];
  let total = 0;
  menu.forEach(m => {
    const qty = parseInt(document.getElementById('qty-' + m.id)?.value || 0);
    const line = m.price * qty;
    total += line;
    const el = document.getElementById('line-' + m.id);
    if (el) el.textContent = fmt(line);
  });
  orderTotal = total;
  document.getElementById('orderTotalDisplay').textContent = fmt(total);
}

function placeOrder() {
  const customer = document.getElementById('orderCustomer').value.trim();
  const date = document.getElementById('orderDate').value;
  const notes = document.getElementById('orderNotes').value.trim();
  if (!customer) { toast('Please enter a customer name.', 'error'); return; }
  if (!date) { toast('Please select an order date.', 'error'); return; }

  const menu = DB.get('menu') || [];
  const items = [];
  menu.forEach(m => {
    const qty = parseInt(document.getElementById('qty-' + m.id)?.value || 0);
    if (qty > 0) items.push({ id: m.id, name: m.name, category: m.category, price: m.price, qty, lineTotal: m.price * qty });
  });

  if (items.length === 0) { toast('Please add at least one item with quantity > 0.', 'error'); return; }

  const orders = DB.get('orders') || [];
  const order = {
    id: DB.nextId('order'),
    customer, date, notes,
    items, total: orderTotal
  };
  orders.push(order);
  DB.set('orders', orders);
  toast(`Order #ORD-${String(order.id).padStart(3,'0')} placed successfully! Total: ${fmt(order.total)}`, 'success');
  clearOrderForm();
  renderOrderHistory();
}

function clearOrderForm() {
  document.getElementById('orderCustomer').value = '';
  document.getElementById('orderNotes').value = '';
  document.getElementById('orderDate').value = today();
  const menu = DB.get('menu') || [];
  menu.forEach(m => {
    const el = document.getElementById('qty-' + m.id);
    if (el) { el.value = 0; }
    const le = document.getElementById('line-' + m.id);
    if (le) le.textContent = 'RS 0';
  });
  orderTotal = 0;
  document.getElementById('orderTotalDisplay').textContent = 'RS 0';
}

function renderOrderHistory(filter = '') {
  const orders = DB.get('orders') || [];
  const tbody = document.getElementById('orderHistoryBody');
  const filtered = filter
    ? orders.filter(o => o.customer.toLowerCase().includes(filter.toLowerCase()) || String(o.id).includes(filter))
    : orders;
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📋</div><p>No orders placed yet</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = [...filtered].reverse().map(o => `
    <tr>
      <td><strong>#ORD-${String(o.id).padStart(3,'0')}</strong></td>
      <td>${o.customer}</td>
      <td>${o.items.length} item(s)</td>
      <td><strong>${fmt(o.total)}</strong></td>
      <td>${fmtDate(o.date)}</td>
      <td>${o.notes ? `<span title="${o.notes}">📝</span>` : '—'}</td>
      <td>
        <div class="actions">
          <button class="btn btn-outline btn-sm" onclick="viewOrder(${o.id})">👁️ View</button>
          <button class="btn btn-danger btn-sm" onclick="deleteOrder(${o.id})">🗑️</button>
        </div>
      </td>
    </tr>`).join('');
}

function filterOrders(q) { renderOrderHistory(q); }

let viewingOrderId = null;
function viewOrder(id) {
  const orders = DB.get('orders') || [];
  const o = orders.find(x => x.id === id);
  if (!o) return;
  viewingOrderId = id;
  const rows = o.items.map(i => `<tr><td>${i.name}</td><td>${fmt(i.price)}</td><td>${i.qty}</td><td>${fmt(i.lineTotal)}</td></tr>`).join('');
  document.getElementById('orderDetailBody').innerHTML = `
    <p style="margin-bottom:12px"><strong>Order:</strong> #ORD-${String(o.id).padStart(3,'0')} &nbsp;|&nbsp; <strong>Customer:</strong> ${o.customer} &nbsp;|&nbsp; <strong>Date:</strong> ${fmtDate(o.date)}</p>
    ${o.notes ? `<p style="margin-bottom:12px;padding:10px;background:#fdf5e8;border-radius:6px;font-size:13px"><strong>Notes:</strong> ${o.notes}</p>` : ''}
    <table class="data-table">
      <thead><tr><th>Item</th><th>Unit Price</th><th>Qty</th><th>Total</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="text-align:right;margin-top:12px;font-family:'Playfair Display',serif;font-size:18px;color:var(--maroon-dark)">
      Total: <strong>${fmt(o.total)}</strong>
    </div>`;
  openModal('orderDetailModal');
}

function deleteOrder(id) {
  const orders = DB.get('orders') || [];
  const o = orders.find(x => x.id === id);
  if (!o) return;
  if (!confirm(`Delete order #ORD-${String(o.id).padStart(3,'0')}?`)) return;
  DB.set('orders', orders.filter(x => x.id !== id));
  toast('Order deleted.', 'info');
  renderOrderHistory();
}

function goToBilling() {
  closeModal('orderDetailModal');
  navigate('billing');
  if (viewingOrderId) {
    const orders = DB.get('orders') || [];
    const o = orders.find(x => x.id === viewingOrderId);
    if (o) {
      document.getElementById('billCustomer').value = o.customer;
      filterBillOrders();
      setTimeout(() => {
        document.getElementById('billOrderId').value = viewingOrderId;
        loadBillOrder();
      }, 100);
    }
  }
}

// ═══════════════════════════════════════════════════════════
// BILLING
// ═══════════════════════════════════════════════════════════
function refreshBillDatalist() {
  const custs = DB.get('customers') || [];
  const dl = document.getElementById('billCustDatalist');
  dl.innerHTML = custs.map(c => `<option value="${c.name}">`).join('');
  document.getElementById('billDate').value = today();
}

function filterBillOrders() {
  const name = document.getElementById('billCustomer').value.trim().toLowerCase();
  const orders = DB.get('orders') || [];
  const filtered = name ? orders.filter(o => o.customer.toLowerCase().includes(name)) : orders;
  const sel = document.getElementById('billOrderId');
  sel.innerHTML = '<option value="">Select Order</option>' +
    filtered.map(o => `<option value="${o.id}">#ORD-${String(o.id).padStart(3,'0')} — ${o.customer} — ${fmt(o.total)}</option>`).join('');
  document.getElementById('billContent').style.display = 'none';
}

let currentBillOrder = null;
function loadBillOrder() {
  const id = parseInt(document.getElementById('billOrderId').value);
  if (!id) { document.getElementById('billContent').style.display = 'none'; return; }
  const orders = DB.get('orders') || [];
  const o = orders.find(x => x.id === id);
  if (!o) return;
  currentBillOrder = o;
  document.getElementById('billContent').style.display = 'grid';

  // Fill table
  const tbody = document.getElementById('billTableBody');
  tbody.innerHTML = o.items.map(i => `
    <tr>
      <td>${i.name}</td>
      <td>${fmt(i.price)}</td>
      <td>${i.qty}</td>
      <td><strong>${fmt(i.lineTotal)}</strong></td>
    </tr>`).join('');

  const subtotal = o.total;
  const tax = Math.round(subtotal * 0.05);
  const grand = subtotal + tax;
  document.getElementById('billSubtotal').textContent = fmt(subtotal);
  document.getElementById('billTax').textContent = fmt(tax);
  document.getElementById('billGrand').textContent = fmt(grand);
  document.getElementById('amountPaid').value = '';
  document.getElementById('changeAmt').value = '';
  document.getElementById('billDate').value = today();
}

function calcChange() {
  if (!currentBillOrder) return;
  const subtotal = currentBillOrder.total;
  const grand = subtotal + Math.round(subtotal * 0.05);
  const paid = parseFloat(document.getElementById('amountPaid').value) || 0;
  const change = paid - grand;
  document.getElementById('changeAmt').value = change >= 0 ? `RS ${change.toLocaleString()}` : `Insufficient (RS ${Math.abs(change).toLocaleString()} short)`;
}

function generateBill() {
  if (!currentBillOrder) { toast('Please select an order first.', 'error'); return; }
  toast('Bill generated successfully!', 'success');
}

function processPayment() {
  if (!currentBillOrder) { toast('Please select an order first.', 'error'); return; }
  const paid = parseFloat(document.getElementById('amountPaid').value);
  if (!paid || paid <= 0) { toast('Please enter the amount paid.', 'error'); return; }

  const subtotal = currentBillOrder.total;
  const tax = Math.round(subtotal * 0.05);
  const grand = subtotal + tax;
  if (paid < grand) { toast(`Insufficient payment. Required: ${fmt(grand)}`, 'error'); return; }

  const bills = DB.get('bills') || [];
  const bill = {
    id: DB.nextId('bill'),
    orderId: currentBillOrder.id,
    customer: currentBillOrder.customer,
    subtotal, tax, grand,
    amountPaid: paid,
    change: paid - grand,
    method: document.getElementById('payMethod').value,
    date: document.getElementById('billDate').value,
    status: 'Paid'
  };
  bills.push(bill);
  DB.set('bills', bills);
  toast(`Payment of ${fmt(paid)} processed. Change: ${fmt(bill.change)}`, 'success');
  renderBillHistory();
}

function printReceipt() {
  if (!currentBillOrder) { toast('Please select an order first.', 'error'); return; }
  const o = currentBillOrder;
  const subtotal = o.total;
  const tax = Math.round(subtotal * 0.05);
  const grand = subtotal + tax;
  const rows = o.items.map(i => `
    <tr>
      <td>${i.name}</td>
      <td style="text-align:right">${i.qty}</td>
      <td style="text-align:right">${fmt(i.price)}</td>
      <td style="text-align:right">${fmt(i.lineTotal)}</td>
    </tr>`).join('');

  document.getElementById('receiptBody').innerHTML = `
    <div class="receipt">
      <div class="receipt-header">
        <div style="font-size:28px">☕</div>
        <h2>Café Management System</h2>
        <p style="font-size:12px;color:#888;margin-top:4px">Order #ORD-${String(o.id).padStart(3,'0')}</p>
        <p style="font-size:12px;color:#888">Customer: ${o.customer}</p>
        <p style="font-size:12px;color:#888">Date: ${fmtDate(document.getElementById('billDate').value)}</p>
      </div>
      <table class="receipt-items">
        <thead><tr><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Total</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="receipt-totals">
        <div class="rt-row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
        <div class="rt-row"><span>Tax (5%)</span><span>${fmt(tax)}</span></div>
        <div class="rt-row grand"><span>Grand Total</span><span>${fmt(grand)}</span></div>
        <div class="rt-row" style="margin-top:6px;font-size:12px;color:#888"><span>Payment Method</span><span>${document.getElementById('payMethod').value}</span></div>
      </div>
      ${o.notes ? `<p style="margin-top:12px;font-size:12px;color:#888;border-top:1px dashed #ddd;padding-top:10px">Note: ${o.notes}</p>` : ''}
      <p style="text-align:center;margin-top:16px;font-size:12px;color:#888;border-top:1px dashed #ddd;padding-top:10px">Thank you for visiting! ☕</p>
    </div>`;
  openModal('receiptModal');
}

function renderBillHistory() {
  const bills = DB.get('bills') || [];
  const tbody = document.getElementById('billHistoryBody');
  if (bills.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">💳</div><p>No bills processed yet</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = [...bills].reverse().map(b => `
    <tr>
      <td><strong>#BILL-${String(b.id).padStart(3,'0')}</strong></td>
      <td>#ORD-${String(b.orderId).padStart(3,'0')}</td>
      <td>${b.customer}</td>
      <td><strong>${fmt(b.grand)}</strong></td>
      <td>${b.method}</td>
      <td>${fmtDate(b.date)}</td>
      <td><span class="badge" style="background:#edf7ed;color:#2d7a4f">✅ ${b.status}</span></td>
    </tr>`).join('');
}

// ═══════════════════════════════════════════════════════════
// REPORTS
// ═══════════════════════════════════════════════════════════
function refreshReports() {
  const orders = DB.get('orders') || [];
  const customers = DB.get('customers') || [];
  const todayStr = today();
  const todaySales = orders.filter(o => o.date === todayStr).reduce((s, o) => s + o.total, 0);

  document.getElementById('rep-sales').textContent = fmt(todaySales);
  document.getElementById('rep-date').textContent = fmtDate(todayStr);
  document.getElementById('rep-orders').textContent = orders.length;
  document.getElementById('rep-customers').textContent = customers.length;

  buildWeeklyChart('reportChart', orders);

  const repStart = document.getElementById('repStart');
  const repEnd = document.getElementById('repEnd');
  if (!repStart.value) repStart.value = new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0];
  if (!repEnd.value) repEnd.value = todayStr;
}

function showReport() {
  const start = document.getElementById('repStart').value;
  const end   = document.getElementById('repEnd').value;
  if (!start || !end) { toast('Please select both start and end dates.', 'error'); return; }
  if (start > end) { toast('Start date cannot be after end date.', 'error'); return; }

  const orders = DB.get('orders') || [];
  const filtered = orders.filter(o => o.date >= start && o.date <= end);
  const total = filtered.reduce((s, o) => s + o.total, 0);

  const card = document.getElementById('filteredReportCard');
  card.style.display = 'block';
  document.getElementById('filteredTotal').textContent = fmt(total);

  const tbody = document.getElementById('filteredReportBody');
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-icon">📊</div><p>No orders in this date range</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = [...filtered].reverse().map(o => `
    <tr>
      <td><strong>#ORD-${String(o.id).padStart(3,'0')}</strong></td>
      <td>${o.customer}</td>
      <td>${fmt(o.total)}</td>
      <td>${fmtDate(o.date)}</td>
    </tr>`).join('');

  toast(`Report generated: ${filtered.length} order(s) found.`, 'success');
}

// ═══════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════
DB.load();
