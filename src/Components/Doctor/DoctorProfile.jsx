import React, { useState, useEffect } from "react";
import doctorService from "../../Services/doctorService";
import { useAuth } from "../../context/AuthContext";

function DoctorProfile() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [toast, setToast] = useState(null);

  const [profile, setProfile] = useState({
    doctorId: "DOC-1001",
    name: user?.name || "Doctor",
    age: "",
    email: user?.email || "",
    phone: user?.phone || "",
    specialization: "General Medicine",
    department: "General Medicine",
    qualification: "MBBS, MD",
    experience: "5 Years",
    availability: "Mon - Fri",
    timing: "10:00 AM - 2:00 PM",
    consultationFee: 500,
    status: "Available",
    patients: 0,
  });

  const [formData, setFormData] = useState({
    name: "",
    age: "",
    phone: "",
    specialization: "",
    department: "",
    qualification: "",
    experience: "",
    availability: "",
    timing: "",
    consultationFee: 500,
    status: "Available",
  });

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await doctorService.getMyProfile();
      if (res && res.data) {
        setProfile({
          ...res.data,
          age: res.data.age !== undefined && res.data.age !== null ? res.data.age : "",
        });
      }
    } catch (err) {
      console.error("Error fetching doctor profile:", err);
      showToast(err.response?.data?.message || "Failed to load profile.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const openEditModal = () => {
    setFormData({
      name: profile.name || "",
      age: profile.age !== undefined && profile.age !== null ? profile.age : "",
      phone: profile.phone || "",
      specialization: profile.specialization || "",
      department: profile.department || profile.specialization || "",
      qualification: profile.qualification || "",
      experience: String(profile.experience || "").replace(/\s*Years?/i, "").trim(),
      availability: profile.availability || "",
      timing: profile.timing || "",
      consultationFee: profile.consultationFee !== undefined ? profile.consultationFee : 500,
      status: profile.status || "Available",
    });
    setShowEdit(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim() || !formData.qualification.trim()) {
      showToast("Name, phone, and education/qualification are required.", "error");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        name: formData.name.trim(),
        age: formData.age !== "" && formData.age !== null ? Number(formData.age) : "",
        phone: formData.phone.trim(),
        specialization: formData.specialization.trim() || "General Medicine",
        department: formData.department.trim() || formData.specialization.trim() || "General Medicine",
        qualification: formData.qualification.trim(),
        experience: formData.experience !== "" ? String(formData.experience).trim() : "0",
        availability: formData.availability.trim() || "Mon - Fri",
        timing: formData.timing.trim() || "10:00 AM - 2:00 PM",
        consultationFee: formData.consultationFee !== "" ? Number(formData.consultationFee) : 500,
        status: formData.status || "Available",
      };

      const res = await doctorService.updateMyProfile(payload);
      if (res && res.data) {
        setProfile({
          ...res.data,
          age: res.data.age !== undefined && res.data.age !== null ? res.data.age : "",
        });
        updateUser({
          name: res.data.name,
          phone: res.data.phone,
          doctorProfile: res.data._id,
        });
      }
      setShowEdit(false);
      showToast("Profile updated! Changes are now live across Admin and Patient views.");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name) => {
    const clean = String(name || "DR").replace(/^Dr\.?\s+/i, "").trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "DR";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  return (
    <>
      <style>{`
        * {
          box-sizing: border-box;
        }

        .doctor-profile-page {
          min-height: calc(100vh - 70px);
          margin-top: 70px;
          margin-left: 240px;
          width: calc(100% - 240px);
          padding: 30px;
          background: #f4f7fb;
          animation: docProfileFade 0.4s ease-out;
        }

        @keyframes docProfileFade {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .dp-toast {
          position: fixed;
          top: 86px;
          right: 24px;
          z-index: 9999;
          padding: 12px 20px;
          border-radius: 10px;
          color: #ffffff;
          font-size: 13px;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
          box-shadow: 0 10px 25px rgba(15, 23, 42, 0.16);
        }

        .dp-intro {
          background: #e3f2fd;
          border: 1px solid #bbdefb;
          border-radius: 15px;
          padding: 22px 26px;
          margin-bottom: 24px;
        }

        .dp-intro h1 {
          margin: 0;
          color: #1976d2;
          font-size: 27px;
          font-weight: 700;
        }

        .dp-intro p {
          margin: 7px 0 0;
          color: #475569;
          font-size: 14px;
        }

        .dp-top-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 24px 28px;
          margin-bottom: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
          box-shadow: 0 4px 16px rgba(25, 118, 210, 0.05);
        }

        .dp-main {
          display: flex;
          align-items: center;
          gap: 18px;
          min-width: 0;
        }

        .dp-avatar {
          width: 78px;
          height: 78px;
          border-radius: 50%;
          background: linear-gradient(135deg, #1976d2, #0284c7);
          color: #ffffff;
          font-size: 26px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 6px 18px rgba(25, 118, 210, 0.25);
        }

        .dp-name h2 {
          margin: 0;
          font-size: 22px;
          color: #0f172a;
        }

        .dp-name p {
          margin: 5px 0 8px;
          font-size: 13px;
          color: #64748b;
        }

        .dp-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }

        .dp-edit-btn {
          background: #1976d2;
          color: #ffffff;
          border: none;
          border-radius: 10px;
          padding: 11px 22px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          transition: background 0.2s, transform 0.2s;
        }

        .dp-edit-btn:hover {
          background: #1565c0;
          transform: translateY(-1px);
        }

        .dp-info-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .dp-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 15px;
          padding: 22px 24px;
          box-shadow: 0 3px 12px rgba(15, 23, 42, 0.04);
        }

        .dp-card h3 {
          margin: 0 0 16px;
          font-size: 16px;
          color: #1976d2;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
          padding-bottom: 10px;
          border-bottom: 1px solid #f1f5f9;
        }

        .dp-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          padding: 10px 0;
          border-bottom: 1px solid #f8fafc;
          font-size: 13.5px;
        }

        .dp-row:last-child {
          border-bottom: none;
        }

        .dp-row-label {
          color: #64748b;
          font-weight: 500;
        }

        .dp-row-value {
          color: #0f172a;
          font-weight: 600;
          text-align: right;
          word-break: break-word;
        }

        .dp-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.45);
          backdrop-filter: blur(2px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          z-index: 1400;
        }

        .dp-modal {
          width: 640px;
          max-width: 100%;
          max-height: 90vh;
          overflow-y: auto;
          background: #ffffff;
          border-radius: 16px;
          box-shadow: 0 24px 60px rgba(15, 23, 42, 0.22);
          padding: 24px;
        }

        .dp-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 14px;
          margin-bottom: 18px;
          border-bottom: 1px solid #e2e8f0;
        }

        .dp-modal-header h2 {
          margin: 0;
          font-size: 19px;
          color: #0f172a;
        }

        .dp-close-btn {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          color: #475569;
          font-size: 18px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .dp-form-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 14px;
        }

        .dp-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .dp-field.full {
          grid-column: span 2;
        }

        .dp-field label {
          font-size: 12.5px;
          font-weight: 600;
          color: #475569;
        }

        .dp-field input,
        .dp-field select {
          width: 100%;
          height: 40px;
          padding: 0 12px;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          font-size: 13.5px;
          color: #0f172a;
          background: #ffffff;
          outline: none;
        }

        .dp-field input:focus,
        .dp-field select:focus {
          border-color: #1976d2;
          box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.1);
        }

        .dp-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 22px;
          padding-top: 16px;
          border-top: 1px solid #f1f5f9;
        }

        .dp-btn-cancel {
          padding: 10px 18px;
          border-radius: 8px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #475569;
          font-weight: 600;
          font-size: 13.5px;
          cursor: pointer;
        }

        .dp-btn-save {
          padding: 10px 22px;
          border-radius: 8px;
          border: none;
          background: #1976d2;
          color: #ffffff;
          font-weight: 600;
          font-size: 13.5px;
          cursor: pointer;
        }

        @media (max-width: 992px) {
          .doctor-profile-page {
            margin-left: 76px;
            width: calc(100% - 76px);
            padding: 22px 20px;
          }
          .dp-info-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 768px) {
          .doctor-profile-page {
            margin-left: 0;
            width: 100%;
            padding: 18px 14px;
          }
          .dp-top-card {
            padding: 20px;
            flex-direction: column;
            align-items: flex-start;
          }
          .dp-edit-btn {
            width: 100%;
            justify-content: center;
          }
        }

        @media (max-width: 600px) {
          .dp-form-grid {
            grid-template-columns: 1fr;
          }
          .dp-field.full {
            grid-column: span 1;
          }
          .dp-modal-actions {
            flex-direction: column-reverse;
          }
          .dp-btn-cancel,
          .dp-btn-save {
            width: 100%;
          }
        }
      `}</style>

      {toast && (
        <div
          className="dp-toast"
          style={{ background: toast.type === "error" ? "#ef4444" : "#10b981" }}
        >
          <i className={`bi ${toast.type === "error" ? "bi-exclamation-circle" : "bi-check-circle"}`}></i>
          <span>{toast.message}</span>
        </div>
      )}

      <div className="doctor-profile-page">
        <div className="dp-intro">
          <h1>Doctor Profile</h1>
          <p>
            Manage your professional credentials, age, experience, education, and schedule visible to Administration & Patients
          </p>
        </div>

        {loading ? (
          <div className="dp-card" style={{ textAlign: "center", padding: "50px" }}>
            Loading your clinical profile...
          </div>
        ) : (
          <>
            <div className="dp-top-card">
              <div className="dp-main">
                <div className="dp-avatar">{getInitials(profile.name)}</div>
                <div className="dp-name">
                  <h2>{profile.name}</h2>
                  <p>
                    Doctor ID: <strong>{profile.doctorId}</strong> &bull; {profile.specialization}
                  </p>
                  <span
                    className="dp-badge"
                    style={{
                      background: profile.status === "Available" ? "#dcfce7" : "#fee2e2",
                      color: profile.status === "Available" ? "#15803d" : "#dc2626",
                    }}
                  >
                    ● {profile.status || "Available"}
                  </span>
                </div>
              </div>

              <button type="button" className="dp-edit-btn" onClick={openEditModal}>
                <i className="bi bi-pencil-square"></i> Edit Profile
              </button>
            </div>

            <div className="dp-info-grid">
              <div className="dp-card">
                <h3>
                  <i className="bi bi-person-badge"></i> Personal &amp; Academic Details
                </h3>
                <div className="dp-row">
                  <span className="dp-row-label">Full Name</span>
                  <span className="dp-row-value">{profile.name}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Age</span>
                  <span className="dp-row-value">
                    {profile.age ? `${profile.age} Years` : "Not specified"}
                  </span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Education / Qualification</span>
                  <span className="dp-row-value">{profile.qualification || "MBBS, MD"}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Experience</span>
                  <span className="dp-row-value">{profile.experience || "5 Years"}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Specialization</span>
                  <span className="dp-row-value">{profile.specialization || "General Medicine"}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Department</span>
                  <span className="dp-row-value">{profile.department || profile.specialization || "General Medicine"}</span>
                </div>
              </div>

              <div className="dp-card">
                <h3>
                  <i className="bi bi-calendar2-week"></i> Contact &amp; Consultation Schedule
                </h3>
                <div className="dp-row">
                  <span className="dp-row-label">Doctor ID</span>
                  <span className="dp-row-value">{profile.doctorId}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Email</span>
                  <span className="dp-row-value">{profile.email}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Phone Number</span>
                  <span className="dp-row-value">{profile.phone || "—"}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Available Days</span>
                  <span className="dp-row-value">{profile.availability || "Mon - Fri"}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Consultation Timing</span>
                  <span className="dp-row-value">{profile.timing || "10:00 AM - 2:00 PM"}</span>
                </div>
                <div className="dp-row">
                  <span className="dp-row-label">Consultation Fee</span>
                  <span className="dp-row-value">₹{profile.consultationFee ?? 500}</span>
                </div>
              </div>
            </div>
          </>
        )}

        {showEdit && (
          <div className="dp-modal-overlay" onClick={() => setShowEdit(false)}>
            <div className="dp-modal" onClick={(e) => e.stopPropagation()}>
              <div className="dp-modal-header">
                <h2>Edit Doctor Profile</h2>
                <button
                  type="button"
                  className="dp-close-btn"
                  onClick={() => setShowEdit(false)}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleSave}>
                <div className="dp-form-grid">
                  <div className="dp-field">
                    <label>Full Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Dr. Rajesh Kumar"
                      required
                    />
                  </div>

                  <div className="dp-field">
                    <label>Age (Years)</label>
                    <input
                      type="number"
                      name="age"
                      min="18"
                      max="100"
                      value={formData.age}
                      onChange={handleChange}
                      placeholder="e.g. 38"
                    />
                  </div>

                  <div className="dp-field">
                    <label>Experience (Years) *</label>
                    <input
                      type="text"
                      name="experience"
                      value={formData.experience}
                      onChange={handleChange}
                      placeholder="e.g. 10 or 10 Years"
                      required
                    />
                  </div>

                  <div className="dp-field">
                    <label>Education / Qualification *</label>
                    <input
                      type="text"
                      name="qualification"
                      value={formData.qualification}
                      onChange={handleChange}
                      placeholder="e.g. MBBS, MD (Cardiology)"
                      required
                    />
                  </div>

                  <div className="dp-field">
                    <label>Specialization</label>
                    <input
                      type="text"
                      name="specialization"
                      value={formData.specialization}
                      onChange={handleChange}
                      placeholder="e.g. Cardiology"
                    />
                  </div>

                  <div className="dp-field">
                    <label>Department</label>
                    <input
                      type="text"
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      placeholder="e.g. Cardiology"
                    />
                  </div>

                  <div className="dp-field">
                    <label>Phone Number *</label>
                    <input
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Phone number"
                      required
                    />
                  </div>

                  <div className="dp-field">
                    <label>Consultation Fee (₹)</label>
                    <input
                      type="number"
                      name="consultationFee"
                      min="0"
                      value={formData.consultationFee}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="dp-field">
                    <label>Available Days</label>
                    <input
                      type="text"
                      name="availability"
                      value={formData.availability}
                      onChange={handleChange}
                      placeholder="e.g. Mon - Fri"
                    />
                  </div>

                  <div className="dp-field">
                    <label>Consultation Timing</label>
                    <input
                      type="text"
                      name="timing"
                      value={formData.timing}
                      onChange={handleChange}
                      placeholder="e.g. 10:00 AM - 2:00 PM"
                    />
                  </div>

                  <div className="dp-field full">
                    <label>Availability Status</label>
                    <select name="status" value={formData.status} onChange={handleChange}>
                      <option value="Available">Available</option>
                      <option value="Busy">Busy</option>
                      <option value="On Leave">On Leave</option>
                      <option value="Not Available">Not Available</option>
                    </select>
                  </div>
                </div>

                <div className="dp-modal-actions">
                  <button
                    type="button"
                    className="dp-btn-cancel"
                    onClick={() => setShowEdit(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="dp-btn-save" disabled={saving}>
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

export default DoctorProfile;
