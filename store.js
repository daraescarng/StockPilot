
(() => {
    const root = document.getElementById("page-content");
    if (!root) return;

    const PRODUCTS = "stockpilot-products";
    const SALES = "stockpilot-sales";

    const el = id => document.getElementById(id);
    const money = cents => currency(cents / 100);
    const cents = value => Math.round(Number(value) * 100);

    const save = (key, data) =>
        localStorage.setItem(window.stockpilotKey(key), JSON.stringify(data));

    const escapeHTML = value => String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]
    );

    const icons = () => window.lucide?.createIcons();

    function heading(title, description, action = "") {
        return `
            <div class="page-heading">
                <div>
                    <h1>${title}</h1>
                    <p>${description}</p>
                </div>
                ${action}
            </div>
        `;
    }

    function stockStatus(product) {
        const low = product.stock <= product.lowStock;

        return `
            <span class="status-pill ${low ? "low-stock" : "in-stock"}">
                ${product.stock === 0
                    ? "Out of stock"
                    : low ? "Low stock" : "In stock"}
            </span>
        `;
    }

    function productsPage() {
        root.innerHTML = heading(
            "Products",
            "Manage your product catalog, prices and stock.",
            `<button class="primary-button" id="add-product">
                <i data-lucide="plus"></i> Add Product
            </button>`
        ) + `
            <article class="panel">
                <div class="toolbar">
                    <input id="product-search"
                        placeholder="Search products, SKU or category...">
                </div>

                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>SKU</th>
                                <th>Category</th>
                                <th>Cost Price</th>
                                <th>Selling Price</th>
                                <th>Stock</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="product-table"></tbody>
                    </table>
                </div>
            </article>

            <dialog id="product-dialog">
                <h2 id="dialog-title">Add Product</h2>

                <form id="product-form">
                    <input type="hidden" id="product-id">

                    <div class="form-grid">
                        <label class="full-width">
                            Product Name
                            <input id="product-name" required maxlength="100">
                        </label>

                        <label>
                            SKU
                            <input id="product-sku" required maxlength="50">
                        </label>

                        <label>
                            Category
                            <input id="product-category" required maxlength="60">
                        </label>

                        <label>
                            Cost Price (₱)
                            <input id="product-cost" type="number"
                                min="0" max="1000000" step="0.01" required>
                        </label>

                        <label>
                            Selling Price (₱)
                            <input id="product-price" type="number"
                                min="0.01" max="1000000" step="0.01" required>
                        </label>

                        <label>
                            Stock Quantity
                            <input id="product-stock" type="number"
                                min="0" max="1000000" step="1" required>
                        </label>

                        <label>
                            Low Stock Alert
                            <input id="product-low" type="number"
                                min="0" max="1000000" step="1" value="5" required>
                        </label>
                    </div>

                    <div class="dialog-actions">
                        <button type="button" class="secondary-button"
                            id="cancel-product">Cancel</button>
                        <button class="primary-button" type="submit">
                            Save Product
                        </button>
                    </div>
                </form>
            </dialog>
        `;

        function render() {
            const search = el("product-search").value.toLowerCase();

            const products = getData(PRODUCTS).filter(p =>
                `${p.name} ${p.sku} ${p.category}`
                    .toLowerCase().includes(search)
            );

            el("product-table").innerHTML = products.length
                ? products.map(p => `
                    <tr>
                        <td><strong>${escapeHTML(p.name)}</strong></td>
                        <td>${escapeHTML(p.sku)}</td>
                        <td>${escapeHTML(p.category)}</td>
                        <td>${money(p.costCents)}</td>
                        <td>${money(p.priceCents)}</td>
                        <td>${p.stock}</td>
                        <td>${stockStatus(p)}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="secondary-button"
                                    data-edit="${escapeHTML(p.id)}">
                                    Edit
                                </button>
                                <button class="danger-button"
                                    data-delete="${escapeHTML(p.id)}">
                                    Delete
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join("")
                : `<tr><td colspan="8" class="empty-state">
                    No products found.
                   </td></tr>`;
        }

        function openProduct(product) {
            el("product-form").reset();
            el("product-id").value = product?.id || "";
            el("dialog-title").textContent =
                product ? "Edit Product" : "Add Product";

            el("product-name").value = product?.name || "";
            el("product-sku").value = product?.sku || "";
            el("product-category").value = product?.category || "";
            el("product-cost").value = (product?.costCents ?? 0) / 100;
            el("product-price").value = product
                ? product.priceCents / 100 : "";
            el("product-stock").value = product?.stock ?? 0;
            el("product-low").value = product?.lowStock ?? 5;

            el("product-dialog").showModal();
        }

        el("add-product").onclick = () => openProduct();
        el("cancel-product").onclick = () =>
            el("product-dialog").close();

        el("product-search").oninput = render;

        el("product-table").onclick = event => {
            const edit = event.target.closest("[data-edit]");
            const remove = event.target.closest("[data-delete]");

            if (edit) {
                const product = getData(PRODUCTS)
                    .find(p => p.id === edit.dataset.edit);

                if (product) openProduct(product);
            }

            if (remove && confirm("Delete this product?")) {
                save(PRODUCTS, getData(PRODUCTS).filter(
                    p => p.id !== remove.dataset.delete
                ));

                render();
            }
        };

        el("product-form").onsubmit = event => {
            event.preventDefault();

            const products = getData(PRODUCTS);
            const id = el("product-id").value || crypto.randomUUID();

            const product = {
                id,
                name: el("product-name").value.trim(),
                sku: el("product-sku").value.trim(),
                category: el("product-category").value.trim(),
                costCents: cents(el("product-cost").value),
                priceCents: cents(el("product-price").value),
                stock: Number(el("product-stock").value),
                lowStock: Number(el("product-low").value)
            };

            if (!product.name || !product.sku || !product.category) {
                return alert("Complete all product details.");
            }

            if (products.some(p =>
                p.id !== id &&
                p.sku.toLowerCase() === product.sku.toLowerCase()
            )) {
                return alert("This SKU already exists.");
            }

            const index = products.findIndex(p => p.id === id);

            if (index >= 0) products[index] = product;
            else products.push(product);

            save(PRODUCTS, products);
            el("product-dialog").close();
            render();
        };

        render();
    }

    function posPage() {
        const cart = new Map();

        root.innerHTML = heading(
            "Point of Sale",
            "Select products and complete customer purchases."
        ) + `
            <div class="pos-layout">
                <article class="panel">
                    <div class="toolbar">
                        <input id="pos-search"
                            placeholder="Search product or SKU...">
                    </div>
                    <div class="product-grid" id="pos-products"></div>
                </article>

                <article class="panel">
                    <div class="panel-heading">
                        <h3>Current Order</h3>
                        <button class="danger-button" id="clear-cart">
                            Clear
                        </button>
                    </div>

                    <div id="cart-items"></div>

                    <form class="checkout-summary" id="checkout-form">
                        <div class="cart-row total-row">
                            <span>Total</span>
                            <span id="cart-total">₱0.00</span>
                        </div>

                        <label>
                            Payment Method
                            <select id="payment-method">
                                <option>Cash</option>
                                <option>GCash</option>
                                <option>Bank Transfer</option>
                                <option>Card</option>
                            </select>
                        </label>

                        <label id="cash-label">
                            Cash Received (₱)
                            <input type="number" id="cash-received"
                                min="0" step="0.01" placeholder="0.00">
                        </label>

                        <div class="cart-row">
                            <span>Change</span>
                            <strong id="cash-change">₱0.00</strong>
                        </div>

                        <button class="primary-button" id="checkout-button">
                            <i data-lucide="check-circle"></i>
                            Complete Sale
                        </button>
                    </form>
                </article>
            </div>
        `;

        function total() {
            return [...cart.values()].reduce(
                (sum, item) => sum + item.priceCents * item.quantity, 0
            );
        }

        function renderProducts() {
            const search = el("pos-search").value.toLowerCase();

            const products = getData(PRODUCTS).filter(p =>
                `${p.name} ${p.sku} ${p.category}`
                    .toLowerCase().includes(search)
            );

            el("pos-products").innerHTML = products.length
                ? products.map(p => `
                    <button class="product-tile"
                        data-product="${escapeHTML(p.id)}"
                        ${p.stock <= (cart.get(p.id)?.quantity || 0)
                            ? "disabled" : ""}>

                        <div class="product-symbol">
                            <i data-lucide="package"></i>
                        </div>

                        <b>${escapeHTML(p.name)}</b>
                        <small class="muted">
                            ${escapeHTML(p.category)}
                        </small>
                        <strong>${money(p.priceCents)}</strong>
                        <small>${p.stock} in stock</small>
                    </button>
                `).join("")
                : `<p class="muted">No products available.</p>`;

            icons();
        }

        function updatePayment() {
            const isCash = el("payment-method").value === "Cash";

            el("cash-label").hidden = !isCash;
            el("cash-label").style.display = isCash ? "grid" : "none";
            el("cash-received").required = isCash;

            const received = cents(el("cash-received").value);

            el("cash-change").textContent = money(
                isCash ? Math.max(0, received - total()) : 0
            );

            el("checkout-button").disabled =
                !cart.size || (isCash && received < total());
        }

        function renderCart() {
            el("cart-items").innerHTML = cart.size
                ? [...cart.values()].map(item => `
                    <div class="cart-item">
                        <div class="cart-row">
                            <strong>${escapeHTML(item.name)}</strong>
                            <strong>
                                ${money(item.priceCents * item.quantity)}
                            </strong>
                        </div>

                        <div class="cart-row">
                            <div class="quantity-controls">
                                <button data-minus="${escapeHTML(item.id)}">
                                    −
                                </button>
                                <span>${item.quantity}</span>
                                <button data-plus="${escapeHTML(item.id)}">
                                    +
                                </button>
                            </div>
                            <button class="danger-button"
                                data-remove="${escapeHTML(item.id)}">
                                Remove
                            </button>
                        </div>
                    </div>
                `).join("")
                : `<p class="empty-state">Your cart is empty.</p>`;

            el("cart-total").textContent = money(total());

            updatePayment();
            renderProducts();
        }

        function addProduct(id) {
            const product = getData(PRODUCTS).find(p => p.id === id);
            if (!product) return;

            const quantity = (cart.get(id)?.quantity || 0) + 1;

            if (quantity > product.stock) {
                return alert("Not enough stock.");
            }

            cart.set(id, { ...product, quantity });
            renderCart();
        }

        el("pos-search").oninput = renderProducts;

        el("pos-products").onclick = event => {
            const button = event.target.closest("[data-product]");
            if (button) addProduct(button.dataset.product);
        };

        el("cart-items").onclick = event => {
            const button = event.target.closest("button");
            if (!button) return;

            if (button.dataset.plus) {
                addProduct(button.dataset.plus);
                return;
            }

            if (button.dataset.minus) {
                const item = cart.get(button.dataset.minus);

                if (item.quantity <= 1) cart.delete(item.id);
                else item.quantity--;
            }

            if (button.dataset.remove) {
                cart.delete(button.dataset.remove);
            }

            renderCart();
        };

        el("clear-cart").onclick = () => {
            cart.clear();
            renderCart();
        };

        el("cash-received").oninput = updatePayment;
        el("payment-method").onchange = updatePayment;

        el("checkout-form").onsubmit = event => {
            event.preventDefault();
            if (!cart.size) return;

            const products = getData(PRODUCTS);
            const sales = getData(SALES);
            const method = el("payment-method").value;
            const amount = total();

            const received = method === "Cash"
                ? cents(el("cash-received").value)
                : amount;

            if (received < amount) {
                return alert("Insufficient payment.");
            }

            for (const item of cart.values()) {
                const product = products.find(p => p.id === item.id);

                if (!product || product.stock < item.quantity) {
                    return alert(`Insufficient stock for ${item.name}.`);
                }

                if (product.priceCents !== item.priceCents) {
                    return alert("A price has changed. Clear the cart and try again.");
                }
            }

            const previousProducts = JSON.stringify(products);

            const items = [...cart.values()].map(item => {
                const product = products.find(p => p.id === item.id);

                product.stock -= item.quantity;

                return {
                    id: item.id,
                    name: item.name,
                    sku: item.sku,
                    quantity: item.quantity,
                    priceCents: item.priceCents,
                    costCents: product.costCents
                };
            });

            const sale = {
                id: "SP-" + crypto.randomUUID(),
                date: localDate(),
                createdAt: new Date().toISOString(),
                method,
                items,
                total: amount / 100,
                totalCents: amount,
                receivedCents: received,
                changeCents: received - amount,
                profitCents: items.reduce(
                    (sum, item) => sum +
                        (item.priceCents - item.costCents) * item.quantity,
                    0
                )
            };

            try {
                save(PRODUCTS, products);

                try {
                    save(SALES, [...sales, sale]);
                } catch (error) {
                    localStorage.setItem(window.stockpilotKey(PRODUCTS), previousProducts);
                    throw error;
                }
            } catch {
                return alert("Unable to save the sale. Check browser storage.");
            }

            alert(
                "Sale completed!\n" +
                "Total: " + money(amount) + "\n" +
                "Change: " + money(received - amount)
            );

            cart.clear();
            el("checkout-form").reset();
            renderCart();
        };

        renderCart();
    }

    const SETTINGS = 'stockpilot-settings';
    const settings = () => {try{return JSON.parse(localStorage.getItem(window.stockpilotKey(SETTINGS))) || {};}catch{return {};}};
    function download(name, content, type) {
        const url=URL.createObjectURL(new Blob([content],{type}));
        const a=document.createElement('a'); a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    function inventoryPage(){
        root.innerHTML=heading('Inventory','Monitor stock and adjust quantities.')+`<article class="panel"><div class="toolbar"><input id="stock-search" placeholder="Search products..."><select id="stock-filter"><option value="all">All stock</option><option value="low">Low stock</option></select></div><div class="table-wrapper"><table><thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Alert level</th><th>Status</th><th>Action</th></tr></thead><tbody id="stock-rows"></tbody></table></div></article><dialog id="stock-dialog"><h2>Adjust inventory</h2><form id="stock-form"><p id="stock-name"></p><label>Adjustment<select id="stock-mode"><option value="add">Restock (add)</option><option value="subtract">Remove stock</option><option value="set">Set exact quantity</option></select></label><label>Quantity<input id="stock-qty" type="number" min="0" max="1000000" step="1" required></label><div class="dialog-actions"><button type="button" class="secondary-button" id="stock-cancel">Cancel</button><button class="primary-button">Save adjustment</button></div></form></dialog>`;
        let selected;
        function render(){const q=el('stock-search').value.toLowerCase();const rows=getData(PRODUCTS).filter(p=>`${p.name} ${p.sku}`.toLowerCase().includes(q)&&(el('stock-filter').value==='all'||p.stock<=p.lowStock));el('stock-rows').innerHTML=rows.map(p=>`<tr><td>${escapeHTML(p.name)}</td><td>${escapeHTML(p.sku)}</td><td>${p.stock}</td><td>${p.lowStock}</td><td>${stockStatus(p)}</td><td><button class="secondary-button" data-adjust="${escapeHTML(p.id)}">Adjust stock</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty-state">No matching products.</td></tr>';}
        el('stock-search').oninput=render;el('stock-filter').onchange=render;
        el('stock-rows').onclick=e=>{const b=e.target.closest('[data-adjust]');if(!b)return;selected=b.dataset.adjust;const p=getData(PRODUCTS).find(p=>p.id===selected);if(!p)return;el('stock-form').reset();el('stock-name').textContent=`${p.name} — current stock: ${p.stock}`;el('stock-dialog').showModal();};
        el('stock-cancel').onclick=()=>el('stock-dialog').close();
        el('stock-form').onsubmit=e=>{e.preventDefault();const products=getData(PRODUCTS),p=products.find(p=>p.id===selected),q=Number(el('stock-qty').value),mode=el('stock-mode').value;if(!p||!Number.isInteger(q)||q<0)return;const next=mode==='add'?p.stock+q:mode==='subtract'?p.stock-q:q;if(next<0||next>1000000)return alert('Invalid resulting stock quantity.');p.stock=next;try{save(PRODUCTS,products);}catch{return alert('Unable to save stock.');}el('stock-dialog').close();render();};render();
    }
    const saleTotal=s=>s.totalCents??Math.round(s.total*100);
    function receipt(s){const b=settings();const w=window.open('','_blank');if(!w)return alert('Allow pop-ups to print receipts.');w.opener=null;w.document.write(`<!doctype html><html><head><title>Sales receipt</title><style>body{font:14px system-ui;max-width:420px;margin:30px auto;padding:16px}table{width:100%;border-collapse:collapse}td,th{padding:8px 0;border-bottom:1px solid #ddd;text-align:left}@media print{button{display:none}}</style></head><body><h2>${escapeHTML(b.name||'StockPilot')}</h2><p>${escapeHTML(b.contact||'')}<br>${escapeHTML(b.address||'')}</p><h3>Sales receipt</h3><p>${escapeHTML(s.id)}<br>${escapeHTML(s.date)} · ${escapeHTML(s.method)}</p><table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>${s.items.map(i=>`<tr><td>${escapeHTML(i.name)}</td><td>${i.quantity}</td><td>${money(i.priceCents*i.quantity)}</td></tr>`).join('')}</tbody></table><h3>Total: ${money(saleTotal(s))}</h3><p>Received: ${money(s.receivedCents??saleTotal(s))}<br>Change: ${money(s.changeCents??0)}</p><p>Thank you for your purchase!</p><p>Transaction record — not a registered tax invoice.</p><button onclick="window.print()">Print / Save as PDF</button></body></html>`);w.document.close();}
    function salesPage(){root.innerHTML=heading('Sales History','Review completed transactions and print receipts.')+`<article class="panel"><div class="toolbar"><input id="sale-search" placeholder="Search transaction or product"><input id="sale-date" type="date" aria-label="Filter by date"><button class="secondary-button" id="sale-reset">Clear filters</button></div><div class="table-wrapper"><table><thead><tr><th>Transaction</th><th>Date</th><th>Method</th><th>Total</th><th>Receipt</th></tr></thead><tbody id="sale-rows"></tbody></table></div></article>`;function render(){const q=el('sale-search').value.toLowerCase(),d=el('sale-date').value;el('sale-rows').innerHTML=getData(SALES).slice().reverse().filter(s=>(!d||s.date===d)&&`${s.id} ${s.method} ${s.items.map(i=>i.name).join(' ')}`.toLowerCase().includes(q)).map(s=>`<tr><td>${escapeHTML(s.id)}</td><td>${escapeHTML(s.date)}</td><td>${escapeHTML(s.method)}</td><td>${money(saleTotal(s))}</td><td><button class="secondary-button" data-receipt="${escapeHTML(s.id)}">View / Print</button></td></tr>`).join('')||'<tr><td colspan="5" class="empty-state">No matching sales.</td></tr>'; }el('sale-search').oninput=render;el('sale-date').onchange=render;el('sale-reset').onclick=()=>{el('sale-search').value='';el('sale-date').value='';render();};el('sale-rows').onclick=e=>{const b=e.target.closest('[data-receipt]');if(b){const s=getData(SALES).find(s=>s.id===b.dataset.receipt);if(s)receipt(s);}};render();}
    function reportsPage(){root.innerHTML=heading('Reports & Analytics','Track revenue, gross profit and best-selling products.', '<button class="primary-button" id="report-export">Export CSV</button>')+`<article class="panel"><div class="toolbar"><select id="report-period"><option value="today">Today</option><option value="week">Last 7 days</option><option value="month">This month</option><option value="all">All time</option></select></div><div id="report-summary" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:20px;padding:20px 0"></div></article><article class="panel" style="margin-top:20px"><h3>Best-selling products</h3><div class="table-wrapper"><table><thead><tr><th>Product</th><th>Units sold</th><th>Revenue</th><th>Gross profit</th></tr></thead><tbody id="report-rows"></tbody></table></div></article>`;let filtered=[];function render(){const now=new Date(),start=new Date();start.setDate(now.getDate()-6);const date=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const today=localDate(),period=el('report-period').value;filtered=getData(SALES).filter(s=>period==='all'||(s.date<=today&&(period==='today'?s.date===today:period==='week'?s.date>=date(start):s.date.startsWith(today.slice(0,7)))));const totals=new Map();let revenue=0,profit=0,units=0;for(const s of filtered){revenue+=saleTotal(s);profit+=s.profitCents??s.items.reduce((n,i)=>n+(i.priceCents-i.costCents)*i.quantity,0);for(const i of s.items){units+=i.quantity;const p=totals.get(i.id)||{name:i.name,qty:0,revenue:0,profit:0};p.qty+=i.quantity;p.revenue+=i.priceCents*i.quantity;p.profit+=(i.priceCents-i.costCents)*i.quantity;totals.set(i.id,p);}}el('report-summary').innerHTML=[['Revenue',money(revenue)],['Gross profit',money(profit)],['Transactions',filtered.length],['Units sold',units]].map(([k,v])=>`<div><small class="muted">${k}</small><h2>${v}</h2></div>`).join('');el('report-rows').innerHTML=[...totals.values()].sort((a,b)=>b.qty-a.qty).map(p=>`<tr><td>${escapeHTML(p.name)}</td><td>${p.qty}</td><td>${money(p.revenue)}</td><td>${money(p.profit)}</td></tr>`).join('')||'<tr><td colspan="4" class="empty-state">No sales in this period.</td></tr>'; }el('report-period').onchange=render;el('report-export').onclick=()=>{const cell=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';const rows=[['Transaction','Date','Payment method','Revenue (PHP)','Gross profit (PHP)'],...filtered.map(s=>[s.id,s.date,s.method,(saleTotal(s)/100).toFixed(2),((s.profitCents??0)/100).toFixed(2)])];download('stockpilot-sales.csv','\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');};render();}
    function settingsPage(){const b=settings();root.innerHTML=heading('Business Settings','Customize your business details and back up your records.')+`<article class="panel"><form id="business-form"><div class="form-grid"><label>Business name<input id="business-name" required maxlength="100"></label><label>Contact information<input id="business-contact" maxlength="150"></label><label class="full-width">Address<input id="business-address" maxlength="250"></label><label>Currency<input value="PHP — Philippine Peso" readonly></label></div><div class="dialog-actions"><button class="primary-button">Save settings</button></div></form></article><article class="panel" style="margin-top:20px"><h3>Data backup</h3><p>Export a JSON copy of your products, sales and business settings. Keep this file private.</p><button class="secondary-button" id="backup-export">Download backup</button></article>`;el('business-name').value=b.name||'StockPilot';el('business-contact').value=b.contact||'';el('business-address').value=b.address||'';el('business-form').onsubmit=e=>{e.preventDefault();const name=el('business-name').value.trim();if(!name)return alert('Enter a business name.');try{save(SETTINGS,{name,contact:el('business-contact').value.trim(),address:el('business-address').value.trim()});alert('Settings saved.');}catch{alert('Unable to save settings.');}};el('backup-export').onclick=()=>download(`stockpilot-backup-${localDate()}.json`,JSON.stringify({version:1,products:getData(PRODUCTS),sales:getData(SALES),settings:settings()},null,2),'application/json');}

    document.addEventListener("DOMContentLoaded", () => {
        const page = location.pathname.split("/").pop();

        if (page === "products.html") {
            productsPage();
        } else if (page === "pos.html") {
            posPage();
        } else if (page === "inventory.html") {
            inventoryPage();
        } else if (["sales.html", "sales-history.html", "history.html"].includes(page)) {
            salesPage();
        } else if (page === "reports.html") {
            reportsPage();
        } else if (page === "settings.html") {
            settingsPage();
        } else {
            root.innerHTML = heading(
                document.title.split("|")[0].trim(),
                "This module is coming in the next update."
            );
        }

        icons();
    });
})();
