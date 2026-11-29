import React, { useEffect, useState, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Search,
  SearchX,
  X,
  Tag,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Award,
  Layers,
  ArrowUpDown,
  PhoneCall,
  MessageCircle,
  Hammer,
  CheckCircle2,
  Wrench,
  Flame,
  SlidersHorizontal,
} from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/ProductCard";
import Loader from "../components/Loader";
import { useLanguage } from "../context/LanguageContext";
import "./Css/Products.css";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();
  const [sortBy, setSortBy] = useState("featured");
  const { t } = useLanguage();

  const urlSearch = params.get("search") || params.get("q") || "";
  const category = params.get("category") || "";

  const [search, setSearch] = useState(urlSearch);

  // Sync state when URL search param changes
  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  // Fetch products
  useEffect(() => {
    setLoading(true);
    const controller = new AbortController();

    api
      .get("/products", {
        params: {
          category: category || undefined,
          search: search.trim() || undefined,
        },
        signal: controller.signal,
      })
      .then(({ data }) => setProducts(Array.isArray(data) ? data : (data?.products || [])))
      .catch((err) => {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          setProducts([]);
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [category, search]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearch(val);
    const nextParams = new URLSearchParams(params);
    if (val.trim()) {
      nextParams.set("search", val);
    } else {
      nextParams.delete("search");
      nextParams.delete("q");
    }
    setParams(nextParams, { replace: true });
  };

  const handleClearSearch = () => {
    setSearch("");
    const nextParams = new URLSearchParams(params);
    nextParams.delete("search");
    nextParams.delete("q");
    setParams(nextParams, { replace: true });
  };

  const handleSelectCategory = (catName) => {
    const nextParams = new URLSearchParams(params);
    if (catName && catName !== "all") {
      nextParams.set("category", catName);
    } else {
      nextParams.delete("category");
    }
    setParams(nextParams, { replace: true });
  };

  const handleClearCategory = () => {
    const nextParams = new URLSearchParams(params);
    nextParams.delete("category");
    setParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setSearch("");
    setParams({});
    setSortBy("featured");
  };

  // Preset categories for quick filtering with rich colorful icons
  const categoryList = useMemo(
    () => [
      { id: "all", name: t("All Products", "सभी उत्पाद"), icon: "🌟", color: "gold" },
      { id: "Iron Gates", name: t("Iron Gates", "लोहे के गेट"), icon: "⛩️", color: "amber" },
      { id: "Railings", name: t("Railings", "रेलिंग"), icon: "🪜", color: "emerald" },
      { id: "Window Grills", name: t("Window Grills", "खिड़की ग्रिल"), icon: "🪟", color: "blue" },
      { id: "Sheds & Roofs", name: t("Sheds & Roofs", "शेड व रूफिंग"), icon: "🏭", color: "purple" },
      { id: "Shutters & Doors", name: t("Shutters & Doors", "शटर व दरवाजे"), icon: "🚪", color: "rose" },
      { id: "Custom Fabrication", name: t("Custom Work", "कस्टम कार्य"), icon: "🛠️", color: "cyan" },
    ],
    [t]
  );

  // Sorted products
  const sortedProducts = useMemo(() => {
    const list = [...products];
    if (sortBy === "price-low") {
      return list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === "price-high") {
      return list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    if (sortBy === "name-asc") {
      return list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }
    if (sortBy === "rating") {
      return list.sort((a, b) => Number(b.averageRating || 0) - Number(a.averageRating || 0));
    }
    // "featured" default
    return list.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }, [products, sortBy]);

  return (
    <main className="products-page">
      {/* ============================================================== */}
      {/* 👑 TOP SACRED & MAJESTIC HERO: LORD VISHWAKARMA SHOWCASE        */}
      {/* ============================================================== */}
      <section className="vishwakarma-hero-section">
        <div className="vishwakarma-hero-ambient-glow" />
        <div className="container vishwakarma-hero-container">
          
          {/* Left Column: Sacred Title & Workshop Craftsmanship */}
          <div className="vishwakarma-hero-content">
            <div className="vishwakarma-sacred-badge">
              <Sparkles size={16} className="sparkle-spin" />
              <span>{t("॥ ॐ श्री विश्वकर्मणे नमः ॥", "॥ ॐ श्री विश्वकर्मणे नमः ॥")}</span>
              <span className="sacred-dot">•</span>
              <span className="sacred-sub">{t("Divine Craftsmanship", "भगवान विश्वकर्मा की कृपा")}</span>
            </div>

            <h1 className="vishwakarma-hero-title">
              <span className="hero-gradient-text">
                {t("Vishwakarma Engineer Workshop", "विश्वकर्मा इंजीनियर वर्कशॉप")}
              </span>
              <br />
              <span className="hero-sub-headline">
                {t("Excellence in Metal, Iron & Steel", "मजबूती, गुणवत्ता व शिल्पकला का संगम")}
              </span>
            </h1>

            <p className="vishwakarma-hero-desc">
              {t(
                "Welcome to our premium engineering gallery. Explore masterfully welded iron gates, architectural railings, heavy-duty window grills, and custom industrial fabrications built with supreme durability.",
                "हमारे प्रीमियम इंजीनियरिंग कलेक्शन में आपका स्वागत है। कुशल कारीगरों द्वारा निर्मित मजबूत लोहे के गेट, स्टील रेलिंग, खिड़की ग्रिल और कस्टम फैब्रिकेशन उत्पाद सीधे वर्कशॉप से प्राप्त करें।"
              )}
            </p>

            {/* Quality Feature Badges */}
            <div className="vishwakarma-trust-pills">
              <div className="trust-pill gold">
                <ShieldCheck size={16} />
                <span>{t("100% Heavy Grade Steel", "100% मजबूत भारी लोहा")}</span>
              </div>
              <div className="trust-pill emerald">
                <Sparkles size={16} />
                <span>{t("Anti-Rust PU Coating", "जंग-रोधी प्रीमियम कोटिंग")}</span>
              </div>
              <div className="trust-pill cyan">
                <Wrench size={16} />
                <span>{t("Custom Precision Sizing", "सटीक कस्टमाइज्ड मापदंड")}</span>
              </div>
              <div className="trust-pill amber">
                <Award size={16} />
                <span>{t("Direct Workshop Pricing", "सुलभ वर्कशॉप फैक्टरी दरें")}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Divine Lord Vishwakarma Portrait Showcase */}
          <div className="vishwakarma-hero-visual">
            <div className="vishwakarma-portrait-card">
              <div className="portrait-halo-glow" />
              <div className="portrait-image-wrapper">
                <img
                  src="/Images/vishwakarma.png"
                  alt="भगवान विश्वकर्मा जी - Vishwakarma Workshop"
                  className="vishwakarma-main-deity-img"
                  loading="eager"
                />
              </div>
              <div className="portrait-caption-ribbon">
                <span className="shrine-mantra">
                  {t("॥ आदि वास्तुकार एवं शिल्पकार ॥", "॥ आदि वास्तुकार एवं शिल्पकार ॥")}
                </span>
                <strong>{t("Lord Vishwakarma Blessings", "शिल्प अधिपति भगवान विश्वकर्मा")}</strong>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ============================================================== */}
      {/* 🎨 COLORFUL CATEGORY FILTER PILLS BAR                           */}
      {/* ============================================================== */}
      <section className="category-navigation-section container">
        <div className="category-scroll-container">
          {categoryList.map((cat) => {
            const isActive =
              cat.id === "all" ? !category : category.toLowerCase() === cat.id.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                className={`category-pill-btn ${cat.color} ${isActive ? "active" : ""}`}
                onClick={() => handleSelectCategory(cat.id)}
              >
                <span className="cat-icon">{cat.icon}</span>
                <span className="cat-name">{cat.name}</span>
                {isActive && <span className="cat-active-dot" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* ============================================================== */}
      {/* 🔍 SEARCH, SORT & PRODUCT CATALOG TOOLBAR                       */}
      {/* ============================================================== */}
      <div className="container products-catalog-container">
        <div className="catalog-toolbar-colorful">
          {/* Left: Product Counter */}
          <div className="catalog-counter-badge">
            <Layers size={17} className="counter-icon" />
            <span>
              <strong>{sortedProducts.length}</strong>{" "}
              {t(
                sortedProducts.length === 1 ? "Product Found" : "Products Available",
                sortedProducts.length === 1 ? "उत्पाद मिला" : "उत्पाद उपलब्ध हैं"
              )}
            </span>
          </div>

          {/* Center: Search input */}
          <div className="catalog-search-wrapper-colorful">
            <Search size={18} className="catalog-search-icon-colorful" />
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder={t(
                "Search main gates, steel railings, grills...",
                "गेट, स्टील रेलिंग, खिड़की ग्रिल खोजें..."
              )}
              className="catalog-search-input-colorful"
            />
            {search && (
              <button
                type="button"
                className="catalog-search-clear-colorful"
                onClick={handleClearSearch}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Right: Sort By Dropdown */}
          <div className="catalog-sort-wrapper-colorful">
            <SlidersHorizontal size={16} className="sort-icon-colorful" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="catalog-sort-select-colorful"
              aria-label="Sort products"
            >
              <option value="featured">{t("Sort: Featured", "क्रमबद्ध: लोकप्रिय")}</option>
              <option value="price-low">{t("Price: Low to High", "मूल्य: कम से अधिक")}</option>
              <option value="price-high">{t("Price: High to Low", "मूल्य: अधिक से कम")}</option>
              <option value="name-asc">{t("Name: A to Z", "नाम: A से Z")}</option>
              <option value="rating">{t("Highest Rated", "सर्वोत्तम रेटिंग")}</option>
            </select>
          </div>
        </div>

        {/* Active Filter Tags */}
        {(search.trim() || category) && (
          <div className="active-filters-bar-colorful">
            <span className="active-filters-label">
              <SlidersHorizontal size={14} />
              {t("Active Filters:", "सक्रिय फिल्टर:")}
            </span>
            {category && (
              <span className="active-filter-chip-colorful category">
                <Tag size={13} />
                <span>{category}</span>
                <button
                  type="button"
                  onClick={handleClearCategory}
                  aria-label="Remove category filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}
            {search.trim() && (
              <span className="active-filter-chip-colorful search">
                <Search size={13} />
                <span>"{search.trim()}"</span>
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Remove search filter"
                >
                  <X size={13} />
                </button>
              </span>
            )}
            <button
              type="button"
              className="clear-all-filters-btn-colorful"
              onClick={handleResetFilters}
            >
              <RefreshCw size={12} />
              <span>{t("Reset All", "सभी फिल्टर हटाएं")}</span>
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* 📦 PRODUCT GRID OR EMPTY STATE                                  */}
        {/* ============================================================== */}
        {loading ? (
          <div className="products-loading-wrapper">
            <Loader label={t("Loading craftsmanship gallery...", "उत्पाद गैलरी लोड हो रही है...")} />
          </div>
        ) : sortedProducts.length > 0 ? (
          <div className="product-grid-colorful">
            {sortedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        ) : (
          <div className="product-not-found-state-colorful">
            <div className="product-not-found-icon-colorful">
              <SearchX size={54} />
            </div>
            <h3>{t("No Matching Products Found", "कोई उत्पाद नहीं मिला")}</h3>
            <p>
              {search.trim()
                ? t(
                    `We couldn't find any workshop product matching "${search.trim()}". Try searching for gates, railings, grills, or reset your filters.`,
                    `"${search.trim()}" से संबंधित कोई उत्पाद नहीं मिला। कृपया वर्तनी जांचें या अन्य उत्पाद खोजें।`
                  )
                : category
                ? t(
                    `Currently no items listed under category "${category}". Please check another category.`,
                    `"${category}" श्रेणी में अभी कोई उत्पाद उपलब्ध नहीं है। कृपया दूसरी श्रेणी चुनें।`
                  )
                : t(
                    "No products available right now. Please check back later or contact workshop.",
                    "वर्तमान में उत्पाद सूची उपलब्ध नहीं है। कृपया बाद में देखें।"
                  )}
            </p>

            <div className="not-found-buttons-colorful">
              {(search || category) && (
                <button
                  type="button"
                  className="btn btn-reset-catalog"
                  onClick={handleResetFilters}
                >
                  <RefreshCw size={16} />
                  <span>{t("View All Products", "सभी उत्पाद देखें")}</span>
                </button>
              )}
              <Link to="/contact" className="btn btn-contact-custom">
                <MessageCircle size={16} />
                <span>{t("Ask for Custom Quote", "कस्टम कोटेशन मांगें")}</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 🛡️ WORKSHOP ASSURANCE BANNER (COLORED TRUST SECTION)           */}
      {/* ============================================================== */}
      <section className="workshop-assurance-section container">
        <div className="assurance-grid">
          <div className="assurance-card amber">
            <div className="assurance-icon-box">
              <Hammer size={26} />
            </div>
            <div className="assurance-text">
              <h4>{t("Heavy-Duty Metal", "मजबूत व ठोस लोहा")}</h4>
              <p>{t("Built with high gauge iron, tested for extreme strength & weather.", "उच्च गुणवत्ता के भारी लोहे व स्टील से निर्मित।")}</p>
            </div>
          </div>

          <div className="assurance-card blue">
            <div className="assurance-icon-box">
              <Wrench size={26} />
            </div>
            <div className="assurance-text">
              <h4>{t("Precision Fabrication", "सटीक इंजीनियरिंग")}</h4>
              <p>{t("Custom size manufacturing tailored to your exact house dimensions.", "आपके मकान व परिसर के सटीक साइज के अनुसार निर्माण।")}</p>
            </div>
          </div>

          <div className="assurance-card emerald">
            <div className="assurance-icon-box">
              <Sparkles size={26} />
            </div>
            <div className="assurance-text">
              <h4>{t("Anti-Rust Durability", "जंग-रोधी टिकाऊपन")}</h4>
              <p>{t("Dual epoxy & PU coat for long-lasting glossy finish and rust protection.", "डबल एपॉक्सी व पीयू कोटिंग से जंग से पूरी सुरक्षा।")}</p>
            </div>
          </div>

          <div className="assurance-card purple">
            <div className="assurance-icon-box">
              <Award size={26} />
            </div>
            <div className="assurance-text">
              <h4>{t("Workshop Trust", "विश्वसनीय शिल्प परंपरा")}</h4>
              <p>{t("Decades of metal engineering trusted by thousands of happy customers.", "हजारों संतुष्ट ग्राहकों का भरोसा व वर्कशॉप सपोर्ट।")}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 💬 CUSTOM ORDER CTA BANNER                                     */}
      {/* ============================================================== */}
      <section className="custom-order-cta-banner container">
        <div className="cta-banner-card">
          <div className="cta-banner-content">
            <div className="cta-badge">
              <Flame size={16} />
              <span>{t("Need a Custom Gate or Design?", "अपनी पसंद का डिजाइन बनवाना है?")}</span>
            </div>
            <h2>
              {t(
                "Got your own design in mind? We fabricate exact replicas!",
                "कोई विशेष गेट, रेलिंग या ग्रिल डिजाइन बनवाना चाहते हैं?"
              )}
            </h2>
            <p>
              {t(
                "Send us any photo or blueprint from Pinterest, Google or architect drawings. Get an instant quote with complete material specifications.",
                "हमें कोई भी फोटो या नक्शा भेजें — हम सीधे वर्कशॉप में हूबहू वैसा ही मजबूत उत्पाद उचित मूल्य में तैयार करके देंगे!"
              )}
            </p>
          </div>

          <div className="cta-banner-actions">
            <a
              href="https://wa.me/919569000000?text=Hello%20Vishwakarma%20Workshop,%20I%20want%20to%20inquire%20about%20a%20custom%20product%20design"
              target="_blank"
              rel="noopener noreferrer"
              className="cta-btn-whatsapp"
            >
              <MessageCircle size={18} />
              <span>{t("WhatsApp Your Design", "व्हाट्सएप पर फोटो भेजें")}</span>
            </a>
            <Link to="/contact" className="cta-btn-quote">
              <PhoneCall size={18} />
              <span>{t("Contact Workshop", "वर्कशॉप संपर्क करें")}</span>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
