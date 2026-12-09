
import React, { useEffect, useState } from "react";

const API = "http://localhost:3001";

function App() {

  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [search, setSearch] = useState("");

  const today = new Date().toISOString().slice(0, 10);

  // Fetch database records
  const loadData = async () => {

    const b = await fetch(`${API}/books`).then(r => r.json());
    const u = await fetch(`${API}/users`).then(r => r.json());
    const w = await fetch(`${API}/withdrawals`).then(r => r.json());

    setBooks(b);
    setUsers(u);
    setWithdrawals(w);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Calculate dashboard values
  const active = withdrawals.filter(w => !w.returned);

  const overdue = active.filter(w => w.dueDate < today);

  const available = books.reduce(
    (sum, book) => sum + Number(book.copies),
    0
  );

  // Issue book
  const issueBook = async (e) => {

    e.preventDefault();

    const form = new FormData(e.currentTarget);

    const userId = Number(form.get("userId"));
    const bookId = Number(form.get("bookId"));
    const dueDate = form.get("dueDate");

    const book = books.find(b => b.id === bookId);

    if (!book || book.copies < 1) {
      alert("Book is not available");
      return;
    }

    await fetch(`${API}/withdrawals`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId,
        bookId,
        issueDate: today,
        dueDate,
        returned: false
      })
    });

    await fetch(`${API}/books/${bookId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        copies: book.copies - 1
      })
    });

    e.target.reset();

    alert("Book issued successfully!");

    loadData();
  };

  // Return book
  const returnBook = async (record) => {

    const book = books.find(
      b => b.id === Number(record.bookId)
    );

    await fetch(`${API}/withdrawals/${record.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        returned: true
      })
    });

    if (book) {
      await fetch(`${API}/books/${book.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          copies: book.copies + 1
        })
      });
    }

    alert("Book returned successfully!");

    loadData();
  };

  // Search withdrawals
  const filtered = active.filter(w => {

    const user = users.find(
      u => u.id === Number(w.userId)
    );

    const book = books.find(
      b => b.id === Number(w.bookId)
    );

    return (
      user?.name.toLowerCase().includes(search.toLowerCase()) ||
      book?.title.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (

    <div className="container">

      <aside className="sidebar">

        <h2>📚 PageTurn</h2>

        <p>LIBRARY PORTAL</p>

        <a href="#dashboard">Dashboard</a>
        <a href="#withdrawals">Withdrawals</a>
        <a href="#issue">Issue Book</a>

        <div className="tip">
          <h3>Library Tip</h3>
          <p>Return books before their due dates.</p>
        </div>

      </aside>

      <main className="main">

        <header>
          <div>
            <h1>Library Dashboard</h1>
            <p>Manage books, users and withdrawals.</p>
          </div>
          <h3>Admin 👤</h3>
        </header>

        {/* Dashboard */}

        <section id="dashboard" className="cards">

          <div className="card">
            <h3>Total Books</h3>
            <h1>{books.length}</h1>
          </div>

          <div className="card">
            <h3>Available Copies</h3>
            <h1>{available}</h1>
          </div>

          <div className="card">
            <h3>Registered Users</h3>
            <h1>{users.length}</h1>
          </div>

          <div className="card">
            <h3>Overdue Books</h3>
            <h1>{overdue.length}</h1>
          </div>

        </section>

        {/* Withdrawal Details */}

        <section id="withdrawals" className="panel">

          <h2>User Withdrawals & Due Dates</h2>

          <input
            type="text"
            placeholder="Search user or book..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="table-container">

            <table>

              <thead>
                <tr>
                  <th>User Name</th>
                  <th>Book Name</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {filtered.map(w => {

                  const user = users.find(
                    u => u.id === Number(w.userId)
                  );

                  const book = books.find(
                    b => b.id === Number(w.bookId)
                  );

                  const late = w.dueDate < today;

                  return (

                    <tr key={w.id}>

                      <td>{user?.name}</td>

                      <td>{book?.title}</td>

                      <td>{w.issueDate}</td>

                      <td>{w.dueDate}</td>

                      <td>
                        <span className={late ? "late" : "ontime"}>
                          {late ? "Overdue" : "On Time"}
                        </span>
                      </td>

                      <td>
                        <button
                          onClick={() => returnBook(w)}
                        >
                          Return
                        </button>
                      </td>

                    </tr>

                  );

                })}

                {filtered.length === 0 && (
                  <tr>
                    <td colSpan="6">No withdrawals found</td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* Issue Book */}

        <section id="issue" className="panel">

          <h2>Issue a Book</h2>

          <form onSubmit={issueBook}>

            <label>Select User</label>

            <select name="userId" required defaultValue="">
              <option value="" disabled>Select User</option>

              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}

            </select>

            <label>Select Book</label>

            <select name="bookId" required defaultValue="">
              <option value="" disabled>Select Book</option>

              {books.filter(b => b.copies > 0).map(book => (
                <option key={book.id} value={book.id}>
                  {book.title}
                </option>
              ))}

            </select>

            <label>Due Date</label>

            <input
              type="date"
              name="dueDate"
              min={today}
              required
            />

            <button type="submit">
              Issue Book
            </button>

          </form>

        </section>

        <footer>
          Library Management System | React JS & JSON Server
        </footer>

      </main>

    </div>

  );

}

export default App;
