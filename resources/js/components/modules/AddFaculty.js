import React, { useState, useEffect } from 'react';

export default function AddFaculty({ onBack, onSuccess }) {
    const [formData, setFormData] = useState({
        studentId: '',
        firstName: '',
        middleName: '',
        lastName: '',
        suffix: '',
        sex: 'Male',
        email: '',
        phoneNumber: '',
        dateOfBirth: '',
        address: '',
        departmentId: '',
        status: 'Active'
    });
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});

    useEffect(() => {
        fetchDepartments();
    }, []);

    const fetchDepartments = async () => {
        try {
            const response = await fetch('/api/departments', {
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                }
            });
            
            if (!response.ok) throw new Error('Failed to fetch departments');
            
            const data = await response.json();
            setDepartments(data);
        } catch (err) {
            console.error('Error fetching departments:', err);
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
        
        if (!formData.studentId.trim()) newErrors.studentId = 'Student ID is required';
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
            const response = await fetch('/api/faculty', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({
                    student_id: formData.studentId,
                    first_name: formData.firstName,
                    middle_name: formData.middleName,
                    last_name: formData.lastName,
                    suffix: formData.suffix,
                    sex: formData.sex,
                    email_address: formData.email,
                    phone_number: formData.phoneNumber,
                    date_of_birth: formData.dateOfBirth,
                    address: formData.address,
                    department_id: formData.departmentId,
                    status: formData.status.toLowerCase()
                })
            });
            
            if (!response.ok) throw new Error('Failed to add faculty');
            
            // Clear form
            setFormData({
                studentId: '',
                firstName: '',
                middleName: '',
                lastName: '',
                suffix: '',
                sex: 'Male',
                email: '',
                phoneNumber: '',
                dateOfBirth: '',
                address: '',
                departmentId: '',
                status: 'Active'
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

    return (
        <div style={{ padding: '32px', background: 'white', minHeight: '100vh' }}>
            {/* Header */}
            <div style={{ marginBottom: '32px' }}>
                <h1 style={{ 
                    fontSize: '32px', 
                    fontWeight: '700', 
                    color: '#4C1D95', 
                    margin: '0 0 8px 0' 
                }}>
                    Add New Faculty
                </h1>
                <p style={{ 
                    fontSize: '16px', 
                    color: '#6B7280', 
                    margin: 0 
                }}>
                    Enter faculty details to add them to the system
                </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ maxWidth: '1200px' }}>
                {/* Row 1 */}
                <div style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    marginBottom: '24px',
                    alignItems: 'flex-end'
                }}>
                    <div style={{ width: '30%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Student ID:
                        </label>
                        <input
                            type="text"
                            name="studentId"
                            value={formData.studentId}
                            onChange={handleInputChange}
                            placeholder="1234569870"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: `1px solid ${errors.studentId ? '#EF4444' : '#D1D5DB'}`,
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                        {errors.studentId && (
                            <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.studentId}</span>
                        )}
                    </div>
                    
                    <div style={{ width: '40%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Department:
                        </label>
                        <select
                            name="departmentId"
                            value={formData.departmentId}
                            onChange={handleInputChange}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: `1px solid ${errors.departmentId ? '#EF4444' : '#D1D5DB'}`,
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        >
                            <option value="">Select Department</option>
                            {departments.map(dept => (
                                <option key={dept.department_id} value={dept.department_id}>
                                    {dept.department_name}
                                </option>
                            ))}
                        </select>
                        {errors.departmentId && (
                            <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.departmentId}</span>
                        )}
                    </div>
                    
                    <div style={{ width: '25%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Status:
                        </label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleInputChange}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        >
                            <option value="Active">Active</option>
                            <option value="On Leave">On Leave</option>
                        </select>
                    </div>
                </div>

                {/* Row 2 */}
                <div style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    marginBottom: '24px',
                    alignItems: 'flex-end'
                }}>
                    <div style={{ width: '25%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            First Name:
                        </label>
                        <input
                            type="text"
                            name="firstName"
                            value={formData.firstName}
                            onChange={handleInputChange}
                            placeholder="Jose"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: `1px solid ${errors.firstName ? '#EF4444' : '#D1D5DB'}`,
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                        {errors.firstName && (
                            <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.firstName}</span>
                        )}
                    </div>
                    
                    <div style={{ width: '25%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Middle Name:
                        </label>
                        <input
                            type="text"
                            name="middleName"
                            value={formData.middleName}
                            onChange={handleInputChange}
                            placeholder="Zabala"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                    </div>
                    
                    <div style={{ width: '25%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Last Name:
                        </label>
                        <input
                            type="text"
                            name="lastName"
                            value={formData.lastName}
                            onChange={handleInputChange}
                            placeholder="Madelo"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: `1px solid ${errors.lastName ? '#EF4444' : '#D1D5DB'}`,
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                        {errors.lastName && (
                            <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.lastName}</span>
                        )}
                    </div>
                    
                    <div style={{ width: '20%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Suffix:
                        </label>
                        <input
                            type="text"
                            name="suffix"
                            value={formData.suffix}
                            onChange={handleInputChange}
                            placeholder="Jr."
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                    </div>
                </div>

                {/* Row 3 */}
                <div style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    marginBottom: '24px',
                    alignItems: 'flex-end'
                }}>
                    <div style={{ width: '20%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Sex:
                        </label>
                        <select
                            name="sex"
                            value={formData.sex}
                            onChange={handleInputChange}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                        </select>
                    </div>
                    
                    <div style={{ width: '30%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Email Address:
                        </label>
                        <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            placeholder="jose.madelo@urios.edu.ph"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: `1px solid ${errors.email ? '#EF4444' : '#D1D5DB'}`,
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                        {errors.email && (
                            <span style={{ color: '#EF4444', fontSize: '12px' }}>{errors.email}</span>
                        )}
                    </div>
                    
                    <div style={{ width: '25%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Phone Number:
                        </label>
                        <input
                            type="tel"
                            name="phoneNumber"
                            value={formData.phoneNumber}
                            onChange={handleInputChange}
                            placeholder="+63 966 422 6382"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                    </div>
                    
                    <div style={{ width: '20%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Date of Birth:
                        </label>
                        <input
                            type="date"
                            name="dateOfBirth"
                            value={formData.dateOfBirth}
                            onChange={handleInputChange}
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                    </div>
                </div>

                {/* Row 4 */}
                <div style={{ 
                    display: 'flex', 
                    gap: '16px', 
                    marginBottom: '32px',
                    alignItems: 'flex-end'
                }}>
                    <div style={{ width: '100%' }}>
                        <label style={{ 
                            display: 'block', 
                            marginBottom: '8px', 
                            fontWeight: '500',
                            color: '#374151'
                        }}>
                            Address:
                        </label>
                        <input
                            type="text"
                            name="address"
                            value={formData.address}
                            onChange={handleInputChange}
                            placeholder="Purok Magdamayan, Agusan Pequeño Butuan City, Agusan Del Norte, Philippines"
                            style={{
                                width: '100%',
                                padding: '10px 14px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                fontSize: '14px',
                                background: 'white'
                            }}
                        />
                    </div>
                </div>

                {/* Submit Button */}
                <div style={{ 
                    display: 'flex', 
                    justifyContent: 'flex-end',
                    gap: '16px'
                }}>
                    <button
                        type="button"
                        onClick={onBack}
                        style={{
                            padding: '12px 24px',
                            border: '1px solid #D1D5DB',
                            borderRadius: '6px',
                            fontSize: '16px',
                            fontWeight: '500',
                            background: 'white',
                            color: '#374151',
                            cursor: 'pointer'
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            padding: '12px 32px',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '16px',
                            fontWeight: '500',
                            background: loading ? '#9CA3AF' : '#C4B5FD',
                            color: '#4C1D95',
                            cursor: loading ? 'not-allowed' : 'pointer'
                        }}
                    >
                        {loading ? 'Submitting...' : 'Submit'}
                    </button>
                </div>
            </form>
        </div>
    );
}
