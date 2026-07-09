import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FaCloudUploadAlt,
  FaEdit,
  FaImage,
  FaImages,
  FaRedo,
  FaSave,
  FaSyncAlt,
  FaTrash,
  FaTimes,
} from "react-icons/fa";
import API from "../Api/API";
import Layout from "../components/Layout/Layout";
import ConfirmDialog from "../components/common/ConfirmDialog";
import toast from "../utils/notify";

const categories = [
  "Hospital Photos",
  "Reception Area",
  "Consultation Rooms",
  "Facilities",
  "Doctor Team",
];

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not available";

const formatSize = (bytes = 0) => {
  if (!bytes) return "Unknown size";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const createUploadItems = (files) =>
  Array.from(files || [])
    .filter((file) => file.type?.startsWith("image/"))
    .map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      file,
      name: file.name.replace(/\.[^/.]+$/, ""),
      preview: URL.createObjectURL(file),
    }));

const GalleryManagement = () => {
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const [images, setImages] = useState([]);
  const [pendingUploads, setPendingUploads] = useState([]);
  const [category, setCategory] = useState(categories[0]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editingImage, setEditingImage] = useState(null);
  const [replacePreview, setReplacePreview] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const pendingUploadsRef = useRef([]);
  const replacePreviewRef = useRef("");

  const stats = useMemo(
    () => ({
      total: images.length,
      latest: images[0]?.uploadDate || images[0]?.createdAt,
      categories: new Set(images.map((image) => image.category)).size,
    }),
    [images]
  );

  const fetchImages = async () => {
    setLoading(true);
    try {
      const { data } = await API.get("/gallery");
      setImages(data.images || []);
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to load gallery images");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImages();
  }, []);

  useEffect(() => {
    pendingUploadsRef.current = pendingUploads;
  }, [pendingUploads]);

  useEffect(() => {
    replacePreviewRef.current = replacePreview;
  }, [replacePreview]);

  useEffect(
    () => () => {
      pendingUploadsRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
      if (replacePreviewRef.current) URL.revokeObjectURL(replacePreviewRef.current);
    },
    []
  );

  const addPendingFiles = (files) => {
    const nextItems = createUploadItems(files);
    if (!nextItems.length) return toast.error("Please choose image files only");
    if (pendingUploads.length + nextItems.length > 12) {
      nextItems.forEach((item) => URL.revokeObjectURL(item.preview));
      return toast.error("You can upload up to 12 images at a time");
    }
    setPendingUploads((current) => [...current, ...nextItems]);
  };

  const removePendingUpload = (id) => {
    setPendingUploads((current) => {
      const removed = current.find((item) => item.id === id);
      if (removed) URL.revokeObjectURL(removed.preview);
      return current.filter((item) => item.id !== id);
    });
  };

  const updatePendingName = (id, name) => {
    setPendingUploads((current) =>
      current.map((item) => (item.id === id ? { ...item, name } : item))
    );
  };

  const clearPendingUploads = () => {
    pendingUploads.forEach((item) => URL.revokeObjectURL(item.preview));
    setPendingUploads([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadImages = async () => {
    if (!pendingUploads.length) return toast.error("Please select at least one image");

    const formData = new FormData();
    pendingUploads.forEach((item) => formData.append("images", item.file));
    formData.append("names", pendingUploads.map((item) => item.name || item.file.name).join("|||"));
    formData.append("category", category);

    setUploading(true);
    try {
      const { data } = await API.post("/gallery", formData);
      toast.success(data.message || "Gallery images uploaded");
      clearPendingUploads();
      await fetchImages();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const startEdit = (image) => {
    if (replacePreview) URL.revokeObjectURL(replacePreview);
    setEditingImage({
      ...image,
      nextFile: null,
      nextName: image.name || "",
      nextCategory: image.category || categories[0],
    });
    setReplacePreview("");
  };

  const cancelEdit = () => {
    if (replacePreview) URL.revokeObjectURL(replacePreview);
    setReplacePreview("");
    setEditingImage(null);
    if (replaceInputRef.current) replaceInputRef.current.value = "";
  };

  const saveEdit = async () => {
    if (!editingImage?.nextName?.trim()) return toast.error("Image name is required");

    const formData = new FormData();
    formData.append("name", editingImage.nextName.trim());
    formData.append("category", editingImage.nextCategory);
    if (editingImage.nextFile) formData.append("image", editingImage.nextFile);

    setSavingId(editingImage._id);
    try {
      const { data } = await API.patch(`/gallery/${editingImage._id}`, formData);
      toast.success(data.message || "Gallery image updated");
      cancelEdit();
      await fetchImages();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to update image");
    } finally {
      setSavingId("");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setSavingId(deleteTarget._id);
    try {
      const { data } = await API.delete(`/gallery/${deleteTarget._id}`);
      toast.success(data.message || "Gallery image deleted");
      setDeleteTarget(null);
      setImages((current) => current.filter((image) => image._id !== deleteTarget._id));
    } catch (error) {
      toast.error(error?.response?.data?.message || "Unable to delete image");
    } finally {
      setSavingId("");
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    addPendingFiles(event.dataTransfer.files);
  };

  return (
    <Layout>
      <section className="page-intro gallery-admin-hero">
        <div>
          <span className="eyebrow">Gallery Management</span>
          <h2>User Side Gallery Images</h2>
          <p>Add, replace, preview, and delete the images that appear on the patient gallery page.</p>
        </div>
        <button type="button" className="btn btn-light" onClick={fetchImages} disabled={loading}>
          <FaSyncAlt /> {loading ? "Refreshing..." : "Refresh"}
        </button>
      </section>

      <section className="gallery-admin-stats">
        <article>
          <FaImages />
          <span>Total Images</span>
          <strong>{stats.total}</strong>
        </article>
        <article>
          <FaImage />
          <span>Categories Used</span>
          <strong>{stats.categories}</strong>
        </article>
        <article>
          <FaCloudUploadAlt />
          <span>Latest Upload</span>
          <strong>{stats.latest ? formatDate(stats.latest) : "No uploads yet"}</strong>
        </article>
      </section>

      <section className="gallery-management-shell">
        <div className="gallery-upload-panel">
          <div className="gallery-section-heading">
            <div>
              <h3><FaCloudUploadAlt /> Upload Images</h3>
              <p>Choose multiple images and preview every card before saving.</p>
            </div>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>

          <div
            className={`gallery-dropzone ${dragActive ? "active" : ""}`}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <FaCloudUploadAlt />
            <strong>Drop gallery images here</strong>
            <span>JPG, PNG, WEBP, or GIF up to 8 MB each</span>
            <button type="button" className="btn btn-light" onClick={() => fileInputRef.current?.click()}>
              Browse Images
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => addPendingFiles(event.target.files)}
            />
          </div>

          {!!pendingUploads.length && (
            <>
              <div className="gallery-preview-grid upload-preview-grid">
                {pendingUploads.map((item) => (
                  <article className="gallery-admin-card pending" key={item.id}>
                    <img src={item.preview} alt={item.name || "Gallery preview"} />
                    <button
                      type="button"
                      className="gallery-card-icon danger"
                      onClick={() => removePendingUpload(item.id)}
                      title="Remove preview"
                    >
                      <FaTimes />
                    </button>
                    <label className="admin-account-field">
                      <span>Image Name</span>
                      <input value={item.name} onChange={(event) => updatePendingName(item.id, event.target.value)} />
                    </label>
                    <small>{item.file.name} - {formatSize(item.file.size)}</small>
                  </article>
                ))}
              </div>
              <div className="admin-inline-actions gallery-upload-actions">
                <button type="button" className="btn btn-light" onClick={clearPendingUploads} disabled={uploading}>
                  <FaRedo /> Clear
                </button>
                <button type="button" className="btn btn-primary" onClick={uploadImages} disabled={uploading}>
                  <FaSave /> {uploading ? "Uploading..." : `Upload ${pendingUploads.length} Image${pendingUploads.length === 1 ? "" : "s"}`}
                </button>
              </div>
            </>
          )}
        </div>

        <div className="gallery-library-panel">
          <div className="gallery-section-heading">
            <div>
              <h3><FaImages /> Gallery Library</h3>
              <p>Latest uploaded images appear first on the user side.</p>
            </div>
          </div>

          {loading ? (
            <div className="gallery-loading-state">
              <span />
              Loading gallery images...
            </div>
          ) : images.length ? (
            <div className="gallery-preview-grid">
              {images.map((image) => (
                <article className="gallery-admin-card" key={image._id}>
                  <img src={image.src} alt={image.name || "Gallery"} />
                  <div className="gallery-card-body">
                    <strong>{image.name || "Untitled image"}</strong>
                    <span>{image.category || "Hospital Photos"}</span>
                    <small>{formatDate(image.uploadDate || image.createdAt)} - {formatSize(image.size)}</small>
                  </div>
                  <div className="gallery-card-actions">
                    <button type="button" className="gallery-card-icon" onClick={() => startEdit(image)} title="Edit or replace image">
                      <FaEdit />
                    </button>
                    <button type="button" className="gallery-card-icon danger" onClick={() => setDeleteTarget(image)} title="Delete image">
                      <FaTrash />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="gallery-empty-state">
              <FaImages />
              <strong>No gallery images uploaded yet</strong>
              <span>Upload images above to publish them on the user gallery page.</span>
            </div>
          )}
        </div>
      </section>

      {editingImage && (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-confirm-modal gallery-edit-modal">
            <h3><FaEdit /> Edit Gallery Image</h3>
            <img src={replacePreview || editingImage.src} alt={editingImage.nextName || "Gallery preview"} />
            <label className="admin-account-field">
              <span>Image Name</span>
              <input
                value={editingImage.nextName}
                onChange={(event) => setEditingImage({ ...editingImage, nextName: event.target.value })}
              />
            </label>
            <label className="admin-account-field">
              <span>Category</span>
              <select
                value={editingImage.nextCategory}
                onChange={(event) => setEditingImage({ ...editingImage, nextCategory: event.target.value })}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <div className="gallery-replace-row">
              <button type="button" className="btn btn-light" onClick={() => replaceInputRef.current?.click()}>
                <FaImage /> Replace Image
              </button>
              <span>{editingImage.nextFile?.name || "Current image will be kept"}</span>
              <input
                ref={replaceInputRef}
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (replacePreview) URL.revokeObjectURL(replacePreview);
                  setReplacePreview(URL.createObjectURL(file));
                  setEditingImage({ ...editingImage, nextFile: file });
                }}
              />
            </div>
            <div className="admin-inline-actions">
              <button type="button" className="btn btn-light" onClick={cancelEdit} disabled={savingId === editingImage._id}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" onClick={saveEdit} disabled={savingId === editingImage._id}>
                <FaSave /> {savingId === editingImage._id ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete gallery image?"
        message={`This will remove "${deleteTarget?.name || "this image"}" from the user side gallery.`}
        details="This action cannot be undone."
        confirmLabel="Delete Image"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={savingId === deleteTarget?._id}
      />
    </Layout>
  );
};

export default GalleryManagement;
