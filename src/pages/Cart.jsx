import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  ShieldCheck,
  LogIn,
  UserPlus,
  ArrowRight,
  Lock,
  CheckCircle2,
  Truck,
  Trash2,
  Sparkles,
  Phone,
  UserCheck,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import "./Css/Cart.css";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Cart() {
  const { items, change, remove, total, clear } = useCart();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customerName: user?.name || "",
    phone: user?.phone || "",
    pinCode: "",
    colony: "",
    village: "",
    address: "",
    paymentMethod: "online",
  });

  // When user logs in, automatically fill in their name and mobile
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0,
  );
  const discount = items.reduce((sum, item) => {
    const lineTotal = Number(item.price || 0) * Number(item.quantity || 1);
    return sum + lineTotal * (Number(item.discountPercent || 0) / 100);
  }, 0);
  const taxable = subtotal - discount;
  const gst = taxable * 0.18;
  const delivery = taxable * 0.05;
  const grandTotal = taxable + gst + delivery;

  const payNow = async (e) => {
    e.preventDefault();

    if (!user) {
      return navigate("/login?redirect=/cart");
    }
    if (!items.length) return;

    setLoading(true);
    setMessage("");

    try {
      const payload = {
        items: items.map((item) => ({
          productId: item._id,
          quantity: item.quantity,
        })),
        ...form,
      };
      delete payload.paymentMethod;

      if (form.paymentMethod === "cash-on-delivery") {
        const { data } = await api.post("/orders/cash-on-delivery", payload);
        clear();
        navigate("/my-orders", {
          state: {
            message: "Cash on delivery order placed successfully.",
            orderId: data._id,
          },
        });
        return;
      }

      const loaded = await loadRazorpayScript();

      if (!loaded) {
        throw new Error("Razorpay Checkout could not be loaded.");
      }

      // Create order on backend
      const { data } = await api.post("/orders/payment/create-order", payload);

      const options = {
        key: data.key,
        amount: data.amount,
        currency: data.currency,
        name: "Vishwakarma Engineer Workshop",
        description: "Workshop product purchase",
        order_id: data.razorpayOrderId,

        handler: async function (response) {
          try {
            // Verify payment on backend
            const { data: verification } = await api.post("/orders/payment/verify", response);

            clear();
            navigate("/my-orders", {
              state: {
                message: verification.message,
              },
            });
          } catch (error) {
            setMessage(
              error.response?.data?.message ||
                "Payment verification failed. Please contact support.",
            );
          } finally {
            setLoading(false);
          }
        },

        prefill: {
          name: user.name || "",
          email: user.email || "",
          contact: form.phone,
        },

        theme: {
          color: "#d99a32",
        },

        modal: {
          ondismiss: function () {
            setLoading(false);
            setMessage("Payment window closed. You can try again.");
          },
        },
      };

      const paymentWindow = new window.Razorpay(options);

      paymentWindow.on("payment.failed", function (response) {
        setLoading(false);
        setMessage(
          response.error?.description || "Payment failed. Please try again.",
        );
      });

      paymentWindow.open();
    } catch (error) {
      setLoading(false);
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Could not start payment.",
      );
    }
  };

  return (
    <main className="container section cart-main-page">
      <div className="page-heading">
        <span className="eyebrow">{t("YOUR SELECTION", "आपकी चयन सूची")}</span>
        <h1>{t("Shopping Cart & Checkout", "शॉपिंग कार्ट व चेकआउट")}</h1>
      </div>

      {message && <p className="notice">{message}</p>}

      {!items.length ? (
        <div className="empty-state cart-empty-box">
          <div className="empty-cart-icon-circle">
            <ShoppingCart size={48} />
          </div>
          <h3>{t("Your cart is empty", "आपकी कार्ट खाली है")}</h3>
          <p>
            {t(
              "Explore our premium iron gates, stainless steel railings, window grills and custom fabrication items.",
              "हमारे मजबूत लोहे के गेट, स्टील रेलिंग और ग्रिल उत्पादों को देखें और अपनी पसंद का उत्पाद कार्ट में जोड़ें।"
            )}
          </p>
          <Link className="btn btn-dark" to="/products">
            {t("Explore Products Gallery", "उत्पाद गैलरी देखें")} &rarr;
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          {/* Left Column: Cart Items List */}
          <div className="cart-items">
            <div className="cart-items-header">
              <h3>
                {t("Cart Items", "कार्ट में उत्पाद")} ({items.length})
              </h3>
            </div>

            {items.map((item) => (
              <div className="cart-row" key={item._id}>
                <img src={item.image} alt={item.name} />

                <div className="cart-product">
                  <b>{item.name}</b>
                  {item.category && <span className="cart-product-category">{item.category}</span>}
                  <span className="cart-product-price">
                    ₹{Number(item.price || 0).toLocaleString("en-IN")}
                  </span>
                  {item.description && (
                    <p className="cart-product-description">{item.description}</p>
                  )}
                  {(item.heightCm || item.widthCm || item.usedMaterials?.length || item.discountPercent > 0) && (
                    <div className="cart-product-facts">
                      {(item.heightCm || item.widthCm) && (
                        <span>
                          {item.heightCm ? `H: ${item.heightCm} cm` : ""}
                          {item.heightCm && item.widthCm ? " · " : ""}
                          {item.widthCm ? `W: ${item.widthCm} cm` : ""}
                        </span>
                      )}
                      {item.usedMaterials?.length > 0 && (
                        <span>Mat: {item.usedMaterials.join(", ")}</span>
                      )}
                      {item.discountPercent > 0 && (
                        <span className="cart-discount-tag">{item.discountPercent}% OFF</span>
                      )}
                    </div>
                  )}

                  <div className="qty">
                    <button
                      type="button"
                      onClick={() => change(item._id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>

                    <span className="qty-number">{item.quantity}</span>

                    <button
                      type="button"
                      onClick={() => change(item._id, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="remove"
                  onClick={() => remove(item._id)}
                  title="Remove item"
                >
                  <Trash2 size={15} style={{ marginRight: "4px" }} />
                  {t("Remove", "हटाएं")}
                </button>
              </div>
            ))}
          </div>

          {/* Right Column: Checkout & Order Summary */}
          <div className="form-card checkout cart-checkout-sidebar">
            <h2>{t("Order Summary", "ऑर्डर सारांश")}</h2>

            <div className="summary-total">
              <span>{t("Subtotal", "कुल मूल्य")}</span>
              <b>₹{subtotal.toLocaleString("en-IN")}</b>
            </div>
            {discount > 0 && (
              <div className="summary-total discount-row">
                <span>{t("Product discount", "छूट")}</span>
                <b>- ₹{discount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
              </div>
            )}
            <div className="summary-total">
              <span>{t("GST (18%)", "जीएसटी (18%)")}</span>
              <b>₹{gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
            </div>
            <div className="summary-total">
              <span>{t("Delivery charge (5%)", "डिलीवरी शुल्क (5%)")}</span>
              <b>₹{delivery.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
            </div>
            <div className="summary-total grand-total-row">
              <span>{t("Grand total", "कुल देय राशि")}</span>
              <b>₹{grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
            </div>

            {/* ============================================================== */}
            {/* 🔐 CHECKOUT AUTH GATE: GUEST VS LOGGED-IN                     */}
            {/* ============================================================== */}
            {!user ? (
              <div className="guest-checkout-gate">
                <div className="gate-header-box">
                  <Lock size={22} className="gate-lock-icon" />
                  <h4>{t("Login to Complete Checkout", "चेकआउट के लिए लॉगिन करें")}</h4>
                </div>

                <p className="gate-desc">
                  {t(
                    "Please sign in or create an account to enter delivery address and complete secure payment. Your added cart items are saved and ready!",
                    "डिलीवरी पता दर्ज करने और सुरक्षित पेमेंट करने के लिए कृपया लॉगिन करें। आपके चुने हुए उत्पाद कार्ट में सुरक्षित रहेंगे!"
                  )}
                </p>

                <div className="gate-actions">
                  <Link to="/login?redirect=/cart" className="btn btn-dark full btn-cart-login">
                    <LogIn size={17} />
                    <span>{t("Login to Proceed to Checkout", "लॉगिन करके चेकआउट करें")}</span>
                  </Link>

                  <Link to="/register?redirect=/cart" className="btn btn-secondary full btn-cart-register">
                    <UserPlus size={17} />
                    <span>{t("New Customer? Create Account", "नया ग्राहक? खाता बनाएं")}</span>
                  </Link>
                </div>

                <div className="gate-trust-footer">
                  <ShieldCheck size={16} className="gate-trust-icon" />
                  <span>
                    {t(
                      "Cart saved automatically · 100% Secure Checkout",
                      "कार्ट सुरक्षित है · सुरक्षित ऑनलाइन पेमेंट"
                    )}
                  </span>
                </div>
              </div>
            ) : (
              /* Logged In User Checkout Form */
              <form onSubmit={payNow} className="authenticated-checkout-form">
                <div className="auth-user-badge">
                  <UserCheck size={16} className="auth-user-icon" />
                  <span>
                    {t("Logged in as", "लॉगिन खाता:")} <strong>{user.name}</strong>
                    {user.phone ? ` (${user.phone})` : ""}
                  </span>
                </div>

                <label>
                  {t("Customer full name", "ग्राहक का पूरा नाम")}
                  <input
                    required
                    maxLength="180"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  />
                </label>
                <label>
                  {t("Phone number", "मोबाइल नंबर")}
                  <input
                    required
                    type="tel"
                    maxLength="30"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </label>
                <div className="two-fields">
                  <label>
                    {t("PIN code", "पिन कोड")}
                    <input
                      required
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength="6"
                      value={form.pinCode}
                      onChange={(e) =>
                        setForm({ ...form, pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) })
                      }
                    />
                  </label>
                  <label>
                    {t("Colony / Area", "कॉलोनी / मोहल्ला")}
                    <input
                      maxLength="180"
                      value={form.colony}
                      onChange={(e) => setForm({ ...form, colony: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  {t("Village / Town", "गाँव / कस्बा")}
                  <input
                    maxLength="180"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                  />
                </label>

                <label>
                  {t("Delivery / Project address", "डिलीवरी / प्रोजेक्ट पता")}
                  <textarea
                    required
                    rows="3"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </label>

                <label>
                  {t("Payment option", "भुगतान का प्रकार")}
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  >
                    <option value="online">
                      {t("Online payment (Razorpay / UPI / Cards)", "ऑनलाइन पेमेंट (Razorpay / UPI)")}
                    </option>
                    <option value="cash-on-delivery">
                      {t("Cash on delivery (COD)", "कैश ऑन डिलीवरी (COD)")}
                    </option>
                  </select>
                </label>

                <button type="submit" className="btn btn-dark full btn-pay-now" disabled={loading}>
                  {loading
                    ? t("Please wait...", "कृपया प्रतीक्षा करें...")
                    : form.paymentMethod === "cash-on-delivery"
                    ? t("Place COD Order", "COD ऑर्डर बुक करें")
                    : `${t("Pay Now", "पेमेंट करें")} ₹${grandTotal.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}`}
                </button>

                <small className="checkout-security-tag">
                  <ShieldCheck size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
                  {t("Secure payment encrypted with 256-bit SSL via Razorpay.", "256-बिट सुरक्षित एन्क्रिप्टेड पेमेंट।")}
                </small>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
