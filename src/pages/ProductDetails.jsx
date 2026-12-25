import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Play,
  ShoppingCart,
  Zap,
  Check,
  Lock,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import Loader from '../components/Loader';
import './Css/ProductDetaile.css';

export default function ProductDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { add } = useCart();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [p, setP] = useState(null);
  const [error, setError] = useState('');
  const [selectedMedia, setSelectedMedia] = useState(0);
  const [selectedQty, setSelectedQty] = useState(1);
  const [addedToast, setAddedToast] = useState(false);

  const handleAddToCart = () => {
    if (!p) return;
    add(p, selectedQty);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 4000);
  };

  const handleBuyNow = () => {
    if (!p) return;
    add(p, selectedQty);
    if (!user) {
      navigate('/login?redirect=/checkout', {
        state: {
          fromBuyNow: true,
          productName: p.name,
          notice: t(
            `Please log in or sign up to complete your purchase of "${p.name}".`,
            `"${p.name}" की खरीद और पेमेंट करने के लिए कृपया लॉगिन या साइनअप करें।`
          ),
        },
      });
      return;
    }
    navigate('/checkout', {
      state: {
        singleItem: {
          ...p,
          quantity: selectedQty,
        },
      },
    });
  };

  // Load product
  useEffect(() => {
    setP(null);
    setError('');
    setSelectedMedia(0);
    api
      .get(`/products/${id}`)
      .then(({ data }) => setP(data))
      .catch(() => setError('Product not found.'));
  }, [id]);

  if (error)
    return (
      <main className="product-details-page container section">
        <p className="error-message">{error}</p>
        <Link to="/products" className="btn btn-outline">
          &larr; Back to products
        </Link>
      </main>
    );

  if (!p)
    return (
      <main className="product-details-page container section">
        <Loader label="Loading product..." />
      </main>
    );

  const galleryImages = p.images?.length ? p.images.map((image) => image.url) : [p.image];
  const hasVideo = Boolean(p.videoUrl);
  const mediaCount = galleryImages.length + (hasVideo ? 1 : 0);
  const showNextMedia = () => setSelectedMedia((index) => (index + 1) % mediaCount);

  return (
    <main className="product-details-page container section">
      <div className="detail-grid">
        <section className="product-gallery" aria-label="Product photos and video">
          <div className="detail-media">
            {hasVideo && selectedMedia === galleryImages.length ? (
              <video className="detail-image" src={p.videoUrl} controls playsInline />
            ) : (
              <button
                className="detail-image-button"
                type="button"
                onClick={showNextMedia}
                aria-label="Show next product photo"
              >
                <img
                  className="detail-image"
                  src={galleryImages[selectedMedia]}
                  alt={`${p.name} photo ${selectedMedia + 1}`}
                />
              </button>
            )}
          </div>
          {mediaCount > 1 && (
            <div className="gallery-thumbnails" aria-label="Select product media">
              {galleryImages.map((image, index) => (
                <button
                  className={`gallery-thumbnail${selectedMedia === index ? ' active' : ''}`}
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setSelectedMedia(index)}
                  aria-label={`Show product photo ${index + 1}`}
                  aria-pressed={selectedMedia === index}
                >
                  <img src={image} alt="" />
                </button>
              ))}
              {hasVideo && (
                <button
                  className={`gallery-thumbnail video-thumbnail${
                    selectedMedia === galleryImages.length ? ' active' : ''
                  }`}
                  type="button"
                  onClick={() => setSelectedMedia(galleryImages.length)}
                  aria-label="Play product video"
                  aria-pressed={selectedMedia === galleryImages.length}
                >
                  <video src={p.videoUrl} muted preload="metadata" />
                  <span>
                    <Play size={16} fill="currentColor" />
                  </span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Product Information */}
        <div className="detail-info-block">
          <span className="eyebrow">{p.category}</span>
          <h1>{p.name}</h1>

          <p className="product-desc-text">{p.description}</p>

          {(p.heightCm || p.widthCm) && (
            <p className="product-spec">
              <b>Dimensions:</b>{' '}
              {p.heightCm ? `${p.heightCm} cm height` : ''}
              {p.heightCm && p.widthCm ? ' × ' : ''}
              {p.widthCm ? `${p.widthCm} cm width` : ''}
            </p>
          )}

          {p.usedMaterials?.length > 0 && (
            <p className="product-spec">
              <b>Materials used:</b> {p.usedMaterials.join(', ')}
            </p>
          )}

          {p.discountPercent > 0 && (
            <p className="product-spec discount-tag">
              <b>Special Offer:</b> {p.discountPercent}% Discount
            </p>
          )}

          <div className="product-price-and-share-row">
            <h2>
              {p.price > 0 ? `₹${Number(p.price).toLocaleString('en-IN')}` : 'Request a quote'}
            </h2>
          </div>

          <p className="muted availability-info">
            Availability: {p.stock > 0 ? `${p.stock} units ready in workshop` : 'Custom Made to Order / confirm availability'}
          </p>

          <div className="detail-actions-row">
            <div className="qty-selector-wrap" title="Select quantity">
              <button
                type="button"
                className="qty-btn"
                onClick={() => setSelectedQty((prev) => Math.max(1, prev - 1))}
                aria-label="Decrease quantity"
              >
                -
              </button>
              <span className="qty-value">{selectedQty}</span>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setSelectedQty((prev) => prev + 1)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <button
              type="button"
              className={`btn btn-add-to-cart ${addedToast ? 'added' : ''}`}
              onClick={handleAddToCart}
            >
              {addedToast ? <Check size={19} /> : <ShoppingCart size={19} />}
              <span>{addedToast ? 'ADDED TO CART ✓' : 'ADD TO CART'}</span>
            </button>

            <button
              type="button"
              className="btn btn-buy-now"
              onClick={handleBuyNow}
            >
              <Zap size={19} />
              <span>BUY NOW</span>
            </button>
          </div>

          {!user && (
            <p className="buy-now-auth-prompt" style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", color: "#64748b", margin: "-6px 0 16px" }}>
              <Lock size={13} style={{ color: "#d97706" }} />
              <span>{t("Login or sign up required before payment checkout", "पेमेंट व चेकआउट के लिए लॉगिन/साइनअप आवश्यक है")}</span>
            </p>
          )}

          {addedToast && (
            <div className="cart-feedback-toast" role="status">
              <span>✓ {p.name} ({selectedQty} {selectedQty > 1 ? 'units' : 'unit'}) added to cart!</span>
              <Link to="/cart">View Cart & Checkout &rarr;</Link>
            </div>
          )}

          <p className="muted enquiry-prompt">
            Need custom fabrication, specific steel gauge, or special paint finish?{' '}
            <Link to="/contact">Send an enquiry &rarr;</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
