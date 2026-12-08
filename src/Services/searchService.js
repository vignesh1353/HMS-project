import api from './api';

const CATEGORY_KEYWORDS = {
  patients: /^(patient|patients|my profile|profile)$/i,
  doctors: /^(doctor|doctors|dr\.?|physician|physicians|specialist|specialists)$/i,
  appointments: /^(appointment|appointments|consultation|consultations|booking|bookings|visit|visits)$/i,
  prescriptions: /^(prescription|prescriptions|rx|medication|medications)$/i,
  medicalRecords: /^(medical\s*record|medical\s*records|record|records|report|reports|clinical\s*report|clinical\s*reports)$/i,
  bills: /^(bill|bills|billing|invoice|invoices|payment|payments)$/i,
  medicines: /^(medicine|medicines|pharmacy|tablet|tablets|drug|drugs)$/i,
};

const matchesTokens = (values, rawQuery, categoryKey) => {
  if (CATEGORY_KEYWORDS[categoryKey]?.test(rawQuery.trim())) {
    return true;
  }
  const tokens = rawQuery
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const haystack = values
    .filter((v) => v !== undefined && v !== null)
    .map((v) => String(v).toLowerCase())
    .join(' ');
  return tokens.every((token) => haystack.includes(token));
};

const fallbackSearch = async (query, role, limit, signal) => {
  const normalizedRole = (role || 'patient').toLowerCase();
  const categories = {};
  const results = [];

  const pushItems = (key, label, items) => {
    if (!items.length) return;
    categories[key] = { key, label, items };
    results.push(...items);
  };

  const safeGet = async (url) => {
    try {
      const res = await api.get(url, { signal });
      return res.data?.data || [];
    } catch (e) {
      if (e.name === 'CanceledError' || e.name === 'AbortError' || e.code === 'ERR_CANCELED') {
        throw e;
      }
      return [];
    }
  };

  if (normalizedRole === 'admin' || normalizedRole === 'staff') {
    const [patients, doctors, appointments, prescriptions, reports, bills] = await Promise.all([
      safeGet('/patients'),
      safeGet('/doctors'),
      safeGet('/appointments'),
      safeGet('/prescriptions'),
      safeGet('/medical-reports'),
      safeGet('/billing'),
    ]);

    pushItems(
      'patients',
      'Patients',
      patients
        .filter((p) => matchesTokens([p.name, p.patientId, p.phone, p.email, p.department, p.city], query, 'patients'))
        .slice(0, limit)
        .map((p) => ({
          id: p._id,
          category: 'patients',
          categoryLabel: 'Patient',
          title: p.name,
          subtitle: [p.patientId, p.department, p.phone].filter(Boolean).join(' • '),
          badge: p.status || 'Active',
          route: `/patients?search=${encodeURIComponent(p.patientId || p.name)}`,
        }))
    );

    pushItems(
      'doctors',
      'Doctors',
      doctors
        .filter((d) => matchesTokens([d.name, d.doctorId, d.specialization, d.department, d.phone], query, 'doctors'))
        .slice(0, limit)
        .map((d) => ({
          id: d._id,
          category: 'doctors',
          categoryLabel: 'Doctor',
          title: d.name,
          subtitle: [d.doctorId, d.specialization || d.department, d.phone].filter(Boolean).join(' • '),
          badge: d.status || 'Available',
          route: `/doctors?search=${encodeURIComponent(d.name || d.doctorId)}`,
        }))
    );

    pushItems(
      'appointments',
      'Appointments',
      appointments
        .filter((a) => matchesTokens([a.appointmentId, a.patientName, a.doctorName, a.department, a.status, a.date], query, 'appointments'))
        .slice(0, limit)
        .map((a) => ({
          id: a._id,
          category: 'appointments',
          categoryLabel: 'Appointment',
          title: `${a.appointmentId} — ${a.patientName}`,
          subtitle: [a.doctorName, a.department, a.date, a.time].filter(Boolean).join(' • '),
          badge: a.status,
          route: `/manageappointments?search=${encodeURIComponent(a.appointmentId || a.patientName)}`,
        }))
    );

    pushItems(
      'prescriptions',
      'Prescriptions',
      prescriptions
        .filter((rx) => matchesTokens([rx.prescriptionNo, rx.patientName, rx.doctor, rx.department, rx.diagnosis], query, 'prescriptions'))
        .slice(0, limit)
        .map((rx) => ({
          id: rx._id,
          category: 'prescriptions',
          categoryLabel: 'Prescription',
          title: `${rx.prescriptionNo} — ${rx.patientName || 'Patient'}`,
          subtitle: [rx.doctor, rx.diagnosis, rx.date].filter(Boolean).join(' • '),
          badge: rx.approvalStatus || rx.status || 'Active',
          route: `/prescriptions?search=${encodeURIComponent(rx.prescriptionNo || rx.patientName)}`,
        }))
    );

    pushItems(
      'medicalRecords',
      'Medical Records',
      reports
        .filter((r) => matchesTokens([r.reportId, r.diagnosis, r.patient?.name, r.doctor?.name], query, 'medicalRecords'))
        .slice(0, limit)
        .map((r) => ({
          id: r._id,
          category: 'medicalRecords',
          categoryLabel: 'Medical Report',
          title: `${r.reportId} — ${r.patient?.name || 'Patient'}`,
          subtitle: [r.diagnosis, r.doctor?.name, r.visitDate].filter(Boolean).join(' • '),
          badge: r.status || 'draft',
          route: `/reports?search=${encodeURIComponent(r.reportId || r.patient?.name || r.diagnosis)}`,
        }))
    );

    pushItems(
      'bills',
      'Bills',
      bills
        .filter((b) => matchesTokens([b.billNumber, b.patientName, b.patientId, b.doctor, b.paymentStatus], query, 'bills'))
        .slice(0, limit)
        .map((b) => ({
          id: b._id,
          category: 'bills',
          categoryLabel: 'Bill',
          title: `${b.billNumber} — ${b.patientName}`,
          subtitle: [`₹${b.totalAmount || 0}`, b.doctor, b.billDate].filter(Boolean).join(' • '),
          badge: b.paymentStatus || 'Pending',
          route: `/billing?search=${encodeURIComponent(b.billNumber || b.patientName)}`,
        }))
    );
  } else if (normalizedRole === 'doctor') {
    const [appointments, prescriptions, reports] = await Promise.all([
      safeGet('/appointments'),
      safeGet('/prescriptions'),
      safeGet('/medical-reports'),
    ]);

    pushItems(
      'appointments',
      'Appointments',
      appointments
        .filter((a) => matchesTokens([a.appointmentId, a.patientName, a.department, a.status, a.roomNumber, a.date], query, 'appointments'))
        .slice(0, limit)
        .map((a) => ({
          id: a._id,
          category: 'appointments',
          categoryLabel: 'Consultation',
          title: `${a.appointmentId} — ${a.patientName}`,
          subtitle: [a.department, a.date, a.time].filter(Boolean).join(' • '),
          badge: a.status,
          route: `/doctor/appointments?search=${encodeURIComponent(a.appointmentId || a.patientName)}`,
        }))
    );

    pushItems(
      'prescriptions',
      'Prescriptions',
      prescriptions
        .filter((rx) => matchesTokens([rx.prescriptionNo, rx.patientName, rx.diagnosis, rx.department], query, 'prescriptions'))
        .slice(0, limit)
        .map((rx) => ({
          id: rx._id,
          category: 'prescriptions',
          categoryLabel: 'Prescription',
          title: `${rx.prescriptionNo} — ${rx.patientName || 'Patient'}`,
          subtitle: [rx.diagnosis, rx.department, rx.date].filter(Boolean).join(' • '),
          badge: rx.approvalStatus || rx.status || 'Active',
          route: `/doctor/prescriptions?search=${encodeURIComponent(rx.prescriptionNo || rx.patientName)}`,
        }))
    );

    pushItems(
      'medicalRecords',
      'Medical Records',
      reports
        .filter((r) => matchesTokens([r.reportId, r.diagnosis, r.patient?.name], query, 'medicalRecords'))
        .slice(0, limit)
        .map((r) => ({
          id: r._id,
          category: 'medicalRecords',
          categoryLabel: 'Clinical Report',
          title: `${r.reportId} — ${r.patient?.name || 'Patient'}`,
          subtitle: [r.diagnosis, r.visitDate].filter(Boolean).join(' • '),
          badge: r.status || 'draft',
          route: `/doctor/reports?search=${encodeURIComponent(r.reportId || r.patient?.name || r.diagnosis)}`,
        }))
    );
  } else {
    const [doctors, appointments, prescriptions, reports, bills] = await Promise.all([
      safeGet('/doctors'),
      safeGet('/appointments'),
      safeGet('/prescriptions'),
      safeGet('/medical-reports'),
      safeGet('/billing'),
    ]);

    pushItems(
      'doctors',
      'Doctors',
      doctors
        .filter((d) => matchesTokens([d.name, d.doctorId, d.specialization, d.department, d.qualification], query, 'doctors'))
        .slice(0, limit)
        .map((d) => ({
          id: d._id,
          category: 'doctors',
          categoryLabel: 'Doctor',
          title: d.name,
          subtitle: [d.specialization || d.department, d.qualification, d.timing].filter(Boolean).join(' • '),
          badge: d.status || 'Available',
          route: `/clintDoctors?search=${encodeURIComponent(d.name)}`,
        }))
    );

    pushItems(
      'appointments',
      'Appointments',
      appointments
        .filter((a) => matchesTokens([a.appointmentId, a.doctorName, a.department, a.status, a.date], query, 'appointments'))
        .slice(0, limit)
        .map((a) => ({
          id: a._id,
          category: 'appointments',
          categoryLabel: 'My Appointment',
          title: `${a.appointmentId} — ${a.doctorName}`,
          subtitle: [a.department, a.date, a.time].filter(Boolean).join(' • '),
          badge: a.status,
          route: `/myAppointments?select=${encodeURIComponent(a._id)}`,
        }))
    );

    pushItems(
      'prescriptions',
      'Prescriptions',
      prescriptions
        .filter((rx) => matchesTokens([rx.prescriptionNo, rx.doctor, rx.department, rx.diagnosis], query, 'prescriptions'))
        .slice(0, limit)
        .map((rx) => ({
          id: rx._id,
          category: 'prescriptions',
          categoryLabel: 'Prescription',
          title: `${rx.prescriptionNo} — ${rx.diagnosis}`,
          subtitle: [rx.doctor, rx.department, rx.date].filter(Boolean).join(' • '),
          badge: rx.approvalStatus || rx.status || 'Active',
          route: `/prescription?search=${encodeURIComponent(rx.prescriptionNo || rx.doctor)}`,
        }))
    );

    pushItems(
      'medicalRecords',
      'Medical Records',
      reports
        .filter((r) => r.status !== 'draft' && matchesTokens([r.reportId, r.diagnosis, r.doctor?.name], query, 'medicalRecords'))
        .slice(0, limit)
        .map((r) => ({
          id: r._id,
          category: 'medicalRecords',
          categoryLabel: 'Medical Report',
          title: `${r.reportId} — ${r.diagnosis}`,
          subtitle: [r.doctor?.name, r.visitDate].filter(Boolean).join(' • '),
          badge: r.status || 'Approved',
          route: `/reports/client?search=${encodeURIComponent(r.reportId || r.diagnosis)}`,
        }))
    );

    pushItems(
      'bills',
      'Bills',
      bills
        .filter((b) => matchesTokens([b.billNumber, b.doctor, b.department, b.paymentStatus], query, 'bills'))
        .slice(0, limit)
        .map((b) => ({
          id: b._id,
          category: 'bills',
          categoryLabel: 'My Bill',
          title: `${b.billNumber} — ₹${b.totalAmount || 0}`,
          subtitle: [b.doctor, b.department, b.billDate].filter(Boolean).join(' • '),
          badge: b.paymentStatus || 'Pending',
          route: `/myBilling?search=${encodeURIComponent(b.billNumber || b.doctor)}`,
        }))
    );
  }

  return {
    success: true,
    query,
    role: normalizedRole,
    total: results.length,
    categories,
    results,
  };
};

export const searchService = {
  globalSearch: async (query, { limit = 5, signal, role } = {}) => {
    try {
      const response = await api.get('/search', {
        params: { q: query, limit },
        signal,
      });
      return response.data;
    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        throw err;
      }
      if (err.response?.status === 404) {
        return await fallbackSearch(query, role, limit, signal);
      }
      throw err;
    }
  },
};

export default searchService;
