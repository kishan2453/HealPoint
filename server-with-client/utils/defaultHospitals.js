const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1800&h=1000&q=90`;

const departments = [
  "Cardiologist",
  "Neurologist",
  "Dentist",
  "Orthopedic",
  "Pediatrician",
  "Dermatologist",
  "Psychiatrist",
  "ENT Specialist",
  "Eye Specialist",
  "General Physician",
  "Surgeon",
  "Emergency Specialist",
];

export const defaultHospitals = [
  {
    name: "Anand Hospital",
    slug: "anand-hospital",
    logo: photo("photo-1586773860418-d37222d8fce3"),
    coverImage: photo("photo-1519494026892-80bbd2d6fd0d"),
    about:
      "A full-service multispeciality hospital focused on coordinated outpatient care, diagnostics, emergency response, and planned surgeries.",
    location: {
      address: "Riverfront Road, Ahmedabad, Gujarat 380009",
      mapsUrl: "https://maps.google.com/?q=Anand+Hospital+Ahmedabad",
      lat: 23.0225,
      lng: 72.5714,
    },
    contact: {
      emergency: "+91 79 4000 1000",
      reception: "+91 79 4000 1001",
      email: "care@anandhospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1538108149393-fbbd81895907"),
      photo("photo-1512678080530-7760d81faba6"),
    ],
    hospitalImages: [
      photo("photo-1586773860418-d37222d8fce3"),
      photo("photo-1519494026892-80bbd2d6fd0d"),
    ],
    opdTimings: "Mon - Sat, 08:00 AM - 08:00 PM",
    rating: 4.8,
    reviewCount: 428,
  },
  {
    name: "Apollo Hospital",
    slug: "apollo-hospital",
    logo: photo("photo-1526256262350-7da7584cf5eb"),
    coverImage: photo("photo-1551190822-a9333d879b1f"),
    about:
      "Advanced tertiary care hospital with strong cardiac, neuro, orthopedic, pediatric, and emergency care programs.",
    location: {
      address: "Bhat GIDC Estate, Gandhinagar Road, Ahmedabad",
      mapsUrl: "https://maps.google.com/?q=Apollo+Hospital+Ahmedabad",
      lat: 23.1121,
      lng: 72.6284,
    },
    contact: {
      emergency: "+91 79 5000 2000",
      reception: "+91 79 5000 2001",
      email: "reception@apollohospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1505751172876-fa1923c5c528"),
      photo("photo-1581595220892-b0739db3ba8c"),
    ],
    hospitalImages: [
      photo("photo-1551190822-a9333d879b1f"),
      photo("photo-1505751172876-fa1923c5c528"),
    ],
    opdTimings: "Mon - Sun, 09:00 AM - 07:00 PM",
    rating: 4.7,
    reviewCount: 389,
  },
  {
    name: "Sterling Hospital",
    slug: "sterling-hospital",
    logo: photo("photo-1504813184591-01572f98c85f"),
    coverImage: photo("photo-1587351021759-3e566b6af7cc"),
    about:
      "Premium multispeciality hospital for outpatient consultation, intensive care, surgical care, and preventive health services.",
    location: {
      address: "Memnagar, Ahmedabad, Gujarat 380052",
      mapsUrl: "https://maps.google.com/?q=Sterling+Hospital+Ahmedabad",
      lat: 23.0523,
      lng: 72.5314,
    },
    contact: {
      emergency: "+91 79 6000 3000",
      reception: "+91 79 6000 3001",
      email: "frontdesk@sterlinghospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1579684385127-1ef15d508118"),
      photo("photo-1579154204601-01588f351e67"),
    ],
    hospitalImages: [
      photo("photo-1587351021759-3e566b6af7cc"),
      photo("photo-1579684385127-1ef15d508118"),
    ],
    opdTimings: "Mon - Sat, 08:30 AM - 06:30 PM",
    rating: 4.6,
    reviewCount: 315,
  },
  {
    name: "Sunshine Hospital",
    slug: "sunshine-hospital",
    logo: photo("photo-1584982751601-97dcc096659c"),
    coverImage: photo("photo-1582719471384-894fbb16e074"),
    about:
      "Family-focused hospital with strong pediatric, dental, dermatology, general medicine, and wellness outpatient services.",
    location: {
      address: "Prahlad Nagar, Ahmedabad, Gujarat 380015",
      mapsUrl: "https://maps.google.com/?q=Sunshine+Hospital+Ahmedabad",
      lat: 23.012,
      lng: 72.507,
    },
    contact: {
      emergency: "+91 79 7000 4000",
      reception: "+91 79 7000 4001",
      email: "hello@sunshinehospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1550831107-1553da8c8464"),
      photo("photo-1576091160399-112ba8d25d1d"),
    ],
    hospitalImages: [
      photo("photo-1582719471384-894fbb16e074"),
      photo("photo-1550831107-1553da8c8464"),
    ],
    opdTimings: "Mon - Sun, 10:00 AM - 08:00 PM",
    rating: 4.5,
    reviewCount: 244,
  },
  {
    name: "Metro Hospital",
    slug: "metro-hospital",
    logo: photo("photo-1516549655169-df83a0774514"),
    coverImage: photo("photo-1538108149393-fbbd81895907"),
    about:
      "Urban care center combining OPD, urgent care, diagnostics, ICU support, and modular surgical services.",
    location: {
      address: "Navrangpura, Ahmedabad, Gujarat 380009",
      mapsUrl: "https://maps.google.com/?q=Metro+Hospital+Ahmedabad",
      lat: 23.0396,
      lng: 72.566,
    },
    contact: {
      emergency: "+91 79 8000 5000",
      reception: "+91 79 8000 5001",
      email: "support@metrohospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1576091160550-2173dba999ef"),
      photo("photo-1581594693702-fbdc51b2763b"),
    ],
    hospitalImages: [
      photo("photo-1538108149393-fbbd81895907"),
      photo("photo-1576091160550-2173dba999ef"),
    ],
    opdTimings: "Mon - Sat, 07:30 AM - 09:00 PM",
    rating: 4.6,
    reviewCount: 286,
  },
  {
    name: "City Care Hospital",
    slug: "city-care-hospital",
    logo: photo("photo-1530497610245-94d3c16cda28"),
    coverImage: photo("photo-1519494080410-f9aa8f52f2e1"),
    about:
      "Accessible multispeciality hospital offering general medicine, surgery, emergency, OPD, and long-term patient follow-up.",
    location: {
      address: "Bodakdev, Ahmedabad, Gujarat 380054",
      mapsUrl: "https://maps.google.com/?q=City+Care+Hospital+Ahmedabad",
      lat: 23.045,
      lng: 72.517,
    },
    contact: {
      emergency: "+91 79 9000 6000",
      reception: "+91 79 9000 6001",
      email: "care@citycarehospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1551076805-e1869033e561"),
      photo("photo-1560582861-45078880e48e"),
    ],
    hospitalImages: [
      photo("photo-1519494080410-f9aa8f52f2e1"),
      photo("photo-1551076805-e1869033e561"),
    ],
    opdTimings: "Mon - Sat, 09:00 AM - 07:30 PM",
    rating: 4.4,
    reviewCount: 201,
  },
  {
    name: "CarePlus Hospital",
    slug: "careplus-hospital",
    logo: photo("photo-1551076805-e1869033e561"),
    coverImage: photo("photo-1512678080530-7760d81faba6"),
    about:
      "A modern patient-first hospital with coordinated specialist care, diagnostics, preventive health, and emergency support.",
    location: {
      address: "Science City Road, Ahmedabad, Gujarat 380060",
      mapsUrl: "https://maps.google.com/?q=CarePlus+Hospital+Ahmedabad",
      lat: 23.0712,
      lng: 72.5148,
    },
    contact: {
      emergency: "+91 79 9100 7000",
      reception: "+91 79 9100 7001",
      email: "care@careplushospital.demo",
    },
    departments,
    gallery: [
      photo("photo-1519494080410-f9aa8f52f2e1"),
      photo("photo-1505751172876-fa1923c5c528"),
    ],
    hospitalImages: [
      photo("photo-1512678080530-7760d81faba6"),
      photo("photo-1551076805-e1869033e561"),
    ],
    opdTimings: "Mon - Sun, 08:00 AM - 08:00 PM",
    rating: 4.6,
    reviewCount: 176,
  },
].map((hospital, index) => ({
  ...hospital,
  beds: [180, 260, 210, 140, 175, 130, 155][index] || 120,
  icuBeds: [32, 48, 36, 18, 24, 16, 22][index] || 20,
  emergencyFacility: true,
  services: [
    "24x7 Emergency",
    "OPD Consultation",
    "Diagnostics",
    "ICU Care",
    "Pharmacy",
    "Ambulance",
  ],
  contact: {
    ...hospital.contact,
    website: `https://${hospital.slug}.demo`,
  },
  facilitiesInfo: {
    ambulance: true,
    icu: true,
    operationTheatre: true,
    facilities: [
      "24x7 Pharmacy",
      "Diagnostics",
      "Insurance Desk",
      "Digital Reports",
      "Patient Lounge",
    ],
  },
}));
