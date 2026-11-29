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
  CreditCard,
  Banknote,
  MapPin,
  ChevronRight,
  AlertCircle,
  Clock,
  Award,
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
    <main className="cart-checkout-page-modern">
      {/* ============================================================== */}
      {/* 🧭 CHECKOUT HEADER & STEP INDICATOR PROGRESS                   */}
      {/* ============================================================== */}
      <section className="cart-page-header-banner">
        <div className="container header-banner-content">
          <div className="cart-page-title-box">
            <span className="cart-eyebrow-badge">
              <Sparkles size={14} />
              {t("AUTHENTIC WORKSHOP PURCHASES", "विश्वसनीय वर्कशॉप खरीद")}
            </span>
            <h1>{t("Shopping Cart & Payment Checkout", "शॉपिंग कार्ट व पेमेंट चेकआउट")}</h1>
          </div>

          {/* Stepper Progress */}
          <div className="checkout-stepper-progress">
            <div className={`stepper-step completed`}>
              <span className="step-circle">1</span>
              <span className="step-text">{t("Cart Items", "कार्ट उत्पाद")}</span>
            </div>
            <div className="stepper-connector" />
            <div className={`stepper-step ${user ? "active" : "locked"}`}>
              <span className="step-circle">
                {user ? "2" : <Lock size={12} />}
              </span>
              <span className="step-text">{t("Delivery Details", "डिलीवरी पता")}</span>
            </div>
            <div className="stepper-connector" />
            <div className={`stepper-step ${user ? "active" : "locked"}`}>
              <span className="step-circle">
                {user ? "3" : <Lock size={12} />}
              </span>
              <span className="step-text">{t("Payment", "सुरक्षित पेमेंट")}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="container cart-body-container">
        {message && (
          <div className="checkout-alert-banner">
            <AlertCircle size={18} />
            <span>{message}</span>
          </div>
        )}

        {!items.length ? (
          <div className="cart-empty-lux-box">
            <div className="empty-cart-lux-icon">
              <ShoppingCart size={46} />
            </div>
            <h3>{t("Your shopping cart is currently empty", "आपकी कार्ट में अभी कोई उत्पाद नहीं है")}</h3>
            <p>
              {t(
                "Explore our expertly fabricated main gates, modern steel railings, window grills, and custom industrial metalwork.",
                "हमारे मजबूत लोहे के गेट, स्टील रेलिंग और खिड़की ग्रिल संग्रह देखें और सीधे वर्कशॉप से ऑर्डर बुक करें।"
              )}
            </p>
            <Link className="btn-explore-catalog-lux" to="/products">
              <span>{t("Browse Products Catalog", "उत्पाद सूची देखें")}</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="cart-checkout-grid">
            {/* ========================================================== */}
            {/* 📦 LEFT COLUMN: CART ITEMS LIST & TRUST HIGHLIGHTS        */}
            {/* ========================================================== */}
            <div className="cart-items-column">
              <div className="cart-items-card">
                <div className="cart-card-header">
                  <h3>
                    <ShoppingCart size={19} className="cart-header-icon" />
                    <span>{t("Review Your Products", "चुने गए उत्पाद")}</span>
                  </h3>
                  <span className="items-count-badge">
                    {items.length} {t(items.length === 1 ? "Item" : "Items", items.length === 1 ? "उत्पाद" : "उत्पाद")}
                  </span>
                </div>

                <div className="cart-items-list-flow">
                  {items.map((item) => (
                    <div className="lux-cart-row" key={item._id}>
                      <div className="lux-cart-img-frame">
                        <img src={item.image} alt={item.name} />
                      </div>

                      <div className="lux-cart-details">
                        <div className="lux-title-row">
                          <h4 className="lux-item-name">{item.name}</h4>
                          <span className="lux-item-price">
                            ₹{Number(item.price || 0).toLocaleString("en-IN")}
                          </span>
                        </div>

                        {item.category && (
                          <span className="lux-category-tag">{item.category}</span>
                        )}

                        {(item.heightCm || item.widthCm || item.discountPercent > 0) && (
                          <div className="lux-item-specs">
                            {(item.heightCm || item.widthCm) && (
                              <span className="spec-chip">
                                {item.heightCm ? `H: ${item.heightCm} cm` : ""}
                                {item.heightCm && item.widthCm ? " × " : ""}
                                {item.widthCm ? `W: ${item.widthCm} cm` : ""}
                              </span>
                            )}
                            {item.discountPercent > 0 && (
                              <span className="spec-chip discount">
                                {item.discountPercent}% OFF
                              </span>
                            )}
                          </div>
                        )}

                        <div className="lux-actions-row">
                          <div className="lux-qty-stepper">
                            <button
                              type="button"
                              onClick={() => change(item._id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                            >
                              -
                            </button>
                            <span className="qty-val">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => change(item._id, item.quantity + 1)}
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <div className="lux-row-subtotal">
                            <span className="subtotal-label">{t("Total:", "योग:")}</span>
                            <strong>
                              ₹{(Number(item.price || 0) * Number(item.quantity || 1)).toLocaleString("en-IN")}
                            </strong>
                          </div>

                          <button
                            type="button"
                            className="lux-remove-btn"
                            onClick={() => remove(item._id)}
                            title={t("Remove item", "हटाएं")}
                          >
                            <Trash2 size={15} />
                            <span>{t("Remove", "हटाएं")}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Workshop Trust Badges */}
              <div className="workshop-trust-features-grid">
                <div className="trust-feature-item">
                  <div className="trust-icon-pill amber">
                    <Truck size={20} />
                  </div>
                  <div>
                    <h5>{t("Direct Workshop Road Freight", "वर्कशॉप सीधे साइट डिलीवरी")}</h5>
                    <p>{t("Safe heavy transit directly to your door or project site.", "सीधे वर्कशॉप से आपके परिसर तक सुरक्षित भारी वाहन डिलीवरी।")}</p>
                  </div>
                </div>

                <div className="trust-feature-item">
                  <div className="trust-icon-pill emerald">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h5>{t("Damage-Free Guarantee", "पूर्ण सुरक्षित मेटल गारंटी")}</h5>
                    <p>{t("100% replacement in case of any transit defect.", "रास्ते में किसी भी क्षति पर तुरंत वर्कशॉप सपोर्ट।")}</p>
                  </div>
                </div>

                <div className="trust-feature-item">
                  <div className="trust-icon-pill blue">
                    <Award size={20} />
                  </div>
                  <div>
                    <h5>{t("Precision Welding & Heavy Iron", "प्रीमियम वेल्डिंग व भारी लोहा")}</h5>
                    <p>{t("Fabricated by veteran artisans with highest durability.", "अनुभवी कारीगरों द्वारा निर्मित टिकाऊ व जंग-रोधी लोहा।")}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================== */}
            {/* 💳 RIGHT COLUMN: PAYMENT DETAILS & ORDER SUMMARY           */}
            {/* ========================================================== */}
            <div className="cart-checkout-column">
              <div className="payment-checkout-card">
                
                {/* Order Cost Breakdown */}
                <div className="order-summary-block">
                  <h3 className="summary-block-title">
                    {t("Price Breakdown", "मूल्य विवरण")}
                  </h3>

                  <div className="summary-cost-line">
                    <span>{t("Subtotal", "सामग्री मूल्य")} ({items.length} {t("items", "उत्पाद")})</span>
                    <b>₹{subtotal.toLocaleString("en-IN")}</b>
                  </div>

                  {discount > 0 && (
                    <div className="summary-cost-line discount-line">
                      <span>{t("Product Discount", "छूट छूट")}</span>
                      <b>- ₹{discount.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
                    </div>
                  )}

                  <div className="summary-cost-line">
                    <span>{t("GST (18%)", "जीएसटी (18%)")}</span>
                    <b>₹{gst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
                  </div>

                  <div className="summary-cost-line">
                    <span>{t("Delivery & Handling (5%)", "डिलीवरी व वाहन हैंडलिंग (5%)")}</span>
                    <b>₹{delivery.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</b>
                  </div>

                  <div className="summary-grand-total-row">
                    <div className="total-label-wrap">
                      <span>{t("Grand Total", "कुल देय राशि")}</span>
                      <small>{t("(Inclusive of all taxes)", "(सभी कर व जीएसटी सहित)")}</small>
                    </div>
                    <span className="total-numeric-val">
                      ₹{grandTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* ======================================================== */}
                {/* 🔒 IF USER IS NOT LOGGED IN: SHOW GUEST AUTH GATE        */}
                {/* (Payment page & address form are NOT shown to guests)    */}
                {/* ======================================================== */}
                {!user ? (
                  <div className="guest-payment-auth-gate">
                    <div className="gate-lock-circle">
                      <Lock size={26} />
                    </div>

                    <h4 className="gate-title">
                      {t("Sign in to Unlock Payment & Delivery", "पेमेंट व डिलीवरी विकल्प के लिए लॉगिन करें")}
                    </h4>

                    <p className="gate-subtitle">
                      {t(
                        "Payment options (Razorpay UPI, Debit/Credit Cards, Net Banking, and Cash on Delivery) are protected. Sign in or register in 30 seconds to proceed. Your cart is safely saved!",
                        "सुरक्षित पेमेंट (UPI, कार्ड, नेट बैंकिंग, COD) और डिलीवरी पता दर्ज करने के लिए लॉगिन करें। आपके चुने हुए उत्पाद कार्ट में सुरक्षित रहेंगे!"
                      )}
                    </p>

                    <div className="gate-buttons-stack">
                      <Link
                        to="/login?redirect=/cart"
                        state={{
                          notice: t(
                            "Please sign in to proceed with your payment checkout.",
                            "पेमेंट चेकआउट पूरा करने के लिए कृपया लॉगिन करें।"
                          ),
                        }}
                        className="btn-gate-primary"
                      >
                        <LogIn size={18} />
                        <span>{t("Login to Proceed to Payment", "लॉगिन करके पेमेंट करें")}</span>
                        <ChevronRight size={18} />
                      </Link>

                      <Link
                        to="/register?redirect=/cart"
                        state={{
                          notice: t(
                            "Create an account to complete your payment checkout.",
                            "पेमेंट चेकआउट पूरा करने के लिए कृपया नया खाता बनाएं।"
                          ),
                        }}
                        className="btn-gate-secondary"
                      >
                        <UserPlus size={17} />
                        <span>{t("New Customer? Create Account", "नया ग्राहक? खाता बनाएं")}</span>
                      </Link>
                    </div>

                    <div className="gate-security-badges">
                      <div className="sec-item">
                        <CheckCircle2 size={14} className="sec-icon" />
                        <span>{t("Cart Items Preserved", "कार्ट सुरक्षित")}</span>
                      </div>
                      <div className="sec-item">
                        <ShieldCheck size={14} className="sec-icon" />
                        <span>{t("256-Bit SSL Encrypted", "256-बिट सुरक्षित")}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ======================================================== */
                  /* 💳 IF USER IS LOGGED IN: SHOW FULL PAYMENT & CHECKOUT   */
                  /* ======================================================== */
                  <form onSubmit={payNow} className="authenticated-payment-form">
                    
                    {/* Logged in User Identity Card */}
                    <div className="auth-account-badge">
                      <div className="user-icon-circle">
                        <UserCheck size={18} />
                      </div>
                      <div className="user-meta-text">
                        <span className="user-status-label">{t("Verified Buyer Account", "सत्यापित ग्राहक खाता")}</span>
                        <strong>{user.name}</strong>
                        <span className="user-contact-sub">{user.phone || user.email}</span>
                      </div>
                    </div>

                    {/* Step 2: Delivery Address Form */}
                    <div className="checkout-subform-section">
                      <div className="subform-header">
                        <MapPin size={18} className="subform-icon" />
                        <h4>{t("Delivery / Site Address", "डिलीवरी व साइट का पता")}</h4>
                      </div>

                      <div className="subform-fields">
                        <label className="form-field-item">
                          <span className="field-label">{t("Full Name", "ग्राहक का पूरा नाम")} <span className="req">*</span></span>
                          <input
                            required
                            maxLength="180"
                            placeholder="e.g. Ramesh Vishwakarma"
                            value={form.customerName}
                            onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                            className="checkout-text-input"
                          />
                        </label>

                        <label className="form-field-item">
                          <span className="field-label">{t("Phone Number (For Delivery Tracking)", "मोबाइल नंबर (डिलीवरी ट्रैकिंग हेतु)")} <span className="req">*</span></span>
                          <input
                            required
                            type="tel"
                            maxLength="30"
                            placeholder="10-digit mobile number"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="checkout-text-input"
                          />
                        </label>

                        <div className="two-column-inputs">
                          <label className="form-field-item">
                            <span className="field-label">{t("PIN Code", "पिन कोड")} <span className="req">*</span></span>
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
                              className="checkout-text-input"
                            />
                          </label>

                          <label className="form-field-item">
                            <span className="field-label">{t("Colony / Area", "कॉलोनी / मोहल्ला")}</span>
                            <input
                              maxLength="180"
                              placeholder="e.g. Shivaji Nagar"
                              value={form.colony}
                              onChange={(e) => setForm({ ...form, colony: e.target.value })}
                              className="checkout-text-input"
                            />
                          </label>
                        </div>

                        <label className="form-field-item">
                          <span className="field-label">{t("Village / City / Town", "गाँव / कस्बा / शहर")} <span className="req">*</span></span>
                          <input
                            required
                            maxLength="180"
                            placeholder="e.g. Robertsganj, Sonbhadra"
                            value={form.village}
                            onChange={(e) => setForm({ ...form, village: e.target.value })}
                            className="checkout-text-input"
                          />
                        </label>

                        <label className="form-field-item">
                          <span className="field-label">{t("Complete Delivery Address / Landmark", "पूरा पता व लैंडमार्क")} <span className="req">*</span></span>
                          <textarea
                            required
                            rows="2"
                            placeholder="House / Plot / Site location and nearest landmark"
                            value={form.address}
                            onChange={(e) => setForm({ ...form, address: e.target.value })}
                            className="checkout-textarea-input"
                          />
                        </label>
                      </div>
                    </div>

                    {/* Step 3: Payment Method Selection */}
                    <div className="checkout-subform-section">
                      <div className="subform-header">
                        <CreditCard size={18} className="subform-icon" />
                        <h4>{t("Select Payment Method", "भुगतान का प्रकार चुनें")}</h4>
                      </div>

                      <div className="payment-options-selector">
                        {/* Option 1: Online Payment */}
                        <label
                          className={`payment-option-card ${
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
                          <div className="payment-card-content">
                            <div className="payment-title-row">
                              <strong>{t("Online Payment (Instant & Secure)", "ऑनलाइन पेमेंट (सुरक्षित Razorpay)")}</strong>
                              <span className="recommended-badge">{t("Instant", "तुरंत")}</span>
                            </div>
                            <p className="payment-sub-info">
                              {t(
                                "Pay via UPI (GPay, PhonePe, Paytm), Debit/Credit Cards, or Net Banking via Razorpay.",
                                "UPI (Google Pay, PhonePe, Paytm), क्रेडिट/डेबिट कार्ड या नेट बैंकिंग।"
                              )}
                            </p>
                          </div>
                        </label>

                        {/* Option 2: Cash on Delivery */}
                        <label
                          className={`payment-option-card ${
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
                          <div className="payment-card-content">
                            <div className="payment-title-row">
                              <strong>{t("Cash on Delivery (COD)", "कैश ऑन डिलीवरी (COD)")}</strong>
                              <span className="cod-badge">COD</span>
                            </div>
                            <p className="payment-sub-info">
                              {t(
                                "Pay cash directly upon arrival and physical inspection of fabrication material.",
                                "सामग्री आपके साइट पर पहुंचने पर नकद भुगतान करें।"
                              )}
                            </p>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Final Pay Action Button */}
                    <button
                      type="submit"
                      className="btn-pay-now-action"
                      disabled={loading}
                    >
                      <Lock size={18} />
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

                    <div className="payment-trust-footer-note">
                      <ShieldCheck size={16} className="trust-secure-icon" />
                      <span>
                        {t(
                          "256-bit encrypted SSL checkout · Powered by Razorpay",
                          "256-बिट सुरक्षित एन्क्रिप्टेड पेमेंट · Razorpay सुरक्षित"
                        )}
                      </span>
                    </div>

                  </form>
                )}

              </div>
            </div>

          </div>
        )}
      </div>
    </main>
  );
}
