import React, { useEffect, useMemo, useState } from "react";
import "./AllDoctors.css";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router";
import { getAllDoctors } from "../../redux/actions/doctorActions";
import { reset } from "../../redux/slice/authSlice";
import { getDoctorPortrait } from "../../utils/doctorPortrait";
import API from "../../Api/API";
import {
  FaArrowRight,
  FaBuilding,
  FaCalendarCheck,
  FaCheck,
  FaClock,
  FaHospital,
  FaRupeeSign,
  FaSearch,
  FaShieldAlt,
  FaStar,
  FaStethoscope,
  FaUserMd,
} from "react-icons/fa";

const normalizeSpeciality = (speciality = "") =>
  speciality.trim().toLowerCase() === "eye" ? "Eye Specialist" : speciality;

const getHospitalName = (doctor) =>
  doctor?.hospitalId?.name || doctor?.hospitalName || doctor?.clinicInfo?.name || doctor?.hospital || doctor?.address || "Anand Hospital";

const getHospitalId = (doctor) =>
  doctor?.hospitalId?._id || doctor?.hospitalId || "";

const stepLabels = ["Hospital", "Department", "Doctor"];

const AllDoctors = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get("q") || "";
  const panelMode = searchParams.get("panel") === "true";
  const [step, setStep] = useState(0);
  const [selectedHospital, setSelectedHospital] = useState("");
  const [selectedHospitalId, setSelectedHospitalId] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [search, setSearch] = useState(initialSearch);
  const [hospitals, setHospitals] = useState([]);
  const [hospitalLoading, setHospitalLoading] = useState(true);
  const { doctors, loading } = useSelector((state) => state.doctor);

  useEffect(() => {
    dispatch(reset());
    dispatch(getAllDoctors());
  }, [dispatch]);

  useEffect(() => {
    const loadHospitals = async () => {
      try {
        const res = await API.get("/hospital/get-all");
        setHospitals(res.data?.hospitals || []);
      } catch (error) {
        console.log(error);
        setHospitals([]);
      } finally {
        setHospitalLoading(false);
      }
    };

    loadHospitals();
  }, []);

  const doctorList = useMemo(() => doctors || [], [doctors]);

  const hospitalOptions = useMemo(() => {
    if (hospitals.length) return hospitals;

    const names = new Map();
    doctorList.forEach((doctor) => {
      const hospital = getHospitalName(doctor);
      if (!names.has(hospital)) {
        names.set(hospital, {
          _id: getHospitalId(doctor) || hospital,
          name: hospital,
          doctorCount: 0,
          departments: [],
          availableDoctorCount: 0,
          coverImage: "",
          logo: "",
          location: { address: doctor.address || "Hospital campus" },
          rating: 4.7,
        });
      }
      const item = names.get(hospital);
      item.doctorCount += 1;
      item.departments = [
        ...new Set([...item.departments, normalizeSpeciality(doctor.speciality) || doctor.department || "General Care"]),
      ];
      if (doctor.available) item.availableDoctorCount += 1;
    });

    return Array.from(names.values());
  }, [doctorList, hospitals]);

  const departments = useMemo(() => {
    const matchedDoctors = selectedHospital
      ? doctorList.filter((doctor) =>
          selectedHospitalId
            ? String(getHospitalId(doctor)) === String(selectedHospitalId)
            : getHospitalName(doctor) === selectedHospital
        )
      : doctorList;
    const items = new Map();

    matchedDoctors.forEach((doctor) => {
      const name = normalizeSpeciality(doctor.speciality) || doctor.department || "General Care";
      if (!items.has(name)) {
        items.set(name, { name, doctors: 0, available: 0, fee: 0 });
      }
      const item = items.get(name);
      item.doctors += 1;
      item.fee += Number(doctor.fees || 0);
      if (doctor.available) item.available += 1;
    });

    return Array.from(items.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [doctorList, selectedHospital, selectedHospitalId]);

  const filteredDoctors = useMemo(() => {
    return doctorList.filter((doctor) => {
      const hospitalMatches =
        !selectedHospital ||
        (selectedHospitalId
          ? String(getHospitalId(doctor)) === String(selectedHospitalId)
          : getHospitalName(doctor) === selectedHospital);
      const departmentMatches =
        !selectedDepartment ||
        normalizeSpeciality(doctor.speciality) === selectedDepartment ||
        doctor.department === selectedDepartment;
      const query = `${doctor?.name} ${doctor?.speciality} ${doctor?.department} ${doctor?.degree}`.toLowerCase();
      return hospitalMatches && departmentMatches && query.includes(search.toLowerCase());
    });
  }, [doctorList, search, selectedDepartment, selectedHospital, selectedHospitalId]);

  const chooseHospital = (hospital) => {
    setSelectedHospital(hospital.name);
    setSelectedHospitalId(hospital._id || "");
    setSelectedDepartment("");
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseDepartment = (department) => {
    setSelectedDepartment(department);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const chooseDoctor = (doctor) => {
    navigate(panelMode ? `/doctor-panel/${doctor._id}` : `/doctors/${doctor._id}`);
  };

  return (
    <div className="container doc-container premium-doctor-page appointment-flow-page">
      <section className="flow-hero">
        <div>
          <span className="premium-eyebrow">
            <FaCalendarCheck /> Step-by-step booking
          </span>
          <h1>{panelMode ? "Open a complete doctor dashboard." : "Book a doctor appointment without screen clutter."}</h1>
          <p>{panelMode ? "Choose hospital, department, and doctor to manage live MongoDB appointments." : "Select one thing at a time: hospital, department, doctor, then slot and payment."}</p>
        </div>
        <div className="flow-hero-summary" aria-label="Booking summary">
          <span><FaHospital /> {selectedHospital || "Select hospital"}</span>
          <span><FaStethoscope /> {selectedDepartment || "Select department"}</span>
          <span><FaUserMd /> {filteredDoctors.length} doctors</span>
        </div>
      </section>

      <nav className="booking-stepper" aria-label="Booking progress">
        {stepLabels.map((label, index) => (
          <button
            type="button"
            key={label}
            className={`${step === index ? "active" : ""} ${step > index ? "done" : ""}`}
            onClick={() => {
              if (index === 0 || (index === 1 && selectedHospital) || (index === 2 && selectedDepartment)) {
                setStep(index);
              }
            }}
            disabled={index === 1 && !selectedHospital || index === 2 && !selectedDepartment}
          >
            <span>{step > index ? <FaCheck /> : index + 1}</span>
            {label}
          </button>
        ))}
      </nav>

      {(loading || hospitalLoading) && <div className="doctor-empty-state">Loading real hospital and doctor data from MongoDB...</div>}

      {!loading && !hospitalLoading && step === 0 && (
        <section className="flow-panel" aria-labelledby="hospital-step-title">
          <div className="flow-panel-head">
            <span><FaBuilding /> Select Hospital</span>
            <h2 id="hospital-step-title">Choose where you want to visit.</h2>
            <p>Hospitals are loaded from MongoDB before doctor selection.</p>
          </div>
          <div className="flow-option-grid hospital-grid">
            {hospitalOptions.map((hospital) => (
              <button
                className="flow-option-card"
                key={hospital._id || hospital.name}
                type="button"
                onClick={() => chooseHospital(hospital)}
              >
                {hospital.coverImage ? (
                  <img className="hospital-card-cover" src={hospital.coverImage} alt={hospital.name} />
                ) : (
                  <span className="flow-card-icon"><FaHospital /></span>
                )}
                <strong>{hospital.name}</strong>
                <small>{hospital.departments?.length || 0} departments | {Number(hospital.rating || 4.7).toFixed(1)} rating</small>
                <em>{hospital.availableDoctorCount || 0} doctors available today</em>
                <em>{hospital.location?.address || "Hospital campus"}</em>
              </button>
            ))}
          </div>
        </section>
      )}

      {!loading && step === 1 && (
        <section className="flow-panel" aria-labelledby="department-step-title">
          <div className="flow-panel-head">
            <span><FaStethoscope /> Select Department</span>
            <h2 id="department-step-title">Pick the care department.</h2>
            <p>{selectedHospital} departments are grouped from the current doctor database.</p>
          </div>
          <div className="flow-option-grid department-grid">
            {departments.map((department) => (
              <button
                className="flow-option-card"
                key={department.name}
                type="button"
                onClick={() => chooseDepartment(department.name)}
              >
                <span className="flow-card-icon"><FaStethoscope /></span>
                <strong>{department.name}</strong>
                <small>{department.doctors} doctors</small>
                <em>From Rs {Math.round(department.fee / Math.max(department.doctors, 1)) || 500}</em>
              </button>
            ))}
          </div>
        </section>
      )}

      {!loading && step === 2 && (
        <section className="flow-panel" aria-labelledby="doctor-step-title">
          <div className="flow-panel-head doctor-flow-head">
            <div>
              <span><FaUserMd /> Select Doctor</span>
              <h2 id="doctor-step-title">Choose one specialist.</h2>
              <p>Compare only the essentials: rating, experience, fee and availability.</p>
            </div>
            <label className="flow-search" aria-label="Search doctors">
              <FaSearch />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search doctor name or qualification"
              />
            </label>
          </div>

          <div className="doctor-choice-grid">
            {filteredDoctors.map((doctor, index) => (
              <article className="doctor-choice-card" key={doctor._id}>
                <img
                  src={getDoctorPortrait(doctor, index)}
                  alt={doctor.name}
                  width={160}
                  height={180}
                  loading="lazy"
                  decoding="async"
                />
                <div className="doctor-choice-body">
                  <span className={doctor.available ? "status-pill available" : "status-pill busy"}>
                    {doctor.available ? "Available" : "Busy"}
                  </span>
                  <h3>{doctor.name}</h3>
                  <p>{doctor.degree}</p>
                  <div className="doctor-choice-meta">
                    <span><FaStar /> {Number(doctor.rating || 4.8).toFixed(1)}</span>
                    <span><FaClock /> {doctor.experience || 5}+ yrs</span>
                    <span><FaRupeeSign /> {doctor.fees || 500}</span>
                  </div>
                </div>
                <button
                  className="flow-primary-action"
                  type="button"
                  onClick={() => chooseDoctor(doctor)}
                  disabled={!panelMode && !doctor.available}
                >
                  {panelMode ? "Open Panel" : doctor.available ? "Continue" : "Unavailable"} <FaArrowRight />
                </button>
              </article>
            ))}
          </div>

          {!filteredDoctors.length && (
            <div className="doctor-empty-state">No doctors found for this department.</div>
          )}
        </section>
      )}

      <section className="flow-trust-strip" aria-label="Patient trust points">
        <span><FaShieldAlt /> Verified doctors</span>
        <span><FaCalendarCheck /> Real-time appointment records</span>
        <span><FaRupeeSign /> Cash or online payment</span>
      </section>
    </div>
  );
};

export default AllDoctors;
