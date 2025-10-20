import React, { useState, useEffect } from 'react';

export default function EditFaculty({ record, onBack, onSuccess }) {
  const [formData, setFormData] = useState({
    facultyId: record?.faculty_id != null ? String(record.faculty_id) : '',
    firstName: record?.first_name || '',
    middleName: record?.middle_name || '',
    lastName: record?.last_name || '',
    suffix: record?.suffix || '',
    sex: record?.sex || '',
    email: record?.email_address || '',
    phoneNumber: record?.phone_number || '',
    dateOfBirth: record?.date_of_birth || '',
    address: record?.address || '',
    departmentId: record?.department_id != null ? String(record.department_id) : '',
    position: record?.position || '',
    status: record?.status ? (String(record.status).charAt(0).toUpperCase() + String(record.status).slice(1)) : ''
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const normalizeDepartments = (list) => {
    const map = new Map();
    for (const d of (Array.isArray(list) ? list : [])) {
      if (!d) continue;
      if (d.archived || d.archived_at) continue;
      const id = String(d.id ?? d.department_id ?? d.code ?? d.name ?? '').trim();
      const labelRaw = (d.name ?? d.department_name ?? d.code ?? '').toString();
      const label = labelRaw.trim().replace(/\s+/g, ' ');
      if (!id || !label) continue;
      const key = label.toLowerCase();
      if (!map.has(key)) map.set(key, { id, name: label });
    }
    return Array.from(map.values());
  };

  useEffect(() => {
    fetchDepartments();
    const handler = (e) => {
      try {
        const list = (e && e.detail && Array.isArray(e.detail.departments)) ? e.detail.departments : [];
        const normalized = normalizeDepartments(list);
        if (normalized.length) setDepartments(normalized);
      } catch(_) {}
    };
    const onStorage = (ev) => {
      if (ev && ev.key === 'settings_departments') {
        try {
          const val = JSON.parse(ev.newValue || 'null');
          if (Array.isArray(val)) setDepartments(normalizeDepartments(val));
        } catch(_) {}
      }
    };
    const onFocus = () => {
      try {
        const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
        if (Array.isArray(saved)) setDepartments(normalizeDepartments(saved));
      } catch(_) {}
    };
    window.addEventListener('settings-updated', handler);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);
    try {
      const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
      if (Array.isArray(saved)) {
        const normalized = normalizeDepartments(saved);
        if (normalized.length) setDepartments(normalized);
      }
    } catch(_) {}
    return () => {
      window.removeEventListener('settings-updated', handler);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Fetch full faculty by ID on mount to ensure all fields are present and prefilled
  useEffect(() => {
    const id = record?.faculty_id;
    if (!id) return;
    (async () => {
      try {
        const res = await fetch(`/api/faculty/${id}`, {
          headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content') }
        });
        if (!res.ok) throw new Error('Failed to fetch faculty');
        const f = await res.json();
        // Normalize date to YYYY-MM-DD
        const dob = f.date_of_birth ? new Date(f.date_of_birth) : null;
        const yyyy = dob ? String(dob.getFullYear()) : '';
        const mm = dob ? String(dob.getMonth() + 1).padStart(2, '0') : '';
        const dd = dob ? String(dob.getDate()).padStart(2, '0') : '';
        setFormData({
          facultyId: f.faculty_id != null ? String(f.faculty_id) : '',
          firstName: f.first_name || '',
          middleName: f.middle_name || '',
          lastName: f.last_name || '',
          suffix: f.suffix || '',
          sex: f.sex || '',
          email: f.email_address || '',
          phoneNumber: f.phone_number || '',
          dateOfBirth: dob ? `${yyyy}-${mm}-${dd}` : '',
          address: f.address || '',
          departmentId: f.department_id != null ? String(f.department_id) : '',
          position: f.position || '',
          status: f.status ? (String(f.status).charAt(0).toUpperCase() + String(f.status).slice(1)) : ''
        });
      } catch (err) {
        console.error('Error fetching faculty details:', err);
      }
    })();
  }, [record?.faculty_id]);

  const fetchDepartments = async () => {
    try {
      const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
      if (Array.isArray(saved)) {
        setDepartments(normalizeDepartments(saved));
      } else {
        setDepartments([]);
      }
    } catch (err) {
      console.error('Error reading departments from Settings:', err);
      setDepartments([]);
    }
  };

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
    if (!formData.departmentId) newErrors.departmentId = 'Department is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!record?.faculty_id) return;
    setLoading(true);
    try {
      // Normalize values
      const depId = formData.departmentId ? parseInt(String(formData.departmentId), 10) : null;
      const status = formData.status ? String(formData.status).toLowerCase() : null;
      const dob = formData.dateOfBirth ? new Date(formData.dateOfBirth) : null;
      const yyyy = dob ? String(dob.getFullYear()) : '';
      const mm = dob ? String(dob.getMonth() + 1).padStart(2, '0') : '';
      const dd = dob ? String(dob.getDate()).padStart(2, '0') : '';

      const makePayload = () => ({
        ...(formData.facultyId ? { faculty_id: parseInt(String(formData.facultyId), 10) } : {}),
        first_name: formData.firstName,
        middle_name: formData.middleName,
        last_name: formData.lastName,
        suffix: formData.suffix,
        sex: formData.sex,
        email_address: formData.email,
        phone_number: formData.phoneNumber,
        date_of_birth: dob ? `${yyyy}-${mm}-${dd}` : null,
        address: formData.address,
        department_id: depId,
        status,
        position: formData.position || null
      });

      const doRequest = async (payload) => fetch(`/api/faculty/${record.faculty_id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
        },
        credentials: 'same-origin',
        body: JSON.stringify(payload)
      });
      let response = await doRequest(makePayload());
      if (!response.ok) {
        let message = 'Failed to update faculty';
        try {
          const err = await response.json();
          if (err && err.errors) {
            const firstKey = Object.keys(err.errors)[0];
            const firstMsg = err.errors[firstKey][0];
            message = firstMsg || message;
          } else if (err && err.message) {
            message = err.message;
            throw new Error(message);
          }
        } catch(_) {}
        // if we reached here without throwing, fallback succeeded
      }
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error updating faculty:', err);
      alert(err?.message || 'Failed to update faculty member');
    } finally { setLoading(false); }
  };

  const e = React.createElement;

  return e('div', { style: { padding: '40px 64px', background: 'white', minHeight: '100vh' } },
    // Header
    e('div', { style: { margin: '0 auto', maxWidth: '1100px' } },
      e('h2', { style: { color: '#3b3561', fontSize: '24px', marginBottom: '8px' } }, 'Edit Faculty'),
      e('div', { className: 'subtitle', style: { color: '#6e6b80', marginBottom: '40px' } }, 'Update information')
    ),
    // Form
    e('form', { onSubmit: handleSubmit, style: { maxWidth: '1100px', margin: '0 auto' }, autoComplete: 'off' },
      e('div', { className: 'form-container', style: { background: '#fff', borderRadius: '12px', padding: '36px 48px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' } },
        // Row 1: Faculty ID, Position, Status, Department
        e('div', { className: 'row', style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' } },
          // Faculty ID
          e('div', { style: { marginBottom: '24px' } },
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Faculty ID:'),
            e('input', { type: 'text', name: 'facultyId', value: formData.facultyId, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
          ),
          // Position
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Position:'),
            e('select', { name: 'position', value: formData.position, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } },
              e('option', { value: '' }),
              e('option', { value: 'DEAN' }, 'DEAN'),
              e('option', { value: 'Chairperson' }, 'Chairperson'),
              e('option', { value: 'Instructor' }, 'Instructor'),
              e('option', { value: 'Part Time' }, 'Part Time')
            )
          ),
          // Status
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Status:'),
            e('select', { name: 'status', value: formData.status, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } },
              e('option', { value: '' }),
              e('option', { value: 'Active' }, 'Active'),
              e('option', { value: 'On Leave' }, 'On Leave'),
              e('option', { value: 'Archived' }, 'Archived')
            )
          ),
          // Department
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Department:'),
            e('select', { name: 'departmentId', value: String(formData.departmentId), onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } },
              e('option', { value: '' }),
              ...departments.map(dept => e('option', { key: String(dept.id), value: String(dept.id) }, dept.name))
            ),
            errors.departmentId ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.departmentId) : null
          ),
          
        ),
        
        // Row 2
        e('div', { className: 'row', style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' } },
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'First Name:'),
            e('input', { type: 'text', name: 'firstName', value: formData.firstName, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: `1px solid ${errors.firstName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } }),
            errors.firstName ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.firstName) : null
          ),
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Middle Name:'),
            e('input', { type: 'text', name: 'middleName', value: formData.middleName, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
          ),
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Last Name:'),
            e('input', { type: 'text', name: 'lastName', value: formData.lastName, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: `1px solid ${errors.lastName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } }),
            errors.lastName ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.lastName) : null
          ),
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Suffix:'),
            e('input', { type: 'text', name: 'suffix', value: formData.suffix, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
          )
        ),

        // Row 3
        e('div', { className: 'row', style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '48px', marginBottom: '24px' } },
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Sex:'),
            e('select', { name: 'sex', value: formData.sex, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } },
              e('option', { value: '' }),
              e('option', { value: 'Male' }, 'Male'),
              e('option', { value: 'Female' }, 'Female')
            )
          ),
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Email Address:'),
            e('input', { type: 'email', name: 'email', value: formData.email, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: `1px solid ${errors.email ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } }),
            errors.email ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.email) : null
          ),
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Phone Number:'),
            e('input', { type: 'tel', name: 'phoneNumber', value: formData.phoneNumber, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
          ),
          e('div', null,
            e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Date of Birth:'),
            e('input', { type: 'date', name: 'dateOfBirth', value: formData.dateOfBirth, onChange: handleInputChange,
              style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
          )
        ),

        // Row 4
        e('div', null,
          e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Address:'),
          e('input', { type: 'text', name: 'address', value: formData.address, onChange: handleInputChange,
            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
        ),

        // Buttons
        e('div', { className: 'button-container', style: { display: 'flex', justifyContent: 'flex-end', marginTop: '32px' } },
          e('button', { type: 'button', onClick: onBack,
            style: { marginRight: '8px', background: '#fff', color: '#374151', border: '1px solid #ddd', padding: '10px 24px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 } }, 'Cancel'),
          e('button', { type: 'submit', disabled: loading,
            style: { backgroundColor: loading ? '#9CA3AF' : '#b8a2f0', border: 'none', color: 'white', padding: '10px 24px', borderRadius: '6px', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 500 } }, loading ? 'Submitting...' : 'Save')
        )
      )
    )
  );
}
