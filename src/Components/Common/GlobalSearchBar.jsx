import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";
import searchService from "../../Services/searchService";

const CATEGORY_CONFIG = {
  patients: { label: "Patients", icon: "bi-person-fill", color: "#0284c7", bg: "#e0f2fe" },
  doctors: { label: "Doctors", icon: "bi-heart-pulse-fill", color: "#2563eb", bg: "#dbeafe" },
  appointments: { label: "Appointments", icon: "bi-calendar2-check-fill", color: "#7c3aed", bg: "#ede9fe" },
  prescriptions: { label: "Prescriptions", icon: "bi-capsule", color: "#059669", bg: "#d1fae5" },
  medicalRecords: { label: "Medical Records", icon: "bi-file-earmark-medical-fill", color: "#d97706", bg: "#fef3c7" },
  bills: { label: "Bills", icon: "bi-receipt-cutoff", color: "#dc2626", bg: "#fee2e2" },
  medicines: { label: "Pharmacy", icon: "bi-capsule-pill", color: "#0d9488", bg: "#ccfbf1" },
};

const ROLE_PLACEHOLDERS = {
  admin: "Search patients, doctors, Rx, bills...",
  staff: "Search patients, doctors, Rx, bills...",
  doctor: "Search my patients, consultations, Rx...",
  patient: "Search doctors, appointments, Rx, bills...",
};

function getBadgeStyle(badge) {
  const s = String(badge || "").toLowerCase();
  if (["active", "approved", "paid", "available", "completed", "confirmed"].includes(s)) {
    return { bg: "#dcfce7", color: "#15803d" };
  }
  if (["pending", "pending_approval", "in_progress", "doctor_assigned", "room_assigned", "draft"].includes(s)) {
    return { bg: "#fef3c7", color: "#b45309" };
  }
  if (["rejected", "cancelled", "inactive", "out of stock", "not available"].includes(s)) {
    return { bg: "#fee2e2", color: "#b91c1c" };
  }
  return { bg: "#e2e8f0", color: "#475569" };
}

