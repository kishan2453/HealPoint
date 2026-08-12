import { useEffect, useState } from "react";
import {
  FaVideo,
  FaSave,
  FaEye,
  FaLink,
  FaInfoCircle,
  FaCheckCircle,
  FaYoutube,
  FaCloudUploadAlt,
  FaFileVideo,
  FaUpload,
} from "react-icons/fa";
import Layout from "../components/Layout/Layout";
import API from "../Api/API";
import toast from "../utils/notify";

const isValidUrl = (value) => {
  if (!value) return true; // empty is allowed -> graceful fallback on user side
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const isYouTubeUrl = (value) => {
  if (!value) return false;
  let host = "";
  let path = "";
  try {
    host = new URL(value).hostname?.toLowerCase() || "";
    path = new URL(value).pathname || "";
  } catch {
    return false;
  }
  return (
    host.includes("youtube.com") ||
    host.includes("youtu.be") ||
    (host.includes("youtube-nocookie.com") && path.includes("/embed/"))
  );
};

const toEmbedUrl = (value) => {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (host === "youtu.be") {
      return `https://www.youtube.com/embed/${url.pathname.slice(1).split("?")[0]}`;
    }
    const videoId = url.searchParams.get("v");
    if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    return value;
  } catch {
    return value;
  }
};

// Allowed guide-video types & extension helpers for PC file upload.
const ACCEPTED_VIDEO_EXTENSIONS = ["mp4", "webm", "mov"];
const ACCEPTED_VIDEO_MIMES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "application/mp4",
];
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50 MB

const validateVideoFile = (file) => {
  if (!file) return null;
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const okExt = ACCEPTED_VIDEO_EXTENSIONS.includes(ext);
  const okMime = ACCEPTED_VIDEO_MIMES.includes(file.type);
  if (!okExt && !okMime) {
    return "Only MP4, WebM and MOV video files are allowed.";
  }
  if (file.size > MAX_VIDEO_SIZE) {
    return "Video file is too large. Maximum allowed size is 50 MB.";
  }
  return null;
};

