import { imageSrc } from "./imageSrc";

// Professional medical portrait photos (high-resolution, clean background,
// professional attire) sourced from Unsplash's medical/doctor collections.
const portraits = [
  "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1582750433449-648ed127bb54?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1537368910025-700350fe46c7?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1551601651-2a8555f1a136?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1584982751601-97dcc096659c?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1618498082410-b4aa2216b645?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1622902046580-2b47f47f5471?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1580281657527-47f249e8f4e0?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1622253692010-333f2da6031d?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?q=95&w=1200&dpr=2",
  "https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=95&w=1200&dpr=2",
];

const hashValue = (value = "") =>
  String(value)
    .split("")
    .reduce((total, char) => total + char.charCodeAt(0), 0);

export const getDoctorPortrait = (doctor, index) => {
  const source = doctor?.hdProfilePicture || doctor?.image;
  if (source) {
    return imageSrc(source);
  }

  const poolIndex =
    typeof index === "number"
      ? index % portraits.length
      : hashValue(doctor?._id || doctor?.email || doctor?.name) %
        portraits.length;

  return portraits[poolIndex];
};
