import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });
  const [page, setPage] = useState("Dashboard");

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  const navItems = useMemo(() => {
    const role = user?.role;
    const all = [
      { key: "Dashboard", roles: ["ADMIN", "SALES", "WAREHOUSE", "ACCOUNTS"] },
      { key: "Customers", roles: ["ADMIN", "SALES", "ACCOUNTS"] },
      { key: "Products", roles: ["ADMIN", "SALES", "WAREHOUSE", "ACCOUNTS"] },
      { key: "Stock Log", roles: ["ADMIN", "WAREHOUSE", "ACCOUNTS"] },
      { key: "Challans", roles: ["ADMIN", "SALES", "WAREHOUSE", "ACCOUNTS"] },
    ];
    return all.filter((item) => !role || item.roles.includes(role));
  }, [user]);

  if (!token) {
    return (
      <Login
        onLogin={(t, u) => {
          localStorage.setItem("token", t);
          localStorage.setItem("user", JSON.stringify(u));
          setToken(t);
          setUser(u);
        }}
      />
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1>FundsRoom</h1>
        <p className="subtitle">Mini ERP + CRM</p>

        {navItems.map((item) => (
          <button
            key={item.key}
            className={page === item.key ? "nav active" : "nav"}
            onClick={() => setPage(item.key)}
          >
            {item.key}
          </button>
        ))}

        <button className="nav logout" onClick={logout}>
          Logout
        </button>
      </aside>

      <main className="main">
        <header>
          <div>
            <h2>{page}</h2>
            <span>Operations Management Portal</span>
          </div>
          <div className="user">
            {user?.name || "User"} · {user?.role || "ROLE"}
          </div>
        </header>

        {page === "Dashboard" && <Dashboard token={token} />}
        {page === "Customers" && <Customers token={token} user={user} />}
        {page === "Products" && <Products token={token} user={user} />}
        {page === "Stock Log" && <StockLog token={token} />}
        {page === "Challans" && <Challans token={token} user={user} />}
      </main>
    </div>
  );
}

