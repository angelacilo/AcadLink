import React, { useEffect, useMemo, useState } from 'react';

export default function EditStudent({ record, onBack, onSuccess }) {
  const [formData, setFormData] = useState({
    studentId: record?.student_id != null ? String(record.student_id) : '',
    firstName: record?.first_name || '',
    middleName: record?.middle_name || '',
    lastName: record?.last_name || '',
    suffix: record?.suffix || '',
    sex: record?.sex || '',
    email: record?.email_address || '',
    phoneNumber: record?.phone_number || '',
    dateOfBirth: record?.date_of_birth || '',
    address: record?.address || '',
    departmentId: null,
    departmentName: record?.department_name || '',
    courseId: null,
    courseName: record?.course_name || '',
    academicYearId: null,
    status: record?.status ? (String(record.status).charAt(0).toUpperCase() + String(record.status).slice(1)) : '',
    yearLevel: record?.year_level || ''
  });
  const [deptOptions, setDeptOptions] = useState([]); // [{id,name}]
  const [courseOptions, setCourseOptions] = useState([]); // [{id,name,departmentId,departmentName}]
  const [yearOptions, setYearOptions] = useState([]); // [{id,name}]
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Filter course options by selected department (ID or Name)
  const filteredCourseOptions = useMemo(() => {
    const depId = formData.departmentId;
    const depName = (formData.departmentName || '').trim().toLowerCase();
    if (!depId && !depName) return courseOptions;
  const depNameById = (deptOptions.find(d => d.id === depId)?.name || '').trim().toLowerCase();
    const targetName = (depId ? depNameById : depName);
    return courseOptions.filter(o => {
      const byId = (o.departmentId != null && depId != null && o.departmentId === depId);
      const byName = ((o.departmentName || '').trim().toLowerCase() === targetName);
      return byId || byName;
    });
  }, [formData.departmentId, formData.departmentName, courseOptions, deptOptions]);

  const pickDepartmentNames = (list) => {
    const norm = (s) => String(s||'')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/\bprograms\b/g, 'program')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+and\s+/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const map = new Map();
    for (const d of (Array.isArray(list) ? list : [])) {
      if (!d || d.archived || d.archived_at) continue;
      const raw = (d.name || d.department_name || d.code || '').toString();
      const label = raw.trim().replace(/\s+/g, ' ');
      if (!label) continue;
      const key = norm(label);
      if (!map.has(key)) map.set(key, label);
    }
    return Array.from(map.values());
  };
  const pickCourseNames = (list) => {
    const norm = (s) => String(s||'')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/\bprograms\b/g, 'program')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+and\s+/g, ' ')
      .replace(/\s+/g, ' ').trim();
    const map = new Map();
    for (const c of (Array.isArray(list) ? list : [])) {
      if (!c || c.archived || c.archived_at) continue;
      const raw = (c.name || c.course_name || c.code || '').toString();
      const label = raw.trim().replace(/\s+/g, ' ');
      if (!label) continue;
      const key = norm(label);
      if (!map.has(key)) map.set(key, label);
    }
    return Array.from(map.values());
  };

  // Load option lists from Settings only: Departments, Courses, Academic Years
  useEffect(() => {
    try {
      // Departments
  const savedD = JSON.parse(localStorage.getItem('settings_departments') || '[]');
  const dOptsRaw = (Array.isArray(savedD) ? savedD : []).filter(d => d && !(d.archived || d.archived_at)).map((d, idx) => ({ id: d.id ?? d.department_id ?? (idx+1), name: d.name ?? d.department_name ?? d.code ?? '' })).filter(o => o.name);
      const dMap = new Map();
      for (const o of dOptsRaw) { const k = o.name.trim().toLowerCase().replace(/\s+/g,' '); if (!dMap.has(k)) dMap.set(k, o); }
      const dOpts = Array.from(dMap.values());
      setDeptOptions(dOpts.length ? dOpts : [{ id: 1, name: 'Computer Studies Program' }]);

      // Courses
  const savedC = JSON.parse(localStorage.getItem('settings_courses') || '[]');
  const cOptsRaw = (Array.isArray(savedC) ? savedC : []).filter(c => c && !(c.archived || c.archived_at)).map((c, idx) => ({ id: c.id ?? c.course_id ?? (idx+1), name: c.name ?? c.course_name ?? c.code ?? '', departmentId: c.department_id ?? null, departmentName: c.department ?? c.department_name ?? ''})).filter(o => o.name);
      const cMap = new Map();
      for (const o of cOptsRaw) { const k = o.name.trim().toLowerCase().replace(/\s+/g,' '); if (!cMap.has(k)) cMap.set(k, o); }
      const cOpts = Array.from(cMap.values());
      setCourseOptions(cOpts.length ? cOpts : [{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program' }]);

      // Academic Years
  const savedA = JSON.parse(localStorage.getItem('settings_academicYears') || '[]');
  const aOptsRaw = (Array.isArray(savedA) ? savedA : []).filter(a => a && !(a.archived || a.archived_at)).map((a, idx) => ({ id: a.id ?? (idx+1), name: a.label ?? a.name ?? '' })).filter(o => o.name);
      const aMap = new Map();
      for (const o of aOptsRaw) { const k = o.name.trim().toLowerCase(); if (!aMap.has(k)) aMap.set(k, o); }
      const aOpts = Array.from(aMap.values());
      setYearOptions(aOpts.length ? aOpts : [{ id: 1, name: '2025 - 2026' }]);
    } catch(_) {
      setDeptOptions([{ id: 1, name: 'Computer Studies Program' }]);
      setCourseOptions([{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program' }]);
      setYearOptions([{ id: 1, name: '2025 - 2026' }]);
    }
  }, []);

  // Keep options in sync with Settings updates and storage changes
  useEffect(() => {
  const buildDeptOpts = (list) => (Array.isArray(list) ? list : []).filter(d => d && !(d.archived || d.archived_at)).map((d, idx) => ({ id: d.id ?? d.department_id ?? (idx+1), name: d.name ?? d.department_name ?? d.code ?? '' })).filter(o => o.name);
  const buildCourseOpts = (list) => (Array.isArray(list) ? list : []).filter(c => c && !(c.archived || c.archived_at)).map((c, idx) => ({ id: c.id ?? c.course_id ?? (idx+1), name: c.name ?? c.course_name ?? c.code ?? '', departmentId: c.department_id ?? null, departmentName: c.department ?? c.department_name ?? ''})).filter(o => o.name);
  const buildYearOpts = (list) => (Array.isArray(list) ? list : []).filter(a => a && !(a.archived || a.archived_at)).map((a, idx) => ({ id: a.id ?? a.academic_year_id ?? (idx+1), name: a.label ?? a.name ?? a.school_year ?? a.academic_year ?? ''})).filter(o => o.name);
    const handler = (e) => {
      const detail = e?.detail || {};
      if (Array.isArray(detail.departments)) setDeptOptions(buildDeptOpts(detail.departments));
      if (Array.isArray(detail.courses)) setCourseOptions(buildCourseOpts(detail.courses));
      if (Array.isArray(detail.academicYears)) setYearOptions(buildYearOpts(detail.academicYears));
    };
    const onStorage = (ev) => {
      try {
        if (ev.key === 'settings_departments') {
          const v = JSON.parse(ev.newValue || '[]'); if (Array.isArray(v)) setDeptOptions(buildDeptOpts(v));
        } else if (ev.key === 'settings_courses') {
          const v = JSON.parse(ev.newValue || '[]'); if (Array.isArray(v)) setCourseOptions(buildCourseOpts(v));
        } else if (ev.key === 'settings_academicYears') {
          const v = JSON.parse(ev.newValue || '[]'); if (Array.isArray(v)) setYearOptions(buildYearOpts(v));
        }
      } catch(_) {}
    };
    const onFocus = () => {
      try { const v = JSON.parse(localStorage.getItem('settings_departments') || '[]'); if (Array.isArray(v)) setDeptOptions(buildDeptOpts(v)); } catch(_) {}
      try { const v = JSON.parse(localStorage.getItem('settings_courses') || '[]'); if (Array.isArray(v)) setCourseOptions(buildCourseOpts(v)); } catch(_) {}
      try { const v = JSON.parse(localStorage.getItem('settings_academicYears') || '[]'); if (Array.isArray(v)) setYearOptions(buildYearOpts(v)); } catch(_) {}
    };
    window.addEventListener('settings-updated', handler);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('settings-updated', handler);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Attempt to fetch full record to normalize date fields and map to IDs
  useEffect(() => {
    const id = record?.student_id;
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/students/${id}`, {
          headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') },
          credentials: 'include'
        });
        if (!res.ok || cancelled) return;
        const s = await res.json();
        if (cancelled) return;
        const dob = s.date_of_birth ? new Date(s.date_of_birth) : null;
        const yyyy = dob ? String(dob.getFullYear()) : '';
        const mm = dob ? String(dob.getMonth() + 1).padStart(2, '0') : '';
        const dd = dob ? String(dob.getDate()).padStart(2, '0') : '';

        // Map department/course/year names to IDs when options are ready
        const mapToIds = (prev) => {
          const depName = (s.department_name ?? prev.departmentName ?? '').toString();
          const crsName = (s.course_name ?? prev.courseName ?? '').toString();
          const ayName = (s.school_year ?? s.academic_year ?? s.academic_year_name ?? '').toString();
          const depId = deptOptions.find(d => d.name === depName)?.id ?? prev.departmentId;
          const crsId = courseOptions.find(c => c.name === crsName)?.id ?? prev.courseId;
          const ayId = yearOptions.find(y => y.name === ayName)?.id ?? prev.academicYearId;
          return { depId, crsId, ayId };
        };
        const ids = mapToIds(formData);
        setFormData(prev => ({
          ...prev,
          studentId: s.student_id != null ? String(s.student_id) : prev.studentId,
          firstName: s.first_name ?? prev.firstName,
          middleName: s.middle_name ?? prev.middleName,
          lastName: s.last_name ?? prev.lastName,
          suffix: s.suffix ?? prev.suffix,
          sex: s.sex ?? prev.sex,
          email: s.email_address ?? prev.email,
          phoneNumber: s.phone_number ?? prev.phoneNumber,
          dateOfBirth: dob ? `${yyyy}-${mm}-${dd}` : prev.dateOfBirth,
          address: s.address ?? prev.address,
          departmentId: ids.depId ?? prev.departmentId,
          departmentName: s.department_name ?? prev.departmentName,
          courseId: ids.crsId ?? prev.courseId,
          courseName: s.course_name ?? prev.courseName,
          academicYearId: ids.ayId ?? prev.academicYearId,
          status: s.status ? (String(s.status).charAt(0).toUpperCase() + String(s.status).slice(1)) : prev.status,
          yearLevel: s.year_level ?? prev.yearLevel
        }));
      } catch (_) {}
    })();
    return () => { cancelled = true; };
  }, [record?.student_id, deptOptions, courseOptions, yearOptions]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.firstName.trim()) newErrors.firstName = 'First Name is required';
    if (!formData.lastName.trim()) newErrors.lastName = 'Last Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.departmentId && !formData.departmentName) newErrors.departmentName = 'Department is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!record?.student_id) return;
    setLoading(true);
    try {
      const status = formData.status ? String(formData.status).toLowerCase() : undefined;
      const dob = formData.dateOfBirth ? new Date(formData.dateOfBirth) : null;
      const yyyy = dob ? String(dob.getFullYear()) : '';
      const mm = dob ? String(dob.getMonth() + 1).padStart(2, '0') : '';
      const dd = dob ? String(dob.getDate()).padStart(2, '0') : '';

      // Resolve IDs from names when the id is missing
      const resolvedDepartmentId = (formData.departmentId != null)
        ? formData.departmentId
        : (deptOptions.find(d => (d.name || '').trim() === (formData.departmentName || '').trim())?.id);
      const resolvedCourseId = (formData.courseId != null)
        ? formData.courseId
        : (courseOptions.find(c => (c.name || '').trim() === (formData.courseName || '').trim())?.id);
      const resolvedAYId = (formData.academicYearId != null) ? formData.academicYearId : null;

      // Only include fields the backend accepts (matches Student::$fillable)
      const payload = {
        first_name: formData.firstName,
        middle_name: formData.middleName || null,
        last_name: formData.lastName,
        suffix: formData.suffix || null,
        sex: formData.sex || null,
        email_address: formData.email,
        phone_number: formData.phoneNumber || null,
        date_of_birth: dob ? `${yyyy}-${mm}-${dd}` : null,
        address: formData.address || null,
        ...(resolvedDepartmentId != null ? { department_id: resolvedDepartmentId } : {}),
        ...(resolvedCourseId != null ? { course_id: resolvedCourseId } : {}),
        ...(resolvedAYId != null ? { academic_year_id: resolvedAYId } : {}),
        ...(status ? { status } : {}),
        ...(formData.yearLevel ? { year_level: formData.yearLevel } : {})
      };

      const response = await fetch(`/api/students/${record.student_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        let message = 'Failed to update student';
        try {
          const err = await response.json();
          if (err && err.errors) {
            const firstKey = Object.keys(err.errors)[0];
            const firstMsg = err.errors[firstKey][0];
            message = firstMsg || message;
          } else if (err && err.message) {
            message = err.message;
          }
        } catch (_) {
          try { message = await response.text(); } catch(__) {}
        }
        throw new Error(message);
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error updating student:', err);
      alert(err?.message || 'Failed to update student');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ padding: '40px 64px', background: 'white', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ margin: '0 auto', maxWidth: '1100px' }}>
        <h2 style={{ color: '#3b3561', fontSize: '24px', marginBottom: '8px' }}>Edit Student</h2>
        <div className="subtitle" style={{ color: '#6e6b80', marginBottom: '40px' }}>Update information</div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ maxWidth: '1100px', margin: '0 auto' }} autoComplete="off">
        <div className="form-container" style={{ background: '#fff', borderRadius: '12px', padding: '36px 48px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {/* Row 1: Student ID, Department, Course, Academic Year */}
          <div className="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' }}>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Student ID:</label>
              <input name="studentId" value={formData.studentId} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Department:</label>
              <select
                name="departmentId"
                value={formData.departmentId ?? ''}
                onChange={(e)=>{
                  const id = e.target.value ? parseInt(e.target.value,10) : null;
                  const name = id ? (deptOptions.find(o=>o.id===id)?.name || '') : '';
                  setFormData(prev => ({ ...prev, departmentId: id, departmentName: name, courseId: null, courseName: '' }));
                }}
                style={{ width: '100%', padding: '10px', border: `1px solid ${errors.departmentName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}>
                <option value="" />
                {deptOptions.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
              </select>
              {errors.departmentName ? <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.departmentName}</span> : null}
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Course:</label>
              <select
                name="courseId"
                value={String(formData.courseId ?? formData.courseName ?? '')}
                onChange={(e)=>{
                  const raw = e.target.value;
                  let found = null;
                  const asNum = Number(raw);
                  if (!Number.isNaN(asNum)) found = filteredCourseOptions.find(o => (o.id != null && String(o.id) === String(asNum)));
                  if (!found) found = filteredCourseOptions.find(o => String(o.name) === raw);
                  const id = found?.id ?? null;
                  const name = found?.name ?? (raw || '');
                  setFormData(prev => ({ ...prev, courseId: id, courseName: name }));
                }}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}>
                <option value="" />
                {filteredCourseOptions.map(c => (<option key={String(c.id ?? c.name)} value={String(c.id ?? c.name)}>{c.name}</option>))}
              </select>
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Academic Year:</label>
              <select
                name="academicYearId"
                value={formData.academicYearId ?? ''}
                onChange={(e)=>{
                  const id = e.target.value ? parseInt(e.target.value,10) : null;
                  setFormData(prev => ({ ...prev, academicYearId: id }));
                }}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}
              >
                <option value="" />
                {yearOptions.map(y => (<option key={y.id} value={y.id}>{y.name}</option>))}
              </select>
            </div>
          </div>

          {/* Row 2 */}
          <div className="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' }}>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>First Name:</label>
              <input name="firstName" value={formData.firstName} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: `1px solid ${errors.firstName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
              {errors.firstName ? <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.firstName}</span> : null}
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Middle Name:</label>
              <input name="middleName" value={formData.middleName} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Last Name:</label>
              <input name="lastName" value={formData.lastName} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: `1px solid ${errors.lastName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
              {errors.lastName ? <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.lastName}</span> : null}
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Suffix:</label>
              <input name="suffix" value={formData.suffix} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
            </div>
          </div>

          {/* Row 4: Address */}
          <div>
            <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Address:</label>
            <input name="address" value={formData.address} onChange={handleInputChange}
              style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
          </div>

          {/* Buttons */}
          <div className="button-container" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '32px' }}>
            <button type="button" onClick={onBack}
              style={{ marginRight: '8px', background: '#fff', color: '#374151', border: '1px solid #ddd', padding: '10px 24px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}>Cancel</button>
            <button type="submit" disabled={loading}
              style={{ backgroundColor: loading ? '#9CA3AF' : '#b8a2f0', border: 'none', color: 'white', padding: '10px 24px', borderRadius: '6px', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 500 }}>{loading ? 'Submitting...' : 'Save'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
