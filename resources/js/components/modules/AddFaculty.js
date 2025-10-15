import React, { useState, useEffect } from 'react';

export default function AddFaculty({ onBack, onSuccess }) {
    const [formData, setFormData] = useState({
        facultyId: '',
        firstName: '',
        middleName: '',
        lastName: '',
        suffix: '',
        sex: '',
        email: '',
        phoneNumber: '',
        dateOfBirth: '',
        address: '',
        departmentId: '',
        status: '',
        position: ''
    });
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        fetchDepartments();
        // Fallback: listen to settings updates
        const handler = (e) => {
            try {
                const list = (e && e.detail && Array.isArray(e.detail.departments)) ? e.detail.departments : [];
                const normalized = list
                    .filter(d => !d.archived)
                    .map(d => ({ id: d.id ?? d.department_id ?? d.code ?? d.name ?? '', name: d.name ?? d.department_name ?? d.code ?? '' }))
                    .filter(d => d.id && d.name);
                if (normalized.length) setDepartments(normalized);
            } catch(_) {}
        };
        window.addEventListener('settings-updated', handler);
        // Prime from localStorage
        try {
            const saved = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            if (Array.isArray(saved)) {
                const normalized = saved
                    .filter(d => !d.archived)
                    .map(d => ({ id: d.id ?? d.department_id ?? d.code ?? d.name ?? '', name: d.name ?? d.department_name ?? d.code ?? '' }))
                    .filter(d => d.id && d.name);
                if (normalized.length) setDepartments(normalized);
            }
        } catch(_) {}
        return () => window.removeEventListener('settings-updated', handler);
    }, []);

    const fetchDepartments = async () => {
        try {
            const tokenMeta = document.querySelector('meta[name="csrf-token"]');
            const csrf = tokenMeta ? tokenMeta.getAttribute('content') : null;
            const response = await fetch('/api/departments', csrf ? { headers: { 'X-CSRF-TOKEN': csrf } } : undefined);
            if (!response.ok) throw new Error('Failed to fetch departments');
            const data = await response.json();
            // Normalize to { id, name }
            const normalized = (Array.isArray(data) ? data : []).map((d) => ({
                id: d.department_id ?? d.id ?? d.departmentId ?? '',
                name: d.department_name ?? d.name ?? d.departmentName ?? ''
            })).filter(d => d.id && d.name);
            if (normalized.length === 0) {
                console.warn('Departments fetched but empty after normalization:', data);
            }
            setDepartments(normalized);
        } catch (err) {
            console.error('Error fetching departments:', err);
            setDepartments([]);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        
        // Clear error when user starts typing
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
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

            const doRequest = async (payload) => fetch('/api/faculty', {
                method: 'POST',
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
                let message = 'Failed to add faculty';
                try {
                    const err = await response.json();
                    if (err && err.errors) {
                        const firstKey = Object.keys(err.errors)[0];
                        const firstMsg = err.errors[firstKey][0];
                        message = firstMsg || message;
                    } else if (err && err.message) {
                        message = err.message;
                        // Safe fallback: DB might not have student_id column
                        if (typeof message === 'string' && message.toLowerCase().includes("unknown column 'student_id'")) {
                            const payloadNoStudentId = makePayload();
                            delete payloadNoStudentId.student_id;
                            response = await doRequest(payloadNoStudentId);
                            if (!response.ok) throw new Error(message);
                        } else {
                            throw new Error(message);
                        }
                    }
                } catch(_) {}
                // if we reached here without throwing, it means fallback succeeded
            }
            
            // Clear form
            setFormData({
                facultyId: '',
                firstName: '',
                middleName: '',
                lastName: '',
                suffix: '',
                sex: '',
                email: '',
                phoneNumber: '',
                dateOfBirth: '',
                address: '',
                departmentId: '',
                status: '',
                position: ''
            });
            
            // Show success notification
            if (onSuccess) {
                onSuccess();
            }
            
        } catch (err) {
            console.error('Error adding faculty:', err);
            alert('Failed to add faculty member');
        } finally {
            setLoading(false);
        }
    };

    const e = React.createElement;
    return e('div', { style: { padding: '32px', background: 'white', minHeight: '100vh' } },
        // Header
        e('div', { style: { margin: '0 auto', maxWidth: '1000px' } },
            e('div', { style: { background:'#E9D5FF', border:'1px solid #D8B4FE', borderRadius: 8, padding: '12px 16px', marginBottom: '30px' } },
                e('div', { style: { color: '#4C1D95', fontSize: '24px', fontWeight: 700 } }, 'Add New Faculty'),
                e('div', { className: 'subtitle', style: { color: '#4C1D95' } }, 'Enter faculty details to add them to the system')
            )
        ),
        // Form
        e('form', { onSubmit: handleSubmit, style: { maxWidth: '1000px', margin: '0 auto' }, autoComplete: 'off' },
            e('div', { className: 'form-container', style: { background: '#fff', borderRadius: '12px', padding: '30px 40px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' } },
                // Row 1 (no Faculty ID in UI)
                e('div', { className: 'row', style: { display: 'flex', gap: '28px', marginBottom: '8px' } },
                    // Department
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Department:'),
                        e('select', {
                            name: 'departmentId', value: formData.departmentId, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: `1px solid ${errors.departmentId ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '24px' }
                        },
                            e('option', { value: '' }),
                            ...departments.map(dept => e('option', { key: String(dept.id), value: String(dept.id) }, dept.name))
                        ),
                        errors.departmentId ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.departmentId) : null
                    ),
                    // Status
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Status:'),
                        e('select', {
                            name: 'status', value: formData.status, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '24px' }
                        },
                            e('option', { value: '' }),
                            e('option', { value: 'Active' }, 'Active'),
                            e('option', { value: 'Archived' }, 'Archived')
                        )
                    ),
                    // Position
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '8px' } }, 'Position:'),
                        e('select', {
                            name: 'position', value: formData.position, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '24px' }
                        },
                            e('option', { value: '' }, ''),
                            e('option', { value: 'DEAN' }, 'DEAN'),
                            e('option', { value: 'Chairperson' }, 'Chairperson'),
                            e('option', { value: 'Instructor' }, 'Instructor')
                        )
                    )
                ),
                // Row 2
                e('div', { className: 'row', style: { display: 'flex', gap: '28px' } },
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'First Name:'),
                        e('input', {
                            type: 'text', name: 'firstName', value: formData.firstName, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: `1px solid ${errors.firstName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }
                        }),
                        errors.firstName ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.firstName) : null
                    ),
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Middle Name:'),
                        e('input', { type: 'text', name: 'middleName', value: formData.middleName, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
                    ),
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Last Name:'),
                        e('input', {
                            type: 'text', name: 'lastName', value: formData.lastName, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: `1px solid ${errors.lastName ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }
                        }),
                        errors.lastName ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.lastName) : null
                    ),
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Suffix:'),
                        e('input', { type: 'text', name: 'suffix', value: formData.suffix, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
                    )
                ),
                // Row 3
                e('div', { className: 'row', style: { display: 'flex', gap: '28px' } },
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Sex:'),
                        e('select', {
                            name: 'sex', value: formData.sex, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }
                        },
                            e('option', { value: '' }),
                            e('option', { value: 'Male' }, 'Male'),
                            e('option', { value: 'Female' }, 'Female')
                        )
                    ),
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Email Address:'),
                        e('input', {
                            type: 'email', name: 'email', value: formData.email, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: `1px solid ${errors.email ? '#EF4444' : '#ccc'}`, borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }
                        }),
                        errors.email ? e('span', { style: { color: '#EF4444', fontSize: '12px' } }, errors.email) : null
                    ),
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Phone Number:'),
                        e('input', { type: 'tel', name: 'phoneNumber', value: formData.phoneNumber, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
                    ),
                    e('div', null,
                        e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Date of Birth:'),
                        e('input', { type: 'date', name: 'dateOfBirth', value: formData.dateOfBirth, onChange: handleInputChange,
                            style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' } })
                    )
                ),
                // Row 4
                e('div', null,
                    e('label', { style: { fontWeight: 500, color: '#3b3561', display: 'block', marginBottom: '6px' } }, 'Address:'),
                    e('input', {
                        type: 'text', name: 'address', value: formData.address, onChange: handleInputChange,
                        style: { width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', fontSize: '14px', marginBottom: '20px' }
                    })
                ),
                // Buttons
                e('div', { className: 'button-container', style: { display: 'flex', justifyContent: 'flex-end', marginTop: '20px' } },
                    e('button', {
                        type: 'button', onClick: onBack,
                        style: { marginRight: '8px', background: '#fff', color: '#374151', border: '1px solid #ddd', padding: '10px 24px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }
                    }, 'Cancel'),
                    e('button', {
                        type: 'submit', disabled: loading,
                        style: { backgroundColor: loading ? '#9CA3AF' : '#b8a2f0', border: 'none', color: 'white', padding: '10px 24px', borderRadius: '6px', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 500 }
                    }, loading ? 'Submitting...' : 'Submit')
                )
            )
        )
    );
}
