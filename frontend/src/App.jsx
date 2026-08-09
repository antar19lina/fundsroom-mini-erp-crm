import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5000/api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [page, setPage] = useState("Dashboard");

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  if (!token) {
    return <Login onLogin={(t) => {
      localStorage.setItem("token", t);
      setToken(t);
    }} />;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1>FundsRoom</h1>
        <p>Mini ERP + CRM</p>

        {["Dashboard", "Customers", "Products", "Challans"].map((item) => (
          <button
            key={item}
            className={page === item ? "nav active" : "nav"}
            onClick={() => setPage(item)}
          >
            {item}
          </button>
        ))}

        <button className="nav logout" onClick={logout}>Logout</button>
      </aside>

      <main className="main">
        <header>
          <div>
            <h2>{page}</h2>
            <span>Operations Management Portal</span>
          </div>
          <div className="user">Admin</div>
        </header>

        {page === "Dashboard" && <Dashboard token={token} />}
        {page === "Customers" && <Customers token={token} />}
        {page === "Products" && <Products token={token} />}
        {page === "Challans" && <Challans token={token} />}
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

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("admin@fundsroom.com");
  const [password, setPassword] = useState("Admin@123");
  const [error, setError] = useState("");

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

      onLogin(data.token);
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
      </form>
    </div>
  );
}

function Dashboard({ token }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [challans, setChallans] = useState([]);

  useEffect(() => {
    Promise.all([
      api("/customers", token),
      api("/products", token),
      api("/challans", token),
    ])
      .then(([c, p, ch]) => {
        setCustomers(c);
        setProducts(p);
        setChallans(ch);
      })
      .catch(console.error);
  }, [token]);

  return (
    <div>
      <div className="cards">
        <Card title="Customers" value={customers.length} />
        <Card title="Products" value={products.length} />
        <Card title="Challans" value={challans.length} />
        <Card
          title="Low Stock"
          value={products.filter((p) => p.stock < 5).length}
          danger
        />
      </div>

      <section className="panel">
        <h3>Recent Challans</h3>
        <table>
          <thead>
            <tr>
              <th>Challan</th>
              <th>Customer</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {challans.slice(0, 5).map((c) => (
              <tr key={c.id}>
                <td>{c.challanNo}</td>
                <td>{c.customer?.name}</td>
                <td><Badge text={c.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Customers({ token }) {
  const [customers, setCustomers] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  const load = () =>
    api("/customers", token).then(setCustomers).catch(console.error);

  useEffect(() => {
    load();
  }, []);

  const addCustomer = async () => {
    if (!name.trim()) return alert("Customer name is required");

    try {
      await api("/customers", token, {
        method: "POST",
        body: JSON.stringify({ name, phone, email }),
      });

      setName("");
      setPhone("");
      setEmail("");
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <section className="panel">
      <h3>Customers</h3>

      <div className="form-row">
        <input
          placeholder="Customer name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button onClick={addCustomer}>+ Add Customer</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.id}>
              <td>{c.name}</td>
              <td>{c.email || "-"}</td>
              <td>{c.phone || "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Products({ token }) {
  const [products, setProducts] = useState([]);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");

  const load = () =>
    api("/products", token).then(setProducts).catch(console.error);

  useEffect(() => {
    load();
  }, []);

  const addProduct = async () => {
    if (!sku || !name || !price) {
      return alert("SKU, name and price are required");
    }

    try {
      await api("/products", token, {
        method: "POST",
        body: JSON.stringify({
          sku,
          name,
          price: Number(price),
          stock: Number(stock || 0),
        }),
      });

      setSku("");
      setName("");
      setPrice("");
      setStock("");
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const stockMove = async (product) => {
    const quantity = Number(prompt("Quantity to add:"));
    if (!quantity) return;

    try {
      await api(`/products/${product.id}/stock`, token, {
        method: "POST",
        body: JSON.stringify({
          quantity,
          type: "IN",
          reference: "Dashboard stock update",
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
        <input placeholder="SKU" value={sku} onChange={(e) => setSku(e.target.value)} />
        <input placeholder="Product name" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
        <input placeholder="Initial stock" value={stock} onChange={(e) => setStock(e.target.value)} />
        <button onClick={addProduct}>+ Add Product</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>SKU</th>
            <th>Product</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>{p.sku}</td>
              <td>{p.name}</td>
              <td>₹{Number(p.price).toLocaleString()}</td>
              <td className={p.stock < 5 ? "low" : ""}>{p.stock}</td>
              <td>
                <button className="link" onClick={() => stockMove(p)}>
                  + Stock
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Challans({ token }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [challans, setChallans] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);

  const load = async () => {
    try {
      const [c, p, ch] = await Promise.all([
        api("/customers", token),
        api("/products", token),
        api("/challans", token),
      ]);

      setCustomers(c);
      setProducts(p);
      setChallans(ch);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createChallan = async () => {
    if (!customerId || !productId || Number(quantity) <= 0) {
      return alert("Select customer, product and quantity");
    }

    try {
      await api("/challans", token, {
        method: "POST",
        body: JSON.stringify({
          customerId,
          items: [
            {
              productId,
              quantity: Number(quantity),
            },
          ],
        }),
      });

      setCustomerId("");
      setProductId("");
      setQuantity(1);
      load();
    } catch (e) {
      alert(e.message);
    }
  };

  const confirmChallan = async (id) => {
    try {
      await api(`/challans/${id}/confirm`, token, {
        method: "POST",
        body: JSON.stringify({}),
      });

      load();
    } catch (e) {
      alert(e.message);
    }
  };

  return (
    <section className="panel">
      <h3>Sales Challans</h3>

      <div className="form-row">
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
          <option value="">Select customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        <select value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">Select product</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — Stock {p.stock}
            </option>
          ))}
        </select>

        <input
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />

        <button onClick={createChallan}>+ Create Challan</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>Challan No.</th>
            <th>Customer</th>
            <th>Items</th>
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
              <td><Badge text={c.status} /></td>
              <td>
                {c.status === "DRAFT" && (
                  <button
                    className="link"
                    onClick={() => confirmChallan(c.id)}
                  >
                    Confirm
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
  return <span className={`badge ${text.toLowerCase()}`}>{text}</span>;
}

export default App;