const VideoManagement = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [guideVideoUrl, setGuideVideoUrl] = useState("");
  const [error, setError] = useState("");
  const [validationError, setValidationError] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await API.get("/settings");
      setGuideVideoUrl(data?.settings?.guideVideoUrl || "");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load video settings. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (value) => {
    setGuideVideoUrl(value);
    if (validationError) setValidationError("");
  };

  const save = async (event) => {
    event.preventDefault();
    const trimmed = guideVideoUrl.trim();
    if (!isValidUrl(trimmed)) {
      setValidationError(
        "Please enter a valid video URL (must start with http:// or https://), or leave it empty to hide the guide video.",
      );
      return;
    }
    setValidationError("");
    setSaving(true);
    try {
      const { data } = await API.patch("/settings", {
        guideVideoUrl: trimmed,
      });
      toast.success(data?.message || "User guide video updated successfully");
      setGuideVideoUrl(data?.settings?.guideVideoUrl || "");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save the video URL. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const canPreview = isValidUrl(guideVideoUrl.trim()) && guideVideoUrl.trim();
  const youtube = isYouTubeUrl(guideVideoUrl.trim());

  const handleVideoChange = (event) => {
    const file = event.target.files?.[0] || null;
    setVideoFile(file);
    setUploadError("");
    if (file) {
      const fileError = validateVideoFile(file);
      if (fileError) setUploadError(fileError);
    }
  };

  const uploadVideoFile = async (event) => {
    event.preventDefault();
    if (!videoFile) {
      setUploadError("Please choose a video file first.");
      return;
    }
    const fileError = validateVideoFile(videoFile);
    if (fileError) {
      setUploadError(fileError);
      return;
    }
    setUploadError("");
    setUploading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append("video", videoFile);
    try {
      const { data } = await API.patch("/settings/video", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round(
              (progressEvent.loaded / progressEvent.total) * 100,
            );
            setUploadProgress(Math.min(100, percent));
          }
        },
      });
      toast.success(data?.message || "Guide video uploaded successfully");
      setGuideVideoUrl(data?.settings?.guideVideoUrl || data?.videoUrl || "");
      setUploadProgress(100);
      setVideoFile(null);
      if (event.currentTarget.querySelector?.("input[type=file]")) {
        event.currentTarget.querySelector("input[type=file]").value = "";
      }
    } catch (err) {
      setUploadError(
        err.response?.data?.message ||
          "Upload failed. Please check the file and try again.",
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <Layout>
      <section className="page-intro">
        <div>
          <span className="eyebrow">User experience</span>
          <h2>User Guide Video</h2>
          <p>
            Manage the &quot;How to Book a Doctor?&quot; video shown to patients on
            the User Side. Only the Super Admin can change this video.
          </p>
        </div>
      </section>

      {loading ? (
        <section className="panel-card">
          <p className="admin-help-text">
            <span className="spinner-border spinner-border-sm me-2" /> Loading
            video settings…
          </p>
        </section>
      ) : error && !guideVideoUrl ? (
        <section className="panel-card">
          <div className="admin-error-box">
            <p>{error}</p>
            <button type="button" className="btn btn-light" onClick={load}>
              Retry
            </button>
          </div>
        </section>
      ) : (
        <section className="panel-card">
          <div className="panel-heading">
            <h3>
              <FaVideo /> Guide Video URL
            </h3>
            <span>The patient-side booking walkthrough video</span>
          </div>

          <form onSubmit={save} noValidate>
            <label className="form-label">
              <FaLink /> How to Book a Doctor? — Video URL
              <input
                type="text"
                placeholder="https://www.youtube.com/watch?v=… or a direct MP4 URL"
                value={guideVideoUrl}
                onChange={(event) => handleChange(event.target.value)}
                disabled={saving}
              />
              <small className="admin-help-text">
                Store a video URL/reference only (no file is uploaded). Leave it
                empty to gracefully hide the guide video on the User Side.
              </small>
            </label>

            {validationError && (
              <p className="admin-field-error">{validationError}</p>
            )}
            {error && <p className="admin-field-error">{error}</p>}
            {!validationError && !error && !guideVideoUrl.trim() && (
              <p className="admin-info-text">
                <FaInfoCircle /> No video is set yet. The User Side will show a
                friendly placeholder until you add a URL.
              </p>
            )}

            <div className="button-row">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                <FaSave /> {saving ? "Saving…" : "Save Video URL"}
              </button>
              {guideVideoUrl && (
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => {
                    setGuideVideoUrl("");
                    setValidationError("");
                    setError("");
                  }}
                  disabled={saving}
                >
                  Clear
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="panel-card mt-4">
        <div className="panel-heading">
          <h3>
            <FaCloudUploadAlt /> Upload Guide Video from PC
          </h3>
          <span>MP4, WebM or MOV — up to 50 MB</span>
        </div>
        <form
          onSubmit={uploadVideoFile}
          encType="multipart/form-data"
          noValidate
        >
          <label className="dp-video-upload">
            <FaUpload />
            <span>
              {videoFile
                ? videoFile.name
                : guideVideoUrl
                  ? "Replace current video"
                  : "Choose a video file"}
            </span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,application/mp4"
              onChange={handleVideoChange}
              disabled={uploading}
            />
          </label>
          {videoFile && (
            <p className="admin-help-text mt-2">
              <FaFileVideo /> Selected: {videoFile.name} (
              {(videoFile.size / (1024 * 1024)).toFixed(1)} MB)
            </p>
          )}
          {uploadError && <p className="admin-field-error">{uploadError}</p>}
          {uploading && (
            <div className="admin-upload-progress">
              <div
                className="admin-upload-bar"
                style={{ width: `${uploadProgress}%` }}
              />
              <span>Uploading… {uploadProgress}%</span>
            </div>
          )}
          {!uploading && uploadProgress === 100 && (
            <p className="admin-info-text">
              <FaCheckCircle /> Upload successful. The User Side now shows this
              video.
            </p>
          )}
          <div className="button-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={uploading || !videoFile}
            >
              <FaUpload /> {uploading ? "Uploading…" : "Upload Video"}
            </button>
          </div>
          <p className="admin-help-text">
            Only the Super Admin can replace the User Side guide video. The file
            is stored on the server (not inside MongoDB) and its URL is saved.
          </p>
        </form>
      </section>

      {canPreview && (
        <section className="panel-card mt-4">
          <div className="panel-heading">
            <h3>
              <FaEye /> Preview
            </h3>
            <span>
              {youtube ? "Embedded YouTube player" : "Direct video player"}
            </span>
          </div>
          {youtube ? (
            <div className="video-preview-embed">
              <iframe
                src={toEmbedUrl(guideVideoUrl.trim())}
                title="User Guide Video Preview"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
          ) : (
            <video
              className="video-preview-player"
              src={guideVideoUrl.trim()}
              controls
              preload="metadata"
              playsInline
            >
              Your browser does not support the video tag.
            </video>
          )}
          <p className="admin-info-text mt-2">
            <FaYoutube /> This is how the video will appear to patients when they
            open the guide.
          </p>
        </section>
      )}

      {canPreview && (
        <p className="admin-help-text mt-2">
          <FaCheckCircle /> Saving is automatic only when you press &quot;Save
          Video URL&quot;.
        </p>
      )}
    </Layout>
  );
};

export default VideoManagement;
