import settingModel from "../models/settingModel.js";
import fs from "fs";
import path from "path";

const PLATFORM_KEY = "platform";

// Safe public URL validation. Empty is allowed on purpose — the patient side
// falls back gracefully instead of rendering a broken video player.
const isValidPublicVideoUrl = (value) => {
  if (!value) return true;
  try {
    const url = new URL(String(value).trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const getPlatformSettings = () =>
  settingModel.findOne({ key: PLATFORM_KEY }).lean();

// Public, unauthenticated read for the patient side. Returns only the video
// URL so no internal data is exposed.
export const getPublicSettings = async (req, res) => {
  try {
    const settings = await getPlatformSettings();
    return res.status(200).send({
      success: true,
      guideVideoUrl: settings?.guideVideoUrl || "",
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .send({ success: false, message: "Unable to load platform settings", error });
  }
};

// Protected (Super Admin only) read of the current settings.
export const getSettings = async (req, res) => {
  try {
    const settings = await getPlatformSettings();
    return res.status(200).send({
      success: true,
      settings: settings || { key: PLATFORM_KEY, guideVideoUrl: "" },
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .send({ success: false, message: "Unable to load platform settings", error });
  }
};

// Protected (Super Admin only) upload of the user-side guide video file.
// The file is stored on disk (via multer) — only its served URL is persisted.
export const uploadGuideVideo = async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .send({ success: false, message: "Please select a video file to upload" });
    }

    const origin = `${req.protocol}://${req.get("host")}`;
    const videoUrl = `${origin}/uploads/videos/${req.file.filename}`;

    // When replacing, delete the previously uploaded guide video file from disk.
    const previous = await settingModel.findOne({ key: PLATFORM_KEY });
    const previousUrl = previous?.guideVideoUrl || "";
    if (previousUrl && previousUrl.includes("/uploads/videos/")) {
      try {
        const oldName = previousUrl.split("/uploads/videos/")[1]?.split("?")[0];
        if (oldName && oldName !== req.file.filename) {
          const oldPath = path.resolve("uploads/videos", oldName);
          if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
        }
      } catch {
        // Best-effort cleanup; a leftover file is harmless.
      }
    }

    const settings = await settingModel.findOneAndUpdate(
      { key: PLATFORM_KEY },
      {
        $set: {
          guideVideoUrl: videoUrl,
          updatedBy: req.user?.id || null,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).send({
      success: true,
      message: "Guide video uploaded successfully. The User Side will show it now.",
      settings,
      videoUrl,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .send({ success: false, message: "Unable to upload the guide video", error });
  }
};

// Protected (Super Admin only) update of the user-side guide video URL.
export const updateSettings = async (req, res) => {
  try {
    const { guideVideoUrl } = req.body || {};
    if (guideVideoUrl !== undefined && !isValidPublicVideoUrl(guideVideoUrl)) {
      return res.status(400).send({
        success: false,
        message:
          "Please provide a valid video URL (must start with http:// or https://), or leave it empty to hide the guide video.",
      });
    }

    const settings = await settingModel.findOneAndUpdate(
      { key: PLATFORM_KEY },
      {
        $set: {
          guideVideoUrl: String(guideVideoUrl || "").trim(),
          updatedBy: req.user?.id || null,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).send({
      success: true,
      message: "User guide video updated successfully",
      settings,
    });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .send({ success: false, message: "Unable to save platform settings", error });
  }
};
