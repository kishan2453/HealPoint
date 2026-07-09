import galleryModel from "../models/galleryModel.js";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const categories = new Set([
  "Hospital Photos",
  "Reception Area",
  "Consultation Rooms",
  "Facilities",
  "Doctor Team",
]);

const getImageSrc = (item) => `data:${item.mimeType};base64,${item.image}`;

const toGalleryDto = (item) => ({
  _id: item._id,
  name: item.name,
  category: item.category,
  src: getImageSrc(item),
  width: item.width || 1600,
  height: item.height || 1067,
  mimeType: item.mimeType,
  size: item.size,
  uploadedBy: item.uploadedBy,
  uploadDate: item.createdAt,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
});

const parseDimension = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : fallback;
};

const validateGalleryFile = (file) => {
  if (!file) return "Please upload an image file.";
  if (!allowedMimeTypes.has(file.mimetype)) {
    return "Only JPG, PNG, WEBP, and GIF images are allowed.";
  }
  return "";
};

export const getGalleryImages = async (req, res) => {
  try {
    const images = await galleryModel.find({}).sort({ createdAt: -1 });
    res.status(200).send({
      success: true,
      message: "Gallery images fetched successfully",
      images: images.map(toGalleryDto),
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error fetching gallery images", error });
  }
};

export const uploadGalleryImages = async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).send({ success: false, message: "Please upload at least one image." });
    }

    const { category = "Hospital Photos" } = req.body;
    const cleanCategory = categories.has(category) ? category : "Hospital Photos";
    const width = parseDimension(req.body.width, 1600);
    const height = parseDimension(req.body.height, 1067);

    const invalidFile = files.find((file) => validateGalleryFile(file));
    if (invalidFile) {
      return res.status(400).send({ success: false, message: validateGalleryFile(invalidFile) });
    }

    const names = Array.isArray(req.body.names)
      ? req.body.names
      : typeof req.body.names === "string"
      ? req.body.names.split("|||")
      : [];

    const created = await galleryModel.insertMany(
      files.map((file, index) => ({
        name: (names[index] || file.originalname || `Gallery image ${index + 1}`).trim(),
        category: cleanCategory,
        image: file.buffer.toString("base64"),
        mimeType: file.mimetype,
        size: file.size,
        width,
        height,
        uploadedBy: req.user?.id,
      }))
    );

    res.status(201).send({
      success: true,
      message: `${created.length} gallery image${created.length === 1 ? "" : "s"} uploaded successfully`,
      images: created.map(toGalleryDto),
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error uploading gallery images", error });
  }
};

export const updateGalleryImage = async (req, res) => {
  try {
    const { id } = req.params;
    const image = await galleryModel.findById(id);
    if (!image) {
      return res.status(404).send({ success: false, message: "Gallery image not found" });
    }

    const updateData = {};
    if (typeof req.body.name === "string" && req.body.name.trim()) {
      updateData.name = req.body.name.trim();
    }
    if (typeof req.body.category === "string" && categories.has(req.body.category)) {
      updateData.category = req.body.category;
    }
    updateData.width = parseDimension(req.body.width, image.width || 1600);
    updateData.height = parseDimension(req.body.height, image.height || 1067);

    if (req.file) {
      const fileError = validateGalleryFile(req.file);
      if (fileError) return res.status(400).send({ success: false, message: fileError });
      updateData.image = req.file.buffer.toString("base64");
      updateData.mimeType = req.file.mimetype;
      updateData.size = req.file.size;
    }

    const updated = await galleryModel.findByIdAndUpdate(id, { $set: updateData }, { new: true });
    res.status(200).send({
      success: true,
      message: "Gallery image updated successfully",
      image: toGalleryDto(updated),
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating gallery image", error });
  }
};

export const deleteGalleryImage = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await galleryModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).send({ success: false, message: "Gallery image not found" });
    }

    res.status(200).send({
      success: true,
      message: "Gallery image deleted successfully",
      id,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error deleting gallery image", error });
  }
};
