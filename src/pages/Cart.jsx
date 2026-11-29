import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShoppingCart,
  Trash2,
  Zap,
  ArrowRight,
  ShieldCheck,
  Truck,
  Award,
  Sparkles,
  ArrowLeft,
  Package,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import "./Css/Cart.css";

export default function Cart() {
  const { items, change, remove, clear } = useCart();
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const totalQty = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0,
  );

  // When clicking Buy Now from cart
  const handleProceedToBuy = (singleItem = null) => {
    if (!items.length) return;

    if (!user) {
      navigate("/login?redirect=/checkout", {
        state: {
          notice: t(
            "Please sign in or create an account to proceed to payment and checkout.",
            "पेमेंट व चेकआउट पूरा करने के लिए कृपया लॉगिन या साइनअप करें।"
          ),
          productId: singleItem ? singleItem._id : undefined,
        },
      });
      return;
    }

    navigate("/checkout", {
      state: {
        singleItem: singleItem || null,
      },
    });
  };

  return (
    <main className="saved-cart-page-modern">
      {/* ============================================================== */}
      {/* 🧭 HEADER BANNER: SAVED CART PRODUCTS                          */}
      {/* ============================================================== */}
      <section className="saved-cart-header-banner">
        <div className="container saved-cart-header-inner">
          <div className="saved-cart-title-box">
            <span className="saved-cart-pill-badge">
              <Sparkles size={14} />
              {t("MY SAVED WORKSHOP PRODUCTS", "मेरे सेव किए गए उत्पाद")}
            </span>
            <h1>{t("Saved Products in Cart", "आपकी कार्ट में सेव किए गए उत्पाद")}</h1>
            <p className="saved-cart-subtitle">
              {t(
                "Review the products you saved. Click 'Buy Now' on any item to view complete payment and delivery details.",
                "अपने चुने हुए उत्पादों की समीक्षा करें। किसी भी उत्पाद पर 'अभी खरीदें' पर क्लिक करने पर ही उसकी पेमेंट और डिलीवरी विवरण दिखाई देंगे।"
              )}
            </p>
          </div>

          <div className="saved-cart-counter-card">
            <Package size={22} className="counter-card-icon" />
            <div>
              <span className="counter-label">{t("Total Saved Items", "कुल सेव उत्पाद")}</span>
              <strong>{totalQty} {t(totalQty === 1 ? "Product" : "Products", totalQty === 1 ? "उत्पाद" : "उत्पाद")}</strong>
            </div>
          </div>
        </div>
      </section>

      <div className="container saved-cart-body-container">
        {!items.length ? (
          <div className="empty-cart-lux-box">
            <div className="empty-cart-lux-icon">
              <ShoppingCart size={46} />
            </div>
            <h3>{t("Your shopping cart is currently empty", "आपकी कार्ट में अभी कोई उत्पाद नहीं है")}</h3>
            <p>
              {t(
                "Browse our workshop collection of heavy-duty iron gates, railings, and grills and click 'Add to Cart' to save products here.",
                "हमारे मजबूत लोहे के गेट, स्टील रेलिंग और खिड़की ग्रिल संग्रह देखें और अपनी पसंद का उत्पाद यहाँ सेव करने के लिए 'Add to Cart' करें।"
              )}
            </p>
            <Link className="btn-browse-catalog-lux" to="/products">
              <span>{t("Explore Products Gallery", "उत्पाद गैलरी देखें")}</span>
              <ArrowRight size={17} />
            </Link>
          </div>
        ) : (
          <div className="saved-cart-main-layout">
            
            {/* Top Quick Actions Bar */}
            <div className="cart-quick-top-bar">
              <div className="top-summary-text">
                <span>{t("Total Value:", "कुल सामग्री मूल्य:")}</span>
                <strong>₹{subtotal.toLocaleString("en-IN")}</strong>
                <span className="items-muted-note">({items.length} {t("types of products", "प्रकार के उत्पाद")})</span>
              </div>

              <div className="top-action-buttons">
                <Link to="/products" className="btn-continue-shopping">
                  <ArrowLeft size={16} />
                  <span>{t("Continue Shopping", "और उत्पाद देखें")}</span>
                </Link>

                <button
                  type="button"
                  className="btn-main-buy-now"
                  onClick={() => handleProceedToBuy(null)}
                >
                  <Zap size={18} />
                  <span>{t("Buy All Products Now", "सभी उत्पाद अभी खरीदें")}</span>
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>

            {/* List of Saved Product Cards */}
            <div className="saved-products-list">
              {items.map((item) => {
                const itemTotal = Number(item.price || 0) * Number(item.quantity || 1);

                return (
                  <div className="saved-product-row-card" key={item._id}>
                    {/* Left: Product Image */}
                    <Link to={`/products/${item._id}`} className="saved-product-img-box">
                      <img src={item.image} alt={item.name} />
                    </Link>

                    {/* Middle: Details & Specs */}
                    <div className="saved-product-info-box">
                      <div className="saved-product-title-row">
                        <h4>
                          <Link to={`/products/${item._id}`}>{item.name}</Link>
                        </h4>
                        <span className="item-unit-price">
                          ₹{Number(item.price || 0).toLocaleString("en-IN")} <small>/{t("unit", "पीस")}</small>
                        </span>
                      </div>

                      {item.category && (
                        <span className="saved-cat-chip">{item.category}</span>
                      )}

                      {/* Specs / Facts */}
                      {(item.heightCm || item.widthCm || item.discountPercent > 0) && (
                        <div className="saved-specs-list">
                          {(item.heightCm || item.widthCm) && (
                            <span className="saved-spec-pill">
                              {item.heightCm ? `H: ${item.heightCm} cm` : ""}
                              {item.heightCm && item.widthCm ? " × " : ""}
                              {item.widthCm ? `W: ${item.widthCm} cm` : ""}
                            </span>
                          )}
                          {item.discountPercent > 0 && (
                            <span className="saved-spec-pill discount">
                              {item.discountPercent}% OFF
                            </span>
                          )}
                        </div>
                      )}

                      {/* Quantity Stepper & Subtotal */}
                      <div className="saved-qty-and-subtotal">
                        <div className="saved-qty-controls">
                          <span className="qty-label">{t("Quantity:", "मात्रा:")}</span>
                          <div className="stepper-buttons-group">
                            <button
                              type="button"
                              onClick={() => change(item._id, item.quantity - 1)}
                              aria-label="Decrease quantity"
                            >
                              -
                            </button>
                            <span className="stepper-qty-val">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => change(item._id, item.quantity + 1)}
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className="saved-line-total">
                          <span className="label">{t("Subtotal:", "योग:")}</span>
                          <strong className="amount">₹{itemTotal.toLocaleString("en-IN")}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Right: Buy Now & Remove Actions */}
                    <div className="saved-product-side-actions">
                      <button
                        type="button"
                        className="btn-item-buy-now"
                        onClick={() => handleProceedToBuy(item)}
                        title={t("Buy this product now", "यह उत्पाद अभी खरीदें")}
                      >
                        <Zap size={16} />
                        <span>{t("Buy Now", "अभी खरीदें")}</span>
                        <ArrowRight size={15} />
                      </button>

                      <button
                        type="button"
                        className="btn-item-remove"
                        onClick={() => remove(item._id)}
                        title={t("Remove from cart", "कार्ट से हटाएं")}
                      >
                        <Trash2 size={15} />
                        <span>{t("Remove", "हटाएं")}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Footer Actions & Trust Badges */}
            <div className="cart-bottom-actions-card">
              <div className="bottom-total-summary">
                <span className="bottom-label">{t("Ready to order?", "ऑर्डर करने के लिए तैयार?")}</span>
                <p className="bottom-note">
                  {t(
                    "Clicking 'Buy Now' will open the complete payment checkout page with delivery address input, Razorpay UPI/Cards, and Cash on Delivery options.",
                    "'अभी खरीदें' पर क्लिक करने पर ही आपको डिलीवरी पता, ऑनलाइन UPI/कार्ड्स और कैश ऑन डिलीवरी के सभी पेमेंट विकल्प दिखाई देंगे।"
                  )}
                </p>
              </div>

              <div className="bottom-cta-buttons">
                <Link to="/products" className="btn-secondary-link">
                  {t("Continue Shopping", "और उत्पाद खोजें")}
                </Link>

                <button
                  type="button"
                  className="btn-main-buy-now large"
                  onClick={() => handleProceedToBuy(null)}
                >
                  <Zap size={19} />
                  <span>{t("Proceed to Buy Now", "अभी खरीदें (पेमेंट विवरण देखें)")}</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>

            {/* Workshop Assurance Cards */}
            <div className="workshop-cart-guarantees-grid">
              <div className="guarantee-box">
                <Truck size={24} className="guar-icon amber" />
                <div>
                  <h5>{t("Direct Workshop Road Freight", "सीधे वर्कशॉप साइट डिलीवरी")}</h5>
                  <p>{t("Heavy metal gates and grills safely delivered to your doorstep.", "भारी गेट, ग्रिल व रेलिंग सीधे आपके पते पर सुरक्षित वाहन द्वारा पहुंचाई जाती है।")}</p>
                </div>
              </div>

              <div className="guarantee-box">
                <ShieldCheck size={24} className="guar-icon emerald" />
                <div>
                  <h5>{t("Damage-Free Transit Guarantee", "ट्रांजिट में क्षति-रहित सुरक्षा")}</h5>
                  <p>{t("Free replacement or repair in case of any transit issue.", "रास्ते में किसी भी खराबी पर तुरंत वर्कशॉप सपोर्ट व रिप्लेसमेंट।")}</p>
                </div>
              </div>

              <div className="guarantee-box">
                <Award size={24} className="guar-icon blue" />
                <div>
                  <h5>{t("Authentic Heavy Iron & Steel", "100% असली व भारी लोहा")}</h5>
                  <p>{t("Crafted with supreme welding durability and anti-rust coats.", "मजबूत वेल्डिंग व टिकाऊ प्राइमर कोटिंग के साथ तैयार किया जाता है।")}</p>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </main>
  );
}
