import React, { useState, useRef, useEffect } from "react";

const getDisplayName = (name = "") =>
  name.startsWith("Dr.") ? name : `Dr. ${name}`;

const normalizeDoctorName = (name = "") =>
  name.replace(/^Dr\.?\s*/i, "").trim().toLowerCase();

function DoctorSelectDropdown({
  value,
  onChange,
  doctorsList = [],
  fallbackDoctors = [],
  placeholder = "Select Doctor",
  showSpecialization = true,
  isInvalid = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const options =
    doctorsList.length > 0
      ? doctorsList.map((doc) => ({
          key: doc._id || doc.id || doc.doctorId || doc.name,
          value: getDisplayName(doc.name),
          displayName: getDisplayName(doc.name),
          spec: showSpecialization ? doc.specialization || doc.department : "",
          status: doc.status || "Available",
          raw: doc,
        }))
      : fallbackDoctors.map((name) => ({
          key: name,
          value: name,
          displayName: name,
          spec: "",
          status: "Available",
          raw: null,
        }));

  const selectedOption = options.find(
    (opt) =>
      opt.value === value ||
      normalizeDoctorName(opt.value) === normalizeDoctorName(value)
  );

  const selectedUnavailable =
    selectedOption &&
    selectedOption.status &&
    selectedOption.status.toLowerCase() !== "available";

  return (
    <div
      ref={containerRef}
      style={{ position: "relative", width: "100%" }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        style={{
          width: "100%",
          minHeight: "40px",
          padding: "7px 12px",
          border: `1px solid ${
            isOpen ? "#1976d2" : isInvalid ? "#dc2626" : "#d5dde7"
          }`,
          boxShadow: isOpen ? "0 0 0 3px #e3f2fd" : "none",
          borderRadius: "8px",
          background: "#ffffff",
          color: selectedOption ? "#334155" : "#64748b",
          fontSize: "13px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          cursor: "pointer",
          textAlign: "left",
          transition: "border-color 0.2s ease, box-shadow 0.2s ease",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "6px",
            overflow: "hidden",
          }}
        >
          {selectedOption ? (
            <>
              <span>
                {selectedOption.displayName}
                {selectedOption.spec ? ` (${selectedOption.spec})` : ""}
              </span>
              {selectedUnavailable && (
                <span
                  style={{
                    color: "#dc2626",
                    fontWeight: "600",
                  }}
                >
                  — {selectedOption.status}
                </span>
              )}
            </>
          ) : (
            <span>{placeholder}</span>
          )}
        </span>

        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#475569"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            flexShrink: 0,
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 0.15s ease",
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            zIndex: 80,
            maxHeight: "220px",
            overflowY: "auto",
            background: "#ffffff",
            border: "1px solid #cbd5e1",
            borderRadius: "8px",
            boxShadow: "0 10px 25px rgba(15, 23, 42, 0.14)",
            padding: "4px 0",
          }}
        >
          <div
            role="option"
            aria-selected={!value}
            onClick={() => {
              onChange("", null);
              setIsOpen(false);
            }}
            style={{
              padding: "8px 12px",
              fontSize: "13px",
              color: "#64748b",
              cursor: "pointer",
              background: !value ? "#eff6ff" : "transparent",
            }}
          >
            {placeholder}
          </div>

          {options.map((opt) => {
            const isSelected =
              selectedOption && selectedOption.key === opt.key;
            const isUnavailable =
              opt.status && opt.status.toLowerCase() !== "available";

            return (
              <div
                key={opt.key}
                role="option"
                aria-selected={Boolean(isSelected)}
                onClick={() => {
                  onChange(opt.value, opt.raw);
                  setIsOpen(false);
                }}
                style={{
                  padding: "8px 12px",
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  background: isSelected
                    ? isUnavailable
                      ? "#fee2e2"
                      : "#1976d2"
                    : isUnavailable
                    ? "#fff5f5"
                    : "#ffffff",
                  color: isSelected
                    ? isUnavailable
                      ? "#b91c1c"
                      : "#ffffff"
                    : isUnavailable
                    ? "#dc2626"
                    : "#1e293b",
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.background = isUnavailable
                      ? "#fee2e2"
                      : "#eff6ff";
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.background = isUnavailable
                      ? "#fff5f5"
                      : "#ffffff";
                  }
                }}
              >
                <span style={{ fontWeight: isUnavailable ? "500" : "400", minWidth: 0, overflowWrap: "anywhere", lineHeight: "1.35" }}>
                  {opt.displayName}
                  {opt.spec ? ` (${opt.spec})` : ""}
                </span>

                {isUnavailable && (
                  <span
                    style={{
                      color: "#dc2626",
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      borderRadius: "999px",
                      padding: "2px 8px",
                      fontSize: "11.5px",
                      fontWeight: "700",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {opt.status}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default DoctorSelectDropdown;