async function api(path, token, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload?.data && Array.isArray(payload.data)) return payload.data;
  return [];
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("admin@fundsroom.com");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState("");

  const demos = [
    { role: "Admin", email: "admin@fundsroom.com", password: "Admin@123" },
    { role: "Sales", email: "sales@fundsroom.com", password: "Sales@123" },
    {
      role: "Warehouse",
      email: "warehouse@fundsroom.com",
      password: "Warehouse@123",
    },
    {
      role: "Accounts",
      email: "accounts@fundsroom.com",
      password: "Accounts@123",
    },
  ];

  const login = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed");
      onLogin(data.token, data.user);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="login">
      <form onSubmit={login} className="login-card">
        <h1>FundsRoom</h1>
        <p>Mini ERP + CRM</p>

        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />
        <button type="submit">Login</button>
        {error && <p className="error">{error}</p>}

        <div className="demo-users">
          {demos.map((d) => (
            <button
              key={d.email}
              type="button"
              className="link"
              onClick={() => {
                setEmail(d.email);
                setPassword(d.password);
              }}
            >
              {d.role}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}

function Dashboard({ token }) {
  const [stats, setStats] = useState(null);
  const [challans, setChallans] = useState([]);

  useEffect(() => {
    Promise.all([
      api("/dashboard", token),
      api("/challans?limit=5", token),
    ])
      .then(([s, ch]) => {
        setStats(s);
        setChallans(unwrapList(ch));
      })
      .catch(console.error);
  }, [token]);

  return (
    <div>
      <div className="cards">
        <Card title="Customers" value={stats?.customers ?? "—"} />
        <Card title="Products" value={stats?.products ?? "—"} />
        <Card title="Challans Confirmed" value={stats?.confirmedChallans ?? "—"} />
        <Card title="Low Stock" value={stats?.lowStock ?? "—"} danger />
      </div>

      <section className="panel">
        <h3>Recent Challans</h3>
        <table>
          <thead>
            <tr>
              <th>Challan</th>
              <th>Customer</th>
              <th>Qty</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {challans.map((c) => (
              <tr key={c.id}>
                <td>{c.challanNo}</td>
                <td>{c.customer?.name}</td>
                <td>{c.totalQuantity}</td>
                <td>
                  <Badge text={c.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Customers({ token, user }) {
  const canWrite = ["ADMIN", "SALES"].includes(user?.role);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    name: "",
    businessName: "",
    mobile: "",
    email: "",
    gstNumber: "",
    type: "RETAIL",
    status: "LEAD",
    address: "",
    followUpDate: "",
    notes: "",
  });
  const [followUpNote, setFollowUpNote] = useState("");
  const [followUpAt, setFollowUpAt] = useState("");
  const [editingId, setEditingId] = useState(null);

  const load = (q = search) =>
    api(`/customers?search=${encodeURIComponent(q || "")}`, token)
      .then((res) => setCustomers(unwrapList(res)))
      .catch((e) => alert(e.message));

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: "",
      businessName: "",
      mobile: "",
      email: "",
      gstNumber: "",
      type: "RETAIL",
      status: "LEAD",
      address: "",
      followUpDate: "",
      notes: "",
    });
  };

  const saveCustomer = async () => {
    if (!form.name.trim() || !form.businessName.trim()) {
      return alert("Customer name and business name are required");
    }

    try {
      const payload = {
        ...form,
        followUpDate: form.followUpDate || null,
        gstNumber: form.gstNumber || null,
        email: form.email || null,
        mobile: form.mobile || null,
        address: form.address || null,
        notes: form.notes || null,
      };

      if (editingId) {
        await api(`/customers/${editingId}`, token, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api("/customers", token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      resetForm();
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const openDetail = async (id) => {
    try {
      const detail = await api(`/customers/${id}`, token);
      setSelected(detail);
    } catch (e) {
      alert(e.message);
    }
  };

  const startEdit = (c) => {
    setEditingId(c.id);
    setForm({
      name: c.name || "",
      businessName: c.businessName || "",
      mobile: c.mobile || "",
      email: c.email || "",
      gstNumber: c.gstNumber || "",
      type: c.type || "RETAIL",
      status: c.status || "LEAD",
      address: c.address || "",
      followUpDate: c.followUpDate ? c.followUpDate.slice(0, 10) : "",
      notes: c.notes || "",
    });
  };

  const addFollowUp = async () => {
    if (!selected || !followUpNote.trim()) return;
    try {
      await api(`/customers/${selected.id}/follow-ups`, token, {
        method: "POST",
        body: JSON.stringify({
          note: followUpNote,
          followUpAt: followUpAt || null,
        }),
      });
      setFollowUpNote("");
      setFollowUpAt("");
      openDetail(selected.id);
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <div className="split">
      <section className="panel">
        <h3>Customers</h3>
        <div className="form-row">
          <input
            placeholder="Search name, mobile, business..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button onClick={() => load(search)}>Search</button>
        </div>

        {canWrite && (
          <div className="form-grid">
            <input
              placeholder="Customer name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Business name *"
              value={form.businessName}
              onChange={(e) =>
                setForm({ ...form, businessName: e.target.value })
              }
            />
            <input
              placeholder="Mobile"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
            <input
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              placeholder="GST (optional)"
              value={form.gstNumber}
              onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="RETAIL">Retail</option>
              <option value="WHOLESALE">Wholesale</option>
              <option value="DISTRIBUTOR">Distributor</option>
            </select>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="LEAD">Lead</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <input
              type="date"
              value={form.followUpDate}
              onChange={(e) =>
                setForm({ ...form, followUpDate: e.target.value })
              }
            />
            <input
              placeholder="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
            <input
              placeholder="Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
            <button onClick={saveCustomer}>
              {editingId ? "Update Customer" : "+ Add Customer"}
            </button>
            {editingId && (
              <button className="link" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
        )}

        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Business</th>
              <th>Mobile</th>
              <th>Type</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id}>
                <td>
                  <button className="link" onClick={() => openDetail(c.id)}>
                    {c.name}
                  </button>
                </td>
                <td>{c.businessName}</td>
                <td>{c.mobile || "-"}</td>
                <td>{c.type}</td>
                <td>
                  <Badge text={c.status} />
                </td>
                <td>
                  {canWrite && (
                    <button className="link" onClick={() => startEdit(c)}>
                      Edit
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {selected && (
        <section className="panel">
          <h3>Customer Detail</h3>
          <p>
            <strong>{selected.name}</strong> · {selected.businessName}
          </p>
          <p>
            {selected.mobile || "-"} · {selected.email || "-"}
          </p>
          <p>
            {selected.type} · <Badge text={selected.status} />
          </p>
          <p>{selected.address || "No address"}</p>
          <p>{selected.notes || "No notes"}</p>

          {canWrite && (
            <div className="form-row">
              <input
                placeholder="Follow-up note"
                value={followUpNote}
                onChange={(e) => setFollowUpNote(e.target.value)}
              />
              <input
                type="date"
                value={followUpAt}
                onChange={(e) => setFollowUpAt(e.target.value)}
              />
              <button onClick={addFollowUp}>Add follow-up</button>
            </div>
          )}

          <h4>Follow-ups</h4>
          <ul className="timeline">
            {(selected.followUps || []).map((f) => (
              <li key={f.id}>
                <strong>{f.createdBy?.name}</strong>{" "}
                <span>{new Date(f.createdAt).toLocaleString()}</span>
                <div>{f.note}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Products({ token, user }) {
  const canWrite = ["ADMIN", "WAREHOUSE"].includes(user?.role);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    sku: "",
    name: "",
    category: "",
    price: "",
    stock: "0",
    minimumStock: "0",
    warehouse: "",
    location: "",
  });
  const [editingId, setEditingId] = useState(null);

  const load = (q = search) =>
    api(`/products?search=${encodeURIComponent(q || "")}`, token)
      .then((res) => setProducts(unwrapList(res)))
      .catch((e) => alert(e.message));

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!form.sku || !form.name || form.price === "") {
      return alert("SKU, name and price are required");
    }
    try {
      const payload = {
        sku: form.sku,
        name: form.name,
        category: form.category || null,
        price: Number(form.price),
        minimumStock: Number(form.minimumStock || 0),
        warehouse: form.warehouse || null,
        location: form.location || null,
        ...(editingId ? {} : { stock: Number(form.stock || 0) }),
      };

      if (editingId) {
        await api(`/products/${editingId}`, token, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api("/products", token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setEditingId(null);
      setForm({
        sku: "",
        name: "",
        category: "",
        price: "",
        stock: "0",
        minimumStock: "0",
        warehouse: "",
        location: "",
      });
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const stockMove = async (product) => {
    const type = prompt("Movement type (IN or OUT):", "IN");
    if (!type || !["IN", "OUT"].includes(type.toUpperCase())) return;
    const quantity = Number(prompt("Quantity:"));
    const reason = prompt("Reason:");
    if (!quantity || !reason) return;

    try {
      await api(`/products/${product.id}/stock`, token, {
        method: "POST",
        body: JSON.stringify({
          quantity,
          type: type.toUpperCase(),
          reason,
        }),
      });
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <section className="panel">
      <h3>Products & Inventory</h3>
      <div className="form-row">
        <input
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button onClick={() => load(search)}>Search</button>
      </div>

      {canWrite && (
        <div className="form-grid">
          <input
            placeholder="SKU *"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
          />
          <input
            placeholder="Product name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            placeholder="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
          />
          <input
            placeholder="Unit price *"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
          />
          {!editingId && (
            <input
              placeholder="Opening stock"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          )}
          <input
            placeholder="Min stock alert"
            value={form.minimumStock}
            onChange={(e) =>
              setForm({ ...form, minimumStock: e.target.value })
            }
          />
          <input
            placeholder="Warehouse"
            value={form.warehouse}
            onChange={(e) => setForm({ ...form, warehouse: e.target.value })}
          />
          <input
            placeholder="Location"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
          />
          <button onClick={save}>
            {editingId ? "Update Product" : "+ Add Product"}
          </button>
        </div>
      )}

      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Product</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Location</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>{p.sku}</td>
              <td>{p.name}</td>
              <td>{p.category || "-"}</td>
              <td>₹{Number(p.price).toLocaleString()}</td>
              <td className={p.stock <= p.minimumStock ? "low" : ""}>
                {p.stock} / min {p.minimumStock}
              </td>
              <td>
                {[p.warehouse, p.location].filter(Boolean).join(" · ") || "-"}
              </td>
              <td>
                {canWrite && (
                  <>
                    <button
                      className="link"
                      onClick={() => {
                        setEditingId(p.id);
                        setForm({
                          sku: p.sku,
                          name: p.name,
                          category: p.category || "",
                          price: String(p.price),
                          stock: String(p.stock),
                          minimumStock: String(p.minimumStock),
                          warehouse: p.warehouse || "",
                          location: p.location || "",
                        });
                      }}
                    >
                      Edit
                    </button>{" "}
                    <button className="link" onClick={() => stockMove(p)}>
                      Stock
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function StockLog({ token }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    api("/products/movements?limit=50", token)
      .then((res) => setItems(unwrapList(res)))
      .catch((e) => alert(e.message));
  }, [token]);

  return (
    <section className="panel">
      <h3>Stock Movement Log</h3>
      <table>
        <thead>
          <tr>
            <th>When</th>
            <th>Product</th>
            <th>Type</th>
            <th>Qty</th>
            <th>Reason</th>
            <th>By</th>
          </tr>
        </thead>
        <tbody>
          {items.map((m) => (
            <tr key={m.id}>
              <td>{new Date(m.createdAt).toLocaleString()}</td>
              <td>
                {m.product?.name} ({m.product?.sku})
              </td>
              <td>
                <Badge text={m.type} />
              </td>
              <td>{m.quantity}</td>
              <td>{m.reason || m.reference || "-"}</td>
              <td>{m.createdBy?.name || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Challans({ token, user }) {
  const canWrite = ["ADMIN", "SALES"].includes(user?.role);
  const canCancel = ["ADMIN", "SALES", "ACCOUNTS"].includes(user?.role);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [challans, setChallans] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [lines, setLines] = useState([{ productId: "", quantity: 1 }]);

  const load = async () => {
    try {
      const [c, p, ch] = await Promise.all([
        api("/customers?limit=100", token),
        api("/products?limit=100", token),
        api("/challans?limit=50", token),
      ]);
      setCustomers(unwrapList(c));
      setProducts(unwrapList(p));
      setChallans(unwrapList(ch));
    } catch (e) {
      alert(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createChallan = async (status) => {
    if (!customerId || lines.some((l) => !l.productId || Number(l.quantity) <= 0)) {
      return alert("Select customer and valid product lines");
    }

    try {
      await api("/challans", token, {
        method: "POST",
        body: JSON.stringify({
          customerId,
          status,
          items: lines.map((l) => ({
            productId: l.productId,
            quantity: Number(l.quantity),
          })),
        }),
      });
      setCustomerId("");
      setLines([{ productId: "", quantity: 1 }]);
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const confirmChallan = async (id) => {
    try {
      await api(`/challans/${id}/confirm`, token, { method: "POST" });
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const cancelChallan = async (id) => {
    try {
      await api(`/challans/${id}/cancel`, token, { method: "POST" });
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <section className="panel">
      <h3>Sales Challans</h3>

      {canWrite && (
        <>
          <div className="form-row">
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              <option value="">Select customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.businessName}
                </option>
              ))}
            </select>
            <button
              className="link"
              onClick={() =>
                setLines((prev) => [...prev, { productId: "", quantity: 1 }])
              }
            >
              + Line
            </button>
          </div>

          {lines.map((line, idx) => (
            <div className="form-row" key={idx}>
              <select
                value={line.productId}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === idx ? { ...l, productId: e.target.value } : l
                    )
                  )
                }
              >
                <option value="">Select product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — stock {p.stock}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min="1"
                value={line.quantity}
                onChange={(e) =>
                  setLines((prev) =>
                    prev.map((l, i) =>
                      i === idx ? { ...l, quantity: e.target.value } : l
                    )
                  )
                }
              />
              <button
                className="link"
                disabled={lines.length === 1}
                onClick={() =>
                  setLines((prev) => prev.filter((_, i) => i !== idx))
                }
              >
                Remove
              </button>
            </div>
          ))}

          <div className="form-row">
            <button onClick={() => createChallan("DRAFT")}>Save Draft</button>
            <button onClick={() => createChallan("CONFIRMED")}>
              Confirm & Reduce Stock
            </button>
          </div>
        </>
      )}

      <table>
        <thead>
          <tr>
            <th>Challan No.</th>
            <th>Customer</th>
            <th>Items</th>
            <th>Total Qty</th>
            <th>Created By</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {challans.map((c) => (
            <tr key={c.id}>
              <td>{c.challanNo}</td>
              <td>{c.customer?.name}</td>
              <td>{c.items?.length || 0}</td>
              <td>{c.totalQuantity}</td>
              <td>{c.createdBy?.name || "-"}</td>
              <td>
                <Badge text={c.status} />
              </td>
              <td>
                {c.status === "DRAFT" && canWrite && (
                  <button className="link" onClick={() => confirmChallan(c.id)}>
                    Confirm
                  </button>
                )}{" "}
                {c.status !== "CANCELLED" && canCancel && (
                  <button className="link" onClick={() => cancelChallan(c.id)}>
                    Cancel
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Card({ title, value, danger }) {
  return (
    <div className="card">
      <span>{title}</span>
      <strong className={danger ? "low" : ""}>{value}</strong>
    </div>
  );
}

function Badge({ text }) {
  return <span className={`badge ${String(text).toLowerCase()}`}>{text}</span>;
}

export default App;
