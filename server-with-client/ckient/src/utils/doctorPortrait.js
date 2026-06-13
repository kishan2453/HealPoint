import { imageSrc } from "./imageSrc";

const portraits = [
  "https://i.pravatar.cc/640?img=32",
  "https://i.pravatar.cc/640?img=12",
  "https://i.pravatar.cc/640?img=47",
  "https://i.pravatar.cc/640?img=15",
  "https://i.pravatar.cc/640?img=44",
  "https://i.pravatar.cc/640?img=33",
  "https://i.pravatar.cc/640?img=49",
  "https://i.pravatar.cc/640?img=52",
  "https://i.pravatar.cc/640?img=26",
  "https://i.pravatar.cc/640?img=56",
  "https://i.pravatar.cc/640?img=25",
  "https://i.pravatar.cc/640?img=60",
  "https://i.pravatar.cc/640?img=29",
  "https://i.pravatar.cc/640?img=61",
  "https://i.pravatar.cc/640?img=31",
  "https://i.pravatar.cc/640?img=68",
];

const hashValue = (value = "") =>
  String(value)
    .split("")
    .reduce((total, char) => total + char.charCodeAt(0), 0);

export const getDoctorPortrait = (doctor, index) => {
  if (doctor?.image && !/^https:\/\/images\.unsplash\.com/i.test(doctor.image)) {
    return imageSrc(doctor.image);
  }

  const poolIndex =
    typeof index === "number"
      ? index % portraits.length
      : hashValue(doctor?._id || doctor?.email || doctor?.name) % portraits.length;

  return portraits[poolIndex];
};
