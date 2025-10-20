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
    const depNameById = (depOptions.find(d => d.id === depId)?.name || '').trim().toLowerCase();
    const targetName = (depId ? depNameById : depName);
    return courseOptions.filter(o => {
      const byId = (o.departmentId != null && depId != null && o.departmentId === depId);
      const byName = ((o.departmentName || '').trim().toLowerCase() === targetName);
      return byId || byName;
    });
  }, [formData.departmentId, formData.departmentName, courseOptions, depOptions]);

  const pickDepartmentNames = (list) => {
    const map = new Map();
    for (const d of (Array.isArray(list) ? list : [])) {
      if (!d || d.archived || d.archived_at) continue;
      const raw = (d.name || d.department_name || d.code || '').toString();
      const label = raw.trim().replace(/\s+/g, ' ');
      if (!label) continue;
      const key = label.toLowerCase();
      if (!map.has(key)) map.set(key, label);
    }
    return Array.from(map.values());
  };
  const pickCourseNames = (list) => {
    const map = new Map();
    for (const c of (Array.isArray(list) ? list : [])) {
      if (!c || c.archived || c.archived_at) continue;
      const raw = (c.name || c.course_name || c.code || '').toString();
      const label = raw.trim().replace(/\s+/g, ' ');
      if (!label) continue;
      const key = label.toLowerCase();
      if (!map.has(key)) map.set(key, label);
    }
    return Array.from(map.values());
  };

  // Load option lists: Departments, Courses, Academic Years
  useEffect(() => {
    // Departments
    (async () => {
      try {
        const resp = await fetch('/api/departments', { credentials: 'include' });
        if (!resp.ok) throw new Error('dep');
        const data = await resp.json();
        const options = (Array.isArray(data) ? data : []).map((d, idx) => ({ id: d.department_id ?? d.id ?? (idx+1), name: d.department_name ?? d.name ?? '' })).filter(o => o.name);
        if (options.length) return setDeptOptions(options);
        throw new Error('empty');
      } catch(_) {
        try {
          const saved = JSON.parse(localStorage.getItem('settings_departments') || '[]');
          const options = (Array.isArray(saved) ? saved : []).map((d, idx) => ({ id: d.id ?? d.department_id ?? (idx+1), name: d.name ?? d.department_name ?? '' })).filter(o => o.name);
          if (options.length) setDeptOptions(options);
          else setDeptOptions([{ id: 1, name: 'Computer Studies Program' }]);
        } catch(__) { setDeptOptions([{ id: 1, name: 'Computer Studies Program' }]); }
      }
    })();

    // Courses
    (async () => {
      try {
        const resp = await fetch('/api/courses', { credentials: 'include' });
        if (!resp.ok) throw new Error('course');
        const data = await resp.json();
        const options = (Array.isArray(data) ? data : []).map((c, idx) => ({
          id: c.course_id ?? c.id ?? (idx+1),
          name: c.course_name ?? c.name ?? c.code ?? '',
          departmentId: c.department_id ?? c.departmentId ?? null,
          departmentName: c.department_name ?? c.department ?? ''
        })).filter(o => o.name);
        if (options.length) return setCourseOptions(options);
        throw new Error('empty');
      } catch(_) {
        try {
          const saved = JSON.parse(localStorage.getItem('settings_courses') || '[]');
          const options = (Array.isArray(saved) ? saved : []).map((c, idx) => ({ id: c.id ?? null, name: c.name ?? c.course_name ?? c.code ?? '', departmentId: c.department_id ?? null, departmentName: c.department ?? c.department_name ?? ''})).filter(o => o.name);
          if (options.length) setCourseOptions(options);
          else setCourseOptions([{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program' }]);
        } catch(__) { setCourseOptions([{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program' }]); }
      }
    })();

    // Academic Years
    (async () => {
      try {
        const resp = await fetch('/api/academic-years', { credentials: 'include' });
        if (!resp.ok) throw new Error('ay');
        const data = await resp.json();
        const options = (Array.isArray(data) ? data : []).map((y, idx) => ({ id: y.academic_year_id ?? y.id ?? (idx+1), name: y.school_year ?? y.academic_year ?? y.label ?? y.name ?? '' })).filter(o => o.name);
        if (options.length) return setYearOptions(options);
        throw new Error('empty');
      } catch(_) {
        try {
          const saved = JSON.parse(localStorage.getItem('settings_academicYears') || '[]');
          const options = (Array.isArray(saved) ? saved : []).map((a, idx) => ({ id: a.id ?? (idx+1), name: a.label ?? a.name ?? '' })).filter(o => o.name);
          if (options.length) setYearOptions(options);
          else setYearOptions([{ id: 1, name: '2025 - 2026' }]);
        } catch(__) { setYearOptions([{ id: 1, name: '2025 - 2026' }]); }
      }
    })();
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
      const resolvedAYId = (formData.academicYearId != null)
        ? formData.academicYearId
        : (yearOptions.find(y => (y.name || '').trim() === (formData.academicYearName || '').trim())?.id);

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
