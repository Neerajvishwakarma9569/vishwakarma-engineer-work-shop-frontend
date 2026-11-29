import React, { useState } from "react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { User, Mail, Phone, Lock, Eye, EyeOff, ArrowRight, ShoppingCart } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Css/Register.css";

export default function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const redirect = searchParams.get('redirect') || location.state?.from || '';

  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      return setError("Please enter your full name.");
    }
    if (!form.email.trim()) {
      return setError("Please enter your email address.");
    }
    const cleanPhone = form.phone.replace(/[\s\-\(\)]/g, "");
    if (!cleanPhone) {
      return setError("Please enter your 10-digit mobile number.");
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      return setError("Please enter a valid 10-digit mobile number (e.g. 9876543210).");
    }
    if (form.password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    setBusy(true);
    try {
      const u = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: cleanPhone,
        password: form.password,
      });
      const dest = u?.role === 'worker' ? '/worker-dashboard' : (redirect || '/');
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please check your details.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="register-page auth-wrap">
      <form className="form-card" onSubmit={submit}>
        <span className="eyebrow">JOIN OUR WORKSHOP</span>
        <h1>Create account</h1>

        {location.state?.notice ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 14px',
              background: '#fef3c7',
              border: '1px solid #fde68a',
              borderRadius: '8px',
              color: '#92400e',
              fontSize: '13.5px',
              fontWeight: 650,
              marginBottom: '16px',
              lineHeight: 1.45,
            }}
          >
            <ShoppingCart size={18} style={{ flexShrink: 0, color: '#d97706' }} />
            <span>{location.state.notice}</span>
          </div>
        ) : (redirect === '/cart' || redirect === '/checkout') && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 14px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '8px',
              color: '#1e40af',
              fontSize: '13px',
              fontWeight: 600,
              marginBottom: '16px',
            }}
          >
            <ShoppingCart size={17} style={{ flexShrink: 0 }} />
            <span>Create an account to complete your payment and order. Your cart products are saved!</span>
          </div>
        )}

        <label>
          Full Name <span style={{ color: "#e11d48" }}>*</span>
          <div className="auth-input-group">
            <User size={16} className="auth-input-icon" />
            <input
              type="text"
              required
              placeholder="e.g. Ramesh Vishwakarma"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </label>

        <label>
          Email Address <span style={{ color: "#e11d48" }}>*</span>
          <div className="auth-input-group">
            <Mail size={16} className="auth-input-icon" />
            <input
              type="email"
              required
              placeholder="e.g. ramesh@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
        </label>

        <label>
          Mobile Number <span style={{ color: "#e11d48" }}>*</span>
          <div className="auth-input-group">
            <Phone size={16} className="auth-input-icon" />
            <input
              type="tel"
              required
              placeholder="10-digit mobile number (e.g. 9876543210)"
              maxLength={10}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
            />
          </div>
        </label>

        <label>
          Password <span style={{ color: "#e11d48" }}>*</span>
          <div className="auth-input-group">
            <Lock size={16} className="auth-input-icon" />
            <input
              type={showPassword ? "text" : "password"}
              required
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button
              type="button"
              className="auth-pwd-toggle"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex="-1"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        {error && <p className="form-error">{error}</p>}

        <button className="btn btn-dark full" disabled={busy}>
          {busy ? "Creating account..." : "Sign up"}{" "}
          <ArrowRight size={15} style={{ marginLeft: "6px" }} />
        </button>

        <p className="auth-switch">
          Already have an account?{" "}
          <Link to={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}>
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}
