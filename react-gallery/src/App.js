import './App.css';
import { useState, useEffect, useCallback } from 'react';

function App() {
  const url = 'https://wordpress-kuyu3.wasmer.app/index.php';
  const [images, setGalleryImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    fetchGalleryImages();
  }, []);

  // Auto-play slider (pauses when lightbox is open)
  useEffect(() => {
    if (images.length === 0 || lightboxOpen) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [images, lightboxOpen]);

  // Close lightbox on Escape, navigate with arrow keys
  const handleKeyDown = useCallback((e) => {
    if (!lightboxOpen) return;
    if (e.key === 'Escape')      closeLightbox();
    if (e.key === 'ArrowRight')  lightboxNext();
    if (e.key === 'ArrowLeft')   lightboxPrev();
  }, [lightboxOpen, lightboxIndex, images.length]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  function fetchGalleryImages() {
    fetch(url + `/wp-json/pups/v1/gallery`)
      .then((res) => res.json())
      .then((data) => {
        const parsed = typeof data === 'string' ? JSON.parse(data) : data;
        const images = Array.isArray(parsed) ? parsed : (parsed.images || []);
        setGalleryImages(images);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to connect to WordPress');
        setLoading(false);
      });
  }

  // ── Slider controls ──────────────────────────────────────────────────────
  function goToPrev() {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  }
  function goToNext() {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }

  // ── Lightbox controls ────────────────────────────────────────────────────
  function openLightbox(index) {
    setLightboxIndex(index);
    setLightboxOpen(true);
    document.body.style.overflow = 'hidden'; // prevent background scroll
  }
  function closeLightbox() {
    setLightboxOpen(false);
    document.body.style.overflow = '';
  }
  function lightboxNext() {
    setLightboxIndex((prev) => (prev + 1) % images.length);
  }
  function lightboxPrev() {
    setLightboxIndex((prev) => (prev - 1 + images.length) % images.length);
  }

  // ── Render states ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="centered">
        <div className="spinner" />
        <p className="loading-text">Loading gallery...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="centered">
        <p className="error-text">⚠️ {error}</p>
      </div>
    );
  }

  if (images.length === 0) {
    return (
      <div className="centered">
        <p className="error-text">No images found in gallery.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="heading">🐾 GalleryPups</h1>

      {/* ── Slider ── */}
      <div className="slider-wrapper">
        <div className="image-container">
          <img
            key={currentIndex}
            src={images[currentIndex].url}
            alt={images[currentIndex].filename}
            className="slider-image"
            onClick={() => openLightbox(currentIndex)}
            title="Click to enlarge"
          />
          <div className="caption">{images[currentIndex].filename}</div>
          <div className="zoom-hint">🔍 Click to enlarge</div>
          <button className="arrow-btn arrow-left"  onClick={goToPrev}>&#8592;</button>
          <button className="arrow-btn arrow-right" onClick={goToNext}>&#8594;</button>
        </div>

        <div className="dots-container">
          {images.map((_, index) => (
            <span
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`dot ${index === currentIndex ? 'dot-active' : ''}`}
            />
          ))}
        </div>

        <p className="counter">{currentIndex + 1} / {images.length}</p>
      </div>

      {/* ── Thumbnail strip ── */}
      <div className="thumbnail-strip">
        {images.map((img, index) => (
          <img
            key={index}
            src={img.url}
            alt={img.filename}
            onClick={() => openLightbox(index)}
            className={`thumbnail ${index === currentIndex ? 'thumbnail-active' : ''}`}
          />
        ))}
      </div>

      {/* ── Lightbox Modal ── */}
      {lightboxOpen && (
        <div className="lightbox-overlay" onClick={closeLightbox}>

          {/* Stop click bubbling on the inner content */}
          <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>

            {/* Close button */}
            <button className="lightbox-close" onClick={closeLightbox}>✕</button>

            {/* Prev button */}
            <button className="lightbox-arrow lightbox-arrow-left" onClick={lightboxPrev}>
              &#8592;
            </button>

            {/* Image */}
            <img
              src={images[lightboxIndex].url}
              alt={images[lightboxIndex].filename}
              className="lightbox-image"
            />

            {/* Next button */}
            <button className="lightbox-arrow lightbox-arrow-right" onClick={lightboxNext}>
              &#8594;
            </button>

            {/* Footer info */}
            <div className="lightbox-footer">
              <span className="lightbox-filename">{images[lightboxIndex].filename}</span>
              <span className="lightbox-counter">{lightboxIndex + 1} / {images.length}</span>
            </div>
          </div>

          {/* Thumbnail strip inside lightbox */}
          <div className="lightbox-thumbs" onClick={(e) => e.stopPropagation()}>
            {images.map((img, index) => (
              <img
                key={index}
                src={img.url}
                alt={img.filename}
                onClick={() => setLightboxIndex(index)}
                className={`lightbox-thumb ${index === lightboxIndex ? 'lightbox-thumb-active' : ''}`}
              />
            ))}
          </div>

        </div>
      )}
    </div>
  );
}

export default App;