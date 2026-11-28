import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LinkContainer } from "react-router-bootstrap";

function Header() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  const loadUser = () => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        setUser(null);
      }
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    loadUser();

    // Check backend session status
    fetch("/api/login/")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.is_authenticated && data.user) {
          setUser(data.user);
          localStorage.setItem("user", JSON.stringify(data.user));
        }
      })
      .catch(() => {});

    const handleAuthChange = () => loadUser();
    window.addEventListener("authChange", handleAuthChange);
    return () => window.removeEventListener("authChange", handleAuthChange);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/logout/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
    } catch (e) {
      console.error(e);
    } finally {
      localStorage.removeItem("user");
      setUser(null);
      window.dispatchEvent(new Event("authChange"));
      navigate("/login");
    }
  };

  return (
    <>
      <nav className="navbar navbar-expand-lg bg-dark shadow-sm" data-bs-theme="dark">
        <div className="container-fluid">
          <LinkContainer to="/">
            <Link className="navbar-brand fw-bold d-flex align-items-center gap-2">
              <span style={{ fontSize: "20px" }}>⚡</span> Electricity Board
            </Link>
          </LinkContainer>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarColor01"
            aria-controls="navbarColor01"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarColor01">
            <ul className="navbar-nav me-auto">
              <li className="nav-item">
                <LinkContainer to="/">
                  <Link className="nav-link">Home</Link>
                </LinkContainer>
              </li>
              <li className="nav-item">
                <LinkContainer to="/StatisticsCollection">
                  <Link className="nav-link">Dashboard</Link>
                </LinkContainer>
              </li>
            </ul>

            <ul className="navbar-nav ms-auto align-items-center gap-2">
              {user ? (
                <>
                  <li className="nav-item text-light small d-flex align-items-center me-2">
                    <span className="badge bg-secondary px-2 py-1 rounded-pill me-1">👤 Officer</span>
                    <strong>{user.username}</strong>
                  </li>
                  <li className="nav-item">
                    <button
                      onClick={handleLogout}
                      className="btn btn-outline-light btn-sm rounded-pill px-3"
                    >
                      Logout
                    </button>
                  </li>
                </>
              ) : (
                <li className="nav-item">
                  <LinkContainer to="/login">
                    <Link className="btn btn-primary btn-sm rounded-pill px-3">
                      Login
                    </Link>
                  </LinkContainer>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
}

export default Header;