function GlobalSearchBar({ variant = "admin" }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [categories, setCategories] = useState({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const role = (user?.role || variant || "patient").toLowerCase();
  const placeholder = ROLE_PLACEHOLDERS[role] || "Search records...";

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search request with AbortController
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setCategories({});
      setLoading(false);
      setErrorMsg("");
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setErrorMsg("");

    const timer = setTimeout(async () => {
      try {
        const res = await searchService.globalSearch(trimmed, {
          limit: 5,
          signal: controller.signal,
          role,
        });
        if (res && res.success) {
          setResults(res.results || []);
          setCategories(res.categories || {});
          setIsOpen(true);
          setActiveIndex(-1);
        }
      } catch (err) {
        if (
          axios.isCancel(err) ||
          controller.signal.aborted ||
          err.name === "CanceledError" ||
          err.name === "AbortError" ||
          err.code === "ERR_CANCELED"
        ) {
          return;
        }
        console.error("Global search error:", err);
        setErrorMsg(err.response?.data?.message || "Unable to fetch search results.");
        setResults([]);
        setCategories({});
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 240);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, role]);

  const flatItems = useMemo(() => {
    const ordered = [];
    Object.keys(categories).forEach((catKey) => {
      const cat = categories[catKey];
      if (cat && Array.isArray(cat.items)) {
        cat.items.forEach((item) => ordered.push(item));
      }
    });
    return ordered.length > 0 ? ordered : results;
  }, [categories, results]);

  const handleSelectItem = (item) => {
    if (!item || !item.route) return;
    setIsOpen(false);
    setActiveIndex(-1);
    navigate(item.route);
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "Enter") && flatItems.length > 0) {
      setIsOpen(true);
      return;
    }

    if (e.key === "Escape") {
      setIsOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
      return;
    }

    if (!isOpen || flatItems.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && flatItems[activeIndex]) {
      e.preventDefault();
      handleSelectItem(flatItems[activeIndex]);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setCategories({});
    setIsOpen(false);
    setActiveIndex(-1);
    inputRef.current?.focus();
  };

  let runningFlatIdx = -1;

  return (
    <>
      <style>{`
        .global-search-container {
          position: relative;
          width: ${variant === "patient" ? "310px" : "290px"};
          max-width: 100%;
          min-width: 0;
        }

        .global-search-input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }

        .global-search-icon {
          position: absolute;
          left: 13px;
          top: 50%;
          transform: translateY(-50%);
          color: #94a3b8;
          font-size: 13px;
          pointer-events: none;
          transition: color 0.25s ease, transform 0.25s ease;
          z-index: 2;
        }

        .global-search-input-wrap:focus-within .global-search-icon {
          color: #1976d2;
          transform: translateY(-50%) scale(1.08);
        }

        .global-search-input {
          width: 100%;
          height: ${variant === "patient" ? "40px" : "38px"};
          padding: 0 34px 0 36px;
          border: 1px solid #dbe3ec;
          border-radius: 9px;
          outline: none;
          background: ${variant === "patient" ? "#ffffff" : "#f8fafc"};
          color: #263238;
          font-size: ${variant === "patient" ? "13.5px" : "12.5px"};
          transition: all 0.25s ease;
        }

        .global-search-input::placeholder {
          color: #94a3b8;
        }

        .global-search-input:hover {
          border-color: #bbdefb;
          background: #ffffff;
        }

        .global-search-input:focus {
          border-color: #1976d2;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.1);
        }

        .global-search-clear {
          position: absolute;
          right: 10px;
          top: 50%;
          transform: translateY(-50%);
          border: none;
          background: #e2e8f0;
          color: #475569;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          cursor: pointer;
          padding: 0;
          line-height: 1;
          transition: background 0.2s, color 0.2s;
        }

        .global-search-clear:hover {
          background: #cbd5e1;
          color: #0f172a;
        }

        .global-search-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          left: 0;
          width: 410px;
          max-width: calc(100vw - 32px);
          max-height: 440px;
          overflow-y: auto;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
          z-index: 1300;
          animation: gsDropdownFade 0.18s ease-out;
        }

        @keyframes gsDropdownFade {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .global-search-header {
          padding: 10px 14px;
          border-bottom: 1px solid #f1f5f9;
          background: #f8fafc;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 11px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          position: sticky;
          top: 0;
          z-index: 2;
        }

        .global-search-cat-title {
          padding: 8px 14px 4px;
          font-size: 11px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          display: flex;
          align-items: center;
          gap: 6px;
          background: #ffffff;
        }

        .global-search-item {
          padding: 9px 14px;
          display: flex;
          align-items: center;
          gap: 11px;
          cursor: pointer;
          border-bottom: 1px solid #f8fafc;
          transition: background 0.15s ease;
        }

        .global-search-item:hover,
        .global-search-item.active {
          background: #eff6ff;
        }

        .global-search-item-icon {
          width: 34px;
          height: 34px;
          border-radius: 9px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          flex-shrink: 0;
        }

        .global-search-item-body {
          flex: 1;
          min-width: 0;
        }

        .global-search-item-title {
          font-size: 13px;
          font-weight: 600;
          color: #1e293b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .global-search-item-sub {
          font-size: 11.5px;
          color: #64748b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          margin-top: 2px;
        }

        .global-search-badge {
          font-size: 10px;
          font-weight: 700;
          padding: 3px 8px;
          border-radius: 20px;
          text-transform: capitalize;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .global-search-empty {
          padding: 24px 16px;
          text-align: center;
          color: #94a3b8;
          font-size: 13px;
        }

        @media (max-width: 992px) {
          .global-search-container {
            width: 240px;
          }
        }

        @media (max-width: 768px) {
          .global-search-container {
            flex: 1 1 auto;
            width: auto;
            min-width: 0;
            max-width: 280px;
          }
        }

        @media (max-width: 560px) {
          .global-search-container {
            max-width: none;
          }
          .global-search-dropdown {
            position: fixed;
            top: 66px;
            left: 10px;
            right: 10px;
            width: auto;
            max-width: none;
            max-height: 70vh;
          }
          .global-search-input {
            padding: 0 28px 0 32px;
            font-size: 12.5px;
          }
          .global-search-icon {
            left: 10px;
          }
        }
      `}</style>

      <div className="global-search-container" ref={containerRef}>
        <div className="global-search-input-wrap">
          <i className="bi bi-search global-search-icon"></i>
          <input
            ref={inputRef}
            type="text"
            className="global-search-input"
            placeholder={placeholder}
            aria-label="Global search"
            value={query}
            onFocus={() => {
              if (query.trim()) setIsOpen(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim()) {
                setIsOpen(true);
              } else {
                setIsOpen(false);
              }
            }}
            onKeyDown={handleKeyDown}
          />
          {query && (
            <button
              type="button"
              className="global-search-clear"
              onClick={clearSearch}
              title="Clear search"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        {isOpen && query.trim() && (
          <div className="global-search-dropdown" role="listbox">
            <div className="global-search-header">
              <span>
                {loading
                  ? "Searching..."
                  : `${flatItems.length} result${flatItems.length === 1 ? "" : "s"} found`}
              </span>
              <span style={{ color: "#1976d2", fontSize: "10px" }}>
                {role.toUpperCase()} ACCESS
              </span>
            </div>

            {loading ? (
              <div className="global-search-empty">
                <i className="bi bi-arrow-repeat" style={{ marginRight: "6px" }}></i>
                Searching authorized records...
              </div>
            ) : errorMsg ? (
              <div className="global-search-empty" style={{ color: "#ef4444" }}>
                {errorMsg}
              </div>
            ) : flatItems.length === 0 ? (
              <div className="global-search-empty">
                <i className="bi bi-search" style={{ display: "block", fontSize: "20px", marginBottom: "6px", opacity: 0.5 }}></i>
                No matching records found for "{query.trim()}"
              </div>
            ) : (
              Object.keys(categories).map((catKey) => {
                const cat = categories[catKey];
                if (!cat || !cat.items || cat.items.length === 0) return null;
                const cfg = CATEGORY_CONFIG[catKey] || {
                  label: cat.label || catKey,
                  icon: "bi-file-text",
                  color: "#475569",
                  bg: "#f1f5f9",
                };

                return (
                  <div key={catKey}>
                    <div className="global-search-cat-title">
                      <i className={`bi ${cfg.icon}`} style={{ color: cfg.color }}></i>
                      <span>{cfg.label}</span>
                      <span style={{ color: "#94a3b8", fontWeight: 600 }}>({cat.items.length})</span>
                    </div>
                    {cat.items.map((item) => {
                      runningFlatIdx += 1;
                      const itemIdx = runningFlatIdx;
                      const isActive = itemIdx === activeIndex;
                      const badgeStyle = getBadgeStyle(item.badge);

                      return (
                        <div
                          key={`${catKey}-${item.id}`}
                          className={`global-search-item ${isActive ? "active" : ""}`}
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(itemIdx)}
                          onClick={() => handleSelectItem(item)}
                        >
                          <div
                            className="global-search-item-icon"
                            style={{ background: cfg.bg, color: cfg.color }}
                          >
                            <i className={`bi ${cfg.icon}`}></i>
                          </div>
                          <div className="global-search-item-body">
                            <div className="global-search-item-title">{item.title}</div>
                            {item.subtitle && (
                              <div className="global-search-item-sub">{item.subtitle}</div>
                            )}
                          </div>
                          {item.badge && (
                            <span
                              className="global-search-badge"
                              style={{ background: badgeStyle.bg, color: badgeStyle.color }}
                            >
                              {String(item.badge).replace(/_/g, " ")}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default GlobalSearchBar;
