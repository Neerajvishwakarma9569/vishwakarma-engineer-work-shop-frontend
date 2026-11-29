import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  CreditCard,
  ShieldCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
  Truck,
  MapPin,
  UserCheck,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  Phone,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import "./Css/Checkout.css";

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

export default function Checkout() {
  const { items, clear } = useCart();
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const singleItem = location.state?.singleItem || null;
  const checkoutItems = singleItem ? [singleItem] : items;

  const [form, setForm] = useState({
    customerName: user?.name || "",
    phone: user?.phone || "",
    pinCode: "",
    colony: "",
    village: "",
    address: "",
    paymentMethod: "online",
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Protect Checkout: If user is not logged in after auth loads, redirect to login
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login?redirect=/checkout", {
        replace: true,
        state: {
          notice: t(
            "Please sign in or create an account to view payment and delivery details.",
            "पेमेंट व डिलीवरी विकल्प देखने के लिए कृपया लॉगिन या साइनअप करें।"
          ),
          singleItem,
        },
      });
    }
  }, [user, authLoading, navigate, t, singleItem]);

  // Pre-fill user data when user is loaded
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  // Calculate prices
  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const discount = checkoutItems.reduce((sum, item) => {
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
      navigate("/login?redirect=/checkout");
      return;
    }
    if (!checkoutItems.length) {
      setMessage(t("No products found to purchase.", "खरीदने के लिए कोई उत्पाद नहीं मिला।"));
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const payload = {
        items: checkoutItems.map((item) => ({
          productId: item._id,
          quantity: item.quantity || 1,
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
                "Payment verification failed. Please contact support."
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
          response.error?.description || "Payment failed. Please try again."
        );
      });

      paymentWindow.open();
    } catch (error) {
      setLoading(false);
      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Could not start payment."
      );
    }
  };

  if (!checkoutItems.length && !loading) {
    return (
      <main className="container section checkout-empty-wrap">
        <div className="checkout-empty-box">
          <AlertCircle size={44} className="empty-alert-icon" />
          <h3>{t("No products selected for checkout", "चेकआउट के लिए कोई उत्पाद नहीं मिला")}</h3>
          <p>{t("Please add or select a product to proceed to payment.", "कृपया भुगतान के लिए उत्पाद चुनें।")}</p>
          <Link to="/products" className="btn-return-products">
            <ArrowLeft size={16} />
            <span>{t("Browse Products", "उत्पाद गैलरी देखें")}</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page-modern">
      {/* ============================================================== */}
      {/* 🧭 CHECKOUT HEADER BANNER & STEPPER                            */}
      {/* ============================================================== */}
      <section className="checkout-header-banner">
        <div className="container checkout-header-inner">
          <div className="checkout-title-box">
            <span className="checkout-sacred-pill">
              <Sparkles size={14} />
              {t("SECURE WORKSHOP PAYMENT", "सुरक्षित वर्कशॉप पेमेंट")}
            </span>
            <h1>{t("Delivery Address & Payment Details", "डिलीवरी पता व पेमेंट विवरण")}</h1>
          </div>

          <div className="checkout-stepper-track">
            <div className="stepper-item completed">
              <span className="step-num">✓</span>
              <span>{t("Cart Items", "कार्ट उत्पाद")}</span>
            </div>
            <div className="stepper-line active" />
            <div className="stepper-item active">
              <span className="step-num">2</span>
              <span>{t("Delivery Address", "डिलीवरी पता")}</span>
            </div>
            <div className="stepper-line active" />
            <div className="stepper-item active">
              <span className="step-num">3</span>
              <span>{t("Payment Details", "पेमेंट विवरण")}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container checkout-content-container">
        {message && (
          <div className="checkout-error-banner">
            <AlertCircle size={18} />
            <span>{message}</span>
          </div>
        )}

        <form onSubmit={payNow} className="checkout-two-col-layout">
          {/* ========================================================== */}
          {/* 📍 LEFT COLUMN: ITEMS REVIEW, ADDRESS & PAYMENT OPTIONS    */}
          {/* ========================================================== */}
          <div className="checkout-left-column">
            
            {/* 1. Account Status */}
            <div className="buyer-account-status-card">
              <div className="account-avatar-circle">
                <UserCheck size={20} />
              </div>
              <div className="account-text">
                <span className="account-tag">{t("Verified Buyer Account", "सत्यापित ग्राहक")}</span>
                <strong>{user?.name}</strong>
                <span className="account-sub">{user?.phone || user?.email}</span>
              </div>
            </div>

            {/* 2. Review Items Being Purchased */}
            <div className="checkout-box-card">
              <div className="checkout-box-header">
                <h3>{t("Purchasing Products", "खरीदे जा रहे उत्पाद")} ({checkoutItems.length})</h3>
                <Link to="/cart" className="edit-cart-link">
                  <span>{t("Back to Cart", "कार्ट पर वापस")}</span>
                </Link>
              </div>

              <div className="checkout-items-mini-list">
                {checkoutItems.map((item) => (
                  <div className="checkout-mini-row" key={item._id}>
                    <img src={item.image} alt={item.name} className="mini-thumb" />
                    <div className="mini-info">
                      <h4>{item.name}</h4>
                      {item.category && <span className="mini-cat">{item.category}</span>}
                      <span className="mini-qty-price">
                        {item.quantity || 1} × ₹{Number(item.price || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="mini-row-total">
                      ₹{((Number(item.price || 0)) * (Number(item.quantity || 1))).toLocaleString("en-IN")}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Delivery / Site Address Form */}
            <div className="checkout-box-card">
              <div className="checkout-box-header">
                <div className="header-icon-title">
                  <MapPin size={20} className="box-icon" />
                  <h3>{t("Site Delivery Address", "सामग्री डिलीवरी का पता")}</h3>
                </div>
              </div>

              <div className="checkout-form-fields-grid">
                <label className="field-group">
                  <span className="label-text">
                    {t("Customer Full Name", "ग्राहक का पूरा नाम")} <span className="req">*</span>
                  </span>
                  <input
                    required
                    maxLength="180"
                    placeholder="e.g. Ramesh Vishwakarma"
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    className="input-control"
                  />
                </label>

                <label className="field-group">
                  <span className="label-text">
                    {t("Mobile Number (For Delivery Driver & Tracking)", "मोबाइल नंबर (डिलीवरी ड्राइवर ट्रैकिंग हेतु)")} <span className="req">*</span>
                  </span>
                  <input
                    required
                    type="tel"
                    maxLength="30"
                    placeholder="10-digit mobile number"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="input-control"
                  />
                </label>

                <div className="two-cols-row">
                  <label className="field-group">
                    <span className="label-text">
                      {t("PIN Code", "पिन कोड")} <span className="req">*</span>
                    </span>
                    <input
                      required
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength="6"
                      placeholder="6-digit PIN"
                      value={form.pinCode}
                      onChange={(e) =>
                        setForm({ ...form, pinCode: e.target.value.replace(/\D/g, "").slice(0, 6) })
                      }
                      className="input-control"
                    />
                  </label>

                  <label className="field-group">
                    <span className="label-text">{t("Colony / Area", "कॉलोनी / मोहल्ला")}</span>
                    <input
                      maxLength="180"
                      placeholder="e.g. Industrial Area / Ram Nagar"
                      value={form.colony}
                      onChange={(e) => setForm({ ...form, colony: e.target.value })}
                      className="input-control"
                    />
                  </label>
                </div>

                <label className="field-group">
                  <span className="label-text">
                    {t("Village / Town / City", "गाँव / कस्बा / शहर")} <span className="req">*</span>
                  </span>
                  <input
                    required
                    maxLength="180"
                    placeholder="e.g. Robertsganj, Sonbhadra"
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="input-control"
                  />
                </label>

                <label className="field-group">
                  <span className="label-text">
                    {t("Full Site / Delivery Address & Landmark", "पूरा पता व लैंडमार्क")} <span className="req">*</span>
                  </span>
                  <textarea
                    required
                    rows="3"
                    placeholder="House number, plot number, road or nearby landmark"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="textarea-control"
                  />
                </label>
              </div>
            </div>

            {/* 4. Payment Method Options */}
            <div className="checkout-box-card">
              <div className="checkout-box-header">
                <div className="header-icon-title">
                  <CreditCard size={20} className="box-icon" />
                  <h3>{t("Select Payment Method", "भुगतान का प्रकार चुनें")}</h3>
                </div>
              </div>

              <div className="payment-method-options-list">
                {/* Online Razorpay */}
                <label
                  className={`payment-method-card ${
                    form.paymentMethod === "online" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="online"
                    checked={form.paymentMethod === "online"}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  />
                  <div className="method-content">
                    <div className="method-top-row">
                      <strong>{t("Online Payment (Razorpay Instant)", "ऑनलाइन पेमेंट (Razorpay Instant)")}</strong>
                      <span className="badge-instant">{t("Instant", "तुरंत")}</span>
                    </div>
                    <p className="method-desc">
                      {t(
                        "Pay securely via UPI (Google Pay, PhonePe, Paytm, BHIM), Debit/Credit Cards, or Net Banking with 256-bit SSL encryption.",
                        "UPI (Google Pay, PhonePe, Paytm), क्रेडिट/डेबिट कार्ड या नेट बैंकिंग से 256-बिट सुरक्षित भुगतान।"
                      )}
                    </p>
                  </div>
                </label>

                {/* Cash on Delivery */}
                <label
                  className={`payment-method-card ${
                    form.paymentMethod === "cash-on-delivery" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="cash-on-delivery"
                    checked={form.paymentMethod === "cash-on-delivery"}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                  />
                  <div className="method-content">
                    <div className="method-top-row">
                      <strong>{t("Cash on Delivery (COD)", "कैश ऑन डिलीवरी (COD)")}</strong>
                      <span className="badge-cod">COD</span>
                    </div>
                    <p className="method-desc">
                      {t(
                        "Pay cash directly upon arrival and physical inspection of heavy fabrication material.",
                        "सामग्री आपके साइट पर पहुंचने व निरीक्षण करने के बाद नकद भुगतान करें।"
                      )}
                    </p>
                  </div>
                </label>
              </div>
            </div>

          </div>

          {/* ========================================================== */}
          {/* 🧾 RIGHT COLUMN: PRICE BREAKDOWN & PAY ACTION BUTTON       */}
          {/* ========================================================== */}
          <div className="checkout-right-column">
            <div className="price-breakdown-sticky-card">
              
              <h3 className="breakdown-card-title">
                {t("Price Breakdown", "Price Breakdown")}
              </h3>

              <div className="breakdown-lines-box">
                <div className="breakdown-line">
                  <span>{t("Subtotal", "Subtotal")} ({checkoutItems.length} {t("items", "items")})</span>
                  <b>₹{subtotal.toLocaleString("en-IN")}</b>
                </div>

                {discount > 0 && (
                  <div className="breakdown-line discount">
                    <span>{t("Product Discount", "Product Discount")}</span>
                    <b>- ₹{discount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
                  </div>
                )}

                <div className="breakdown-line">
                  <span>{t("GST (18%)", "GST (18%)")}</span>
                  <b>₹{gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
                </div>

                <div className="breakdown-line">
                  <span>{t("Delivery & Handling (5%)", "Delivery & Handling (5%)")}</span>
                  <b>₹{delivery.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
                </div>
              </div>

              {/* Grand Total Row */}
              <div className="breakdown-grand-total-row">
                <div className="grand-label-group">
                  <strong>{t("Grand Total", "Grand Total")}</strong>
                  <small>{t("(Inclusive of all taxes)", "(Inclusive of all taxes)")}</small>
                </div>
                <span className="grand-amount-val">
                  ₹{grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                </span>
              </div>

              {/* Pay Action Button */}
              <button
                type="submit"
                className="btn-pay-now-large"
                disabled={loading}
              >
                <Lock size={19} />
                <span>
                  {loading
                    ? t("Processing Order...", "ऑर्डर प्रोसेस हो रहा है...")
                    : form.paymentMethod === "cash-on-delivery"
                    ? t("Place Cash on Delivery Order", "COD ऑर्डर कन्फर्म करें")
                    : `${t("Pay Now", "पेमेंट करें")} ₹${grandTotal.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      })}`}
                </span>
                <ArrowRight size={18} />
              </button>

              <div className="breakdown-trust-footer">
                <ShieldCheck size={16} className="trust-shield-icon" />
                <span>
                  {t(
                    "256-bit SSL encrypted · Powered by Razorpay",
                    "256-बिट सुरक्षित एन्क्रिप्टेड पेमेंट · Razorpay सुरक्षित"
                  )}
                </span>
              </div>

              <div className="workshop-assurances-mini">
                <div className="assure-item">
                  <CheckCircle2 size={14} className="assure-icon" />
                  <span>{t("Direct Workshop Truck Delivery", "सीधे वर्कशॉप साइट डिलीवरी")}</span>
                </div>
                <div className="assure-item">
                  <CheckCircle2 size={14} className="assure-icon" />
                  <span>{t("Transit Damage Free Replacement", "ट्रांजिट क्षति रिप्लेसमेंट गारंटी")}</span>
                </div>
              </div>

            </div>
          </div>

        </form>
      </div>
    </main>
  );
}
