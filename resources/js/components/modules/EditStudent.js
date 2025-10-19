import React, { useEffect, useState } from 'react';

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
    departmentName: record?.department_name || '',
    courseName: record?.course_name || '',
    status: record?.status ? (String(record.status).charAt(0).toUpperCase() + String(record.status).slice(1)) : '',
    yearLevel: record?.year_level || ''
  });
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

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

  useEffect(() => {
    try {
      const savedDeps = JSON.parse(localStorage.getItem('settings_departments') || 'null');
      if (Array.isArray(savedDeps)) setDepartments(pickDepartmentNames(savedDeps));
    } catch(_) {}
    try {
      const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
      if (Array.isArray(savedCourses)) setCourses(pickCourseNames(savedCourses));
    } catch(_) {}
  }, []);

  // Attempt to fetch full record to normalize date fields
  useEffect(() => {
    const id = record?.student_id;
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`/api/students/${id}`, {
          headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') }
        });
        if (!res.ok) return; // fallback to provided record
        const s = await res.json();
        const dob = s.date_of_birth ? new Date(s.date_of_birth) : null;
        const yyyy = dob ? String(dob.getFullYear()) : '';
        const mm = dob ? String(dob.getMonth() + 1).padStart(2, '0') : '';
        const dd = dob ? String(dob.getDate()).padStart(2, '0') : '';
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
          departmentName: s.department_name ?? prev.departmentName,
          courseName: s.course_name ?? prev.courseName,
          status: s.status ? (String(s.status).charAt(0).toUpperCase() + String(s.status).slice(1)) : prev.status,
          yearLevel: s.year_level ?? prev.yearLevel
        }));
      } catch (_) {}
    })();
  }, [record?.student_id]);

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
    if (!formData.departmentName) newErrors.departmentName = 'Department is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!record?.student_id) return;
    setLoading(true);
    try {
      const status = formData.status ? String(formData.status).toLowerCase() : null;
      const dob = formData.dateOfBirth ? new Date(formData.dateOfBirth) : null;
      const yyyy = dob ? String(dob.getFullYear()) : '';
      const mm = dob ? String(dob.getMonth() + 1).padStart(2, '0') : '';
      const dd = dob ? String(dob.getDate()).padStart(2, '0') : '';

      const payload = {
        ...(formData.studentId ? { student_id: isNaN(Number(formData.studentId)) ? formData.studentId : Number(formData.studentId) } : {}),
        first_name: formData.firstName,
        middle_name: formData.middleName,
        last_name: formData.lastName,
        suffix: formData.suffix || null,
        sex: formData.sex || null,
        email_address: formData.email,
        phone_number: formData.phoneNumber || null,
        date_of_birth: dob ? `${yyyy}-${mm}-${dd}` : null,
        address: formData.address,
        department_name: formData.departmentName || null,
        course_name: formData.courseName || null,
        status,
        year_level: formData.yearLevel || null
      };

      const response = await fetch(`/api/students/${record.student_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      if (!response.ok) {
        try {
          const err = await response.json();
          if (err && err.message) throw new Error(err.message);
        } catch(_) {}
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
          {/* Row 1: Student ID, Department, Course, Status */}
          <div className="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' }}>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Student ID:</label>
              <input name="studentId" value={formData.studentId} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Department:</label>
              <select name="departmentName" value={formData.departmentName} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: `1px solid ${errors.departmentName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}>
                <option value="" />
                {departments.map(d => (<option key={d} value={d}>{d}</option>))}
              </select>
              {errors.departmentName ? <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.departmentName}</span> : null}
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Course:</label>
              <select name="courseName" value={formData.courseName} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}>
                <option value="" />
                {courses.map(c => (<option key={c} value={c}>{c}</option>))}
              </select>
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Status:</label>
              <select name="status" value={formData.status} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}>
                <option value="" />
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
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

          {/* Row 3 */}
          <div className="row" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' }}>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Sex:</label>
              <select name="sex" value={formData.sex} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }}>
                <option value="" />
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Email Address:</label>
              <input type="email" name="email" value={formData.email} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: `1px solid ${errors.email ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
              {errors.email ? <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.email}</span> : null}
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Phone Number:</label>
              <input name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
            </div>
            <div>
              <label style={{ fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' }}>Date of Birth:</label>
              <input type="date" name="dateOfBirth" value={formData.dateOfBirth} onChange={handleInputChange}
                style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }} />
            </div>
          </div>

          {/* Row 4 */}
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
