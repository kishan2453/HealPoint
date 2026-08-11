import React from "react";
import "./Skeletons.css";

// Reusable skeleton blocks built to match the actual HealPoint card
// dimensions so loading screens never feel like a blank page.

const SkeletonBlock = ({ className = "" }) => (
  <div className={`skeleton-loader hp-skel ${className}`} />
);

export const DoctorCardSkeleton = () => (
  <article className="doctor-directory-card hp-skel-doctor-card">
    <div className="doctor-card-image-wrap hp-skel-doctor-image">
      <SkeletonBlock className="hp-fill" />
    </div>
    <div className="doctor-card-content">
      <div className="hp-skel-row hp-skel-line-40" />
      <div className="hp-skel-row hp-skel-line-24" />
      <div className="hp-skel-row hp-skel-line-100" />
      <div className="hp-skel-row hp-skel-line-100" />
      <div className="hp-skel-row hp-skel-line-70" />
      <div className="hp-skel-row hp-skel-actions">
        <SkeletonBlock className="hp-btn-block" />
        <SkeletonBlock className="hp-btn-block" />
      </div>
    </div>
  </article>
);

export const DoctorCardSkeletonGrid = ({ count = 6 }) => (
  <section className="doctor-directory-grid" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <DoctorCardSkeleton key={index} />
    ))}
  </section>
);

export const HospitalCardSkeleton = () => (
  <article className="hospital-directory-card hp-skel-hospital-card">
    <div className="hospital-card-image-wrap hp-skel-hospital-image">
      <SkeletonBlock className="hp-fill" />
      <div className="hp-skel-hospital-logo">
        <SkeletonBlock className="hp-fill" />
      </div>
    </div>
    <div className="hospital-card-content">
      <div className="hp-skel-row hp-skel-line-40" />
      <div className="hp-skel-row hp-skel-line-24" />
      <div className="hp-skel-row hp-skel-line-100" />
      <div className="hp-skel-row hp-skel-line-100" />
      <div className="hp-skel-row hp-skel-actions-wide">
        <SkeletonBlock className="hp-btn-block" />
        <SkeletonBlock className="hp-btn-block" />
      </div>
    </div>
  </article>
);

export const HospitalCardSkeletonGrid = ({ count = 6 }) => (
  <section className="hospital-directory-grid" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <HospitalCardSkeleton key={index} />
    ))}
  </section>
);

export const HospitalDoctorCardSkeletonGrid = ({ count = 4 }) => (
  <div className="hospital-doctor-grid" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <article className="hospital-doctor-card hp-skel-hospital-doctor-card" key={index}>
        <div className="hospital-doctor-card-image-wrap hp-skel-hdoc-image">
          <SkeletonBlock className="hp-fill" />
        </div>
        <div className="hospital-doctor-card-content">
          <div className="hp-skel-row hp-skel-line-32" />
          <div className="hp-skel-row hp-skel-line-22" />
          <div className="hp-skel-row hp-skel-line-60" />
          <div className="hp-skel-row hp-skel-actions">
            <SkeletonBlock className="hp-btn-block" />
            <SkeletonBlock className="hp-btn-block" />
          </div>
        </div>
      </article>
    ))}
  </div>
);
export const AppointmentCardSkeleton = () => (
  <article className="my-appointment-card hp-skel-appointment-card">
    <div className="my-appointment-date hp-skel-appt-date">
      <SkeletonBlock className="hp-round-block" />
      <SkeletonBlock className="hp-line-26" />
      <SkeletonBlock className="hp-line-18" />
    </div>
    <div className="my-appointment-main hp-skel-appt-main">
      <SkeletonBlock className="hp-line-30" />
      <SkeletonBlock className="hp-line-22" />
      <div className="hp-skel-appt-badges">
        <SkeletonBlock className="hp-pill" />
        <SkeletonBlock className="hp-pill" />
      </div>
    </div>
    <div className="my-appointment-actions hp-skel-appt-actions">
      <SkeletonBlock className="hp-line-26" />
      <SkeletonBlock className="hp-btn-block" />
    </div>
  </article>
);

export const AppointmentCardSkeletonList = ({ count = 4 }) => (
  <div className="my-appointments-list" aria-hidden="true">
    {Array.from({ length: count }).map((_, index) => (
      <AppointmentCardSkeleton key={index} />
    ))}
  </div>
);

export const DoctorProfileSkeleton = () => (
  <main className="patient-doctor-profile-page" aria-hidden="true">
    <SkeletonBlock className="hp-back-bar" />
    <section className="patient-doctor-profile-card hp-skel-profile-card">
      <div className="patient-doctor-profile-photo-wrap hp-skel-profile-photo">
        <SkeletonBlock className="hp-fill" />
      </div>
      <div className="patient-doctor-profile-copy hp-skel-profile-copy">
        <SkeletonBlock className="hp-line-20" />
        <SkeletonBlock className="hp-line-44" />
        <SkeletonBlock className="hp-line-26" />
        <SkeletonBlock className="hp-line-30" />
        <div className="hp-skel-facts">
          <SkeletonBlock className="hp-fact" />
          <SkeletonBlock className="hp-fact" />
          <SkeletonBlock className="hp-fact" />
          <SkeletonBlock className="hp-fact" />
        </div>
        <SkeletonBlock className="hp-line-100" />
        <SkeletonBlock className="hp-line-100" />
        <SkeletonBlock className="hp-line-70" />
        <div className="hp-skel-row hp-skel-actions">
          <SkeletonBlock className="hp-btn-block hp-btn-primary" />
          <SkeletonBlock className="hp-btn-block" />
        </div>
      </div>
    </section>
  </main>
);

export const HospitalDetailSkeleton = () => (
  <main className="hospital-detail-page" aria-hidden="true">
    <SkeletonBlock className="hp-back-bar" />
    <section className="hospital-detail-hero hp-skel-hdetail-hero">
      <div className="hp-skel-hdetail-cover-wrap">
        <SkeletonBlock className="hp-fill" />
      </div>
      <div className="hp-skel-hdetail-copy">
        <SkeletonBlock className="hp-line-20" />
        <SkeletonBlock className="hp-line-40" />
        <SkeletonBlock className="hp-line-26" />
        <SkeletonBlock className="hp-line-100" />
        <SkeletonBlock className="hp-line-70" />
        <div className="hp-skel-chips">
          <SkeletonBlock className="hp-chip" />
          <SkeletonBlock className="hp-chip" />
          <SkeletonBlock className="hp-chip" />
        </div>
      </div>
    </section>
    <HospitalDoctorCardSkeletonGrid count={4} />
  </main>
);

export default SkeletonBlock;