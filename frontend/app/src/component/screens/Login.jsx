import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [currentUser, setCurrentUser] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    // Check if user is already saved in localStorage or check backend session
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("user");
      }
    }
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const response = await fetch("/api/login/", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.is_authenticated && data.user) {
          setCurrentUser(data.user);
          localStorage.setItem("user", JSON.stringify(data.user));
          window.dispatchEvent(new Event("authChange"));
        }
      }
    } catch (err) {
      console.log("Session check error:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!username.trim() || !password.trim()) {
      setError("Please fill in both Username and Password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/login/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess("Login successful! Redirecting...");
        if (data.user) {
          localStorage.setItem("user", JSON.stringify(data.user));
          setCurrentUser(data.user);
          window.dispatchEvent(new Event("authChange"));
        }
        setTimeout(() => {
          navigate("/");
        }, 1000);
      } else {
        setError(data.error || "Authentication failed. Please check your credentials.");
      }
    } catch (err) {
      console.error("Login request error:", err);
      setError("Unable to connect to the authentication server. Please check your network or try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/logout/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      localStorage.removeItem("user");
      setCurrentUser(null);
      setSuccess("You have been logged out successfully.");
      window.dispatchEvent(new Event("authChange"));
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center py-5 px-3"
      style={{
        minHeight: "85vh",
        backgroundColor: "#f1f5f9",
      }}
    >
      <div className="card border-0 shadow-lg rounded-4 w-100" style={{ maxWidth: "440px", overflow: "hidden" }}>
        {/* Header decoration bar */}
        <div
          style={{
            height: "6px",
            background: "linear-gradient(90deg, #3b82f6 0%, #6366f1 50%, #8b5cf6 100%)",
          }}
        />

        <div className="card-body p-4 p-sm-5">
          {/* Brand & Title */}
          <div className="text-center mb-4">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3 shadow-sm"
              style={{
                width: "60px",
                height: "60px",
                backgroundColor: "#eff6ff",
                color: "#2563eb",
                fontSize: "26px",
              }}
            >
              ⚡
            </div>
            <h3 className="fw-bold text-dark mb-1">Electricity Board</h3>
            <p className="text-muted small mb-0">Officer &amp; Staff Authentication Portal</p>
          </div>

          {/* Already logged in view */}
          {currentUser ? (
            <div className="text-center py-3">
              <div className="alert alert-success border-0 shadow-sm rounded-3 py-3 mb-4">
                <h6 className="fw-bold mb-1">Logged In</h6>
                <p className="mb-0 small">
                  You are signed in as <strong>{currentUser.username}</strong>
                  {currentUser.email && ` (${currentUser.email})`}.
                </p>
              </div>

              <div className="d-grid gap-2">
                <Link to="/" className="btn btn-primary py-2 rounded-pill fw-semibold">
                  Go to Applicants List
                </Link>
                <Link to="/StatisticsCollection" className="btn btn-outline-secondary py-2 rounded-pill fw-medium">
                  View Analytics Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-outline-danger py-2 rounded-pill fw-medium mt-2"
                  disabled={loading}
                >
                  {loading ? (
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                  ) : null}
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            /* Login Form */
            <form onSubmit={handleSubmit} noValidate>
              {/* Alert Feedback */}
              {error && (
                <div className="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center" role="alert">
                  <span className="me-2" style={{ fontSize: "16px" }}>⚠️</span>
                  <div>{error}</div>
                </div>
              )}

              {success && (
                <div className="alert alert-success py-2 px-3 small rounded-3 mb-3 d-flex align-items-center" role="alert">
                  <span className="me-2" style={{ fontSize: "16px" }}>✅</span>
                  <div>{success}</div>
                </div>
              )}

              {/* Username Input */}
              <div className="mb-3">
                <label className="form-label text-secondary fw-semibold small mb-1" htmlFor="login-username">
                  Username
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted" style={{ borderRadius: "8px 0 0 8px" }}>
                    👤
                  </span>
                  <input
                    type="text"
                    id="login-username"
                    className="form-control border-start-0 ps-0"
                    style={{ borderRadius: "0 8px 8px 0" }}
                    placeholder="Enter username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="mb-3">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <label className="form-label text-secondary fw-semibold small mb-0" htmlFor="login-password">
                    Password
                  </label>
                </div>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted" style={{ borderRadius: "8px 0 0 8px" }}>
                    🔒
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="login-password"
                    className="form-control border-start-0 border-end-0 ps-0"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-secondary border border-start-0 bg-white"
                    style={{ borderRadius: "0 8px 8px 0" }}
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex="-1"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="d-flex justify-content-between align-items-center mb-4">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="rememberMeCheckbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <label className="form-check-label small text-muted" htmlFor="rememberMeCheckbox">
                    Remember me
                  </label>
                </div>
                <span className="small text-primary text-decoration-none" style={{ cursor: "pointer" }} onClick={() => setError("Please contact system administrator to reset credentials.")}>
                  Forgot Password?
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="btn btn-primary w-100 py-2 rounded-3 fw-bold shadow-sm d-flex align-items-center justify-content-center gap-2"
                style={{
                  background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)",
                  border: "none",
                }}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign In</span>
                )}
              </button>
            </form>
          )}

          {/* Footer Note */}
          <div className="mt-4 pt-3 border-top text-center">
            <Link to="/" className="small text-muted text-decoration-none">
              &larr; Return to Home page
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
