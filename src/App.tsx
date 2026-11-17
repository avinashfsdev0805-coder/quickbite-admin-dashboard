import { useState } from "react";
import "./App.css";

import MenuItems from "./components/MenuItems";

function App() {
  // Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Navigation state
  const [activePage, setActivePage] = useState("Dashboard");

  // Navigation items
  const navigationItems = [
    { name: "Dashboard", icon: "▦" },
    { name: "Menu Items", icon: "🍽" },
    { name: "Orders", icon: "▤" },
    { name: "Settings", icon: "⚙" },
  ];

  return (
    <div className="app-container">
      {/* Application Header */}
      <header className="app-header">
        <div className="brand">
          <div className="brand-logo">QB</div>

          <div className="brand-info">
            <h2>QuickBite</h2>
            <span>Benne's Admin</span>
          </div>
        </div>
      </header>

      {/* Workspace */}
      <div
        className={`workspace ${
          isSidebarOpen ? "sidebar-open" : "sidebar-closed"
        }`}
      >
        {/* Sidebar */}
        <aside className="sidebar">
          <button
            className="menu-toggle"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label="Toggle sidebar"
            aria-expanded={isSidebarOpen}
          >
            ☰
          </button>

          <nav className="sidebar-nav">
            {navigationItems.map((item) => (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
                title={item.name}
              >
                <span className="nav-icon">{item.icon}</span>

                {isSidebarOpen && (
                  <span className="nav-label">{item.name}</span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          <section className="dashboard-content">
            <h1>{activePage}</h1>

            
              {activePage === "Dashboard" && (
                <div className="dashboard-content">
                  <h1>Dashboard Overview</h1>
                  <p>Welcome to Benne's restaurant management.</p>
                  {/* Keep your existing statistics cards here */}
                  <div className="stats-grid">
                <div className="stat-card">
                  <h3>Total Menu Items</h3>
                  <p>10</p>
                </div>

                <div className="stat-card">
                  <h3>Total Orders</h3>
                  <p>0</p>
                </div>

                <div className="stat-card">
                  <h3>Pending Orders</h3>
                  <p>0</p>
                </div>
              </div>
                </div>
              )}

              {activePage === 'Menu Items' && <MenuItems />}
            
          </section>
        </main>
      </div>
    </div>
  );
}

export default App;
