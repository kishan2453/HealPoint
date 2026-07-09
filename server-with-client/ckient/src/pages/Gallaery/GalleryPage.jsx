import React, { useEffect, useMemo, useState } from "react";
import { RowsPhotoAlbum } from "react-photo-album";
import "react-photo-album/rows.css";
import { Lightbox } from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { motion, AnimatePresence } from "framer-motion";
import { photos } from "./GalleryData";
import { FaCameraRetro } from "react-icons/fa";
import API from "../../Api/API";

const categories = ["All", "Hospital Photos", "Reception Area", "Consultation Rooms", "Facilities", "Doctor Team"];

const GalleryPage = () => {
  const [index, setIndex] = useState(-1);
  const [activeCategory, setActiveCategory] = useState("All");
  const [galleryPhotos, setGalleryPhotos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const fetchGalleryImages = async () => {
      try {
        const { data } = await API.get("/gallery");
        const livePhotos = (data.images || []).map((image) => ({
          src: image.src,
          width: image.width || 1600,
          height: image.height || 1067,
          category: image.category || "Hospital Photos",
          title: image.name,
        }));
        if (mounted) {
          setGalleryPhotos(livePhotos);
        }
      } catch (error) {
        console.log(error);
        if (mounted) setGalleryPhotos(photos);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchGalleryImages();
    return () => {
      mounted = false;
    };
  }, []);

  const filteredPhotos = useMemo(
    () =>
      activeCategory === "All"
        ? galleryPhotos
        : galleryPhotos.filter((photo) => photo.category === activeCategory),
    [activeCategory, galleryPhotos]
  );

  return (
    <div className="gallery-page-container pb-5" style={{ background: "var(--color-surface)", minHeight: "100vh" }}>
      {/* Hero Section */}
      <section 
        className="gallery-hero py-5 mb-5 text-center position-relative overflow-hidden" 
        style={{ 
          background: "linear-gradient(135deg, rgba(15, 118, 110, 0.08) 0%, rgba(20, 184, 166, 0.02) 100%)",
          borderBottom: "1px solid rgba(15, 118, 110, 0.1)",
          paddingTop: "5rem",
          paddingBottom: "4rem"
        }}
      >
        <motion.div 
          className="container position-relative z-1"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <span 
            className="d-inline-flex align-items-center gap-2 mb-3 px-3 py-1 rounded-pill fw-bold" 
            style={{ 
              color: "#0f766e", 
              backgroundColor: "rgba(15, 118, 110, 0.1)",
              letterSpacing: "0.1em", 
              fontSize: "0.85rem",
              textTransform: "uppercase"
            }}
          >
            <FaCameraRetro /> Our Facilities
          </span>
          <h1 className="display-4 fw-bolder mt-2 mb-3 text-dark" style={{ letterSpacing: "-0.02em" }}>
            Hospital Gallery
          </h1>
          <p className="lead text-muted mx-auto" style={{ maxWidth: "700px", fontSize: "1.15rem", lineHeight: "1.6" }}>
            Take a virtual tour of our state-of-the-art facilities, consultation rooms, and meet our dedicated team of medical professionals.
          </p>
        </motion.div>
        
        {/* Decorative background elements */}
        <div className="position-absolute rounded-circle" style={{ width: "300px", height: "300px", background: "rgba(20, 184, 166, 0.05)", top: "-100px", left: "-100px", filter: "blur(40px)", zIndex: 0 }}></div>
        <div className="position-absolute rounded-circle" style={{ width: "400px", height: "400px", background: "rgba(15, 118, 110, 0.05)", bottom: "-150px", right: "-100px", filter: "blur(60px)", zIndex: 0 }}></div>
      </section>

      <div className="container px-4">
        {/* Filter Buttons */}
        <motion.div 
          className="d-flex flex-wrap justify-content-center gap-3 mb-5"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {categories.map((cat, idx) => (
            <motion.button
              key={cat}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`btn ${activeCategory === cat ? "btn-primary shadow" : "btn-light text-muted border"}`}
              style={{ 
                borderRadius: "30px", 
                padding: "10px 24px", 
                fontWeight: "600",
                transition: "all 0.2s ease-in-out",
                backgroundColor: activeCategory === cat ? "#0f766e" : "#ffffff",
                borderColor: activeCategory === cat ? "#0f766e" : "#e2e8f0"
              }}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </motion.button>
          ))}
        </motion.div>

        {/* Gallery Grid */}
        <motion.div 
          className="gallery-wrapper p-4 rounded-4 shadow-sm" 
          style={{ minHeight: "400px", background: "#ffffff", border: "1px solid rgba(15, 118, 110, 0.08)" }}
          layout
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.4 }}
            >
              {filteredPhotos.length > 0 ? (
                <RowsPhotoAlbum
                  photos={filteredPhotos}
                  targetRowHeight={280}
                  spacing={16}
                  padding={0}
                  renderPhoto={({ photo, wrapperStyle, renderDefaultPhoto }) => (
                    <motion.div
                      style={{ ...wrapperStyle, perspective: 1000 }}
                      initial={{ opacity: 0, y: 60, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ 
                        duration: 0.8,
                        ease: [0.2, 0.8, 0.2, 1],
                        delay: Math.random() * 0.3 
                      }}
                    >
                      <motion.div
                        style={{ 
                          width: '100%', 
                          height: '100%', 
                          borderRadius: "16px", 
                          overflow: "hidden", 
                          boxShadow: "0 15px 35px rgba(0,0,0,0.1)", 
                          cursor: "pointer",
                          transformStyle: "preserve-3d"
                        }}
                        animate={{ 
                          y: [0, -10, 0] 
                        }}
                        transition={{ 
                          y: {
                            duration: 4 + Math.random() * 2,
                            repeat: Infinity,
                            ease: "easeInOut",
                            delay: Math.random() * 2
                          }
                        }}
                        whileHover={{ 
                          y: -20,
                          scale: 1.06,
                          rotateX: 4,
                          rotateY: -4,
                          boxShadow: "0 35px 60px rgba(15, 118, 110, 0.4)",
                          transition: { duration: 0.4, ease: "easeOut" }
                        }}
                        whileTap={{ scale: 0.95 }}
                      >
                        {renderDefaultPhoto({ wrapped: true })}
                      </motion.div>
                    </motion.div>
                  )}
                  onClick={({ index: current }) => setIndex(current)}
                />
              ) : (
                <div className="text-center text-muted py-5 my-5 d-flex flex-column align-items-center">
                  <div className="p-4 rounded-circle mb-3" style={{ background: "rgba(15, 118, 110, 0.05)" }}>
                    <FaCameraRetro size={48} color="#0f766e" opacity={0.5} />
                  </div>
                  <h4 className="fw-bold text-dark">{loading ? "Loading gallery" : "No photos found"}</h4>
                  <p>{loading ? "Fetching the latest hospital photos..." : "No photos available for this category yet."}</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      <Lightbox
        index={index}
        slides={filteredPhotos}
        open={index >= 0}
        close={() => setIndex(-1)}
      />
    </div>
  );
};

export default GalleryPage;
