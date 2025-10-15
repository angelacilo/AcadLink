import React, { useMemo, useState } from 'react';

export default function Archive({ onBack, courses, departments, academicYears, onRestore, onDelete, archiveType = 'department' }) {
    const [courseFilter, setCourseFilter] = useState('all');
    const [departmentFilter, setDepartmentFilter] = useState('all');
    const [academicYearFilter, setAcademicYearFilter] = useState('all');

    // Get archived items
    const archivedCourses = useMemo(() => courses.filter(c => c.archived), [courses]);
    const archivedDepartments = useMemo(() => departments.filter(d => d.archived), [departments]);
    const archivedAcademicYears = useMemo(() => academicYears.filter(a => a.archived), [academicYears]);

    // Filter archived items based on current filters
    const filteredItems = useMemo(() => {
        if (archiveType === 'course') {
            let filtered = archivedCourses;
            if (departmentFilter !== 'all') {
                filtered = filtered.filter(c => c.department === departmentFilter);
            }
            if (academicYearFilter !== 'all') {
                filtered = filtered.filter(c => c.academicYear === academicYearFilter);
            }
            return filtered;
        } else if (archiveType === 'department') {
            let filtered = archivedDepartments;
            if (departmentFilter !== 'all') {
                filtered = filtered.filter(d => d.name === departmentFilter);
            }
            if (courseFilter !== 'all') {
                filtered = filtered.filter(d => d.courses?.includes(courseFilter));
            }
            return filtered;
        } else {
            let filtered = archivedAcademicYears;
            if (academicYearFilter !== 'all') {
                filtered = filtered.filter(a => a.label === academicYearFilter);
            }
            return filtered;
        }
    }, [archiveType, courseFilter, departmentFilter, academicYearFilter, archivedCourses, archivedDepartments, archivedAcademicYears]);

    const hasArchivedItems = archivedCourses.length > 0 || archivedDepartments.length > 0 || archivedAcademicYears.length > 0;

    return (
        <div style={{ width: '100%', minHeight: '100vh', background: 'white' }}>
            {/* Header - Full Width Purple */}
            <div style={{
                background: '#C8B6E2',
                padding: '20px 40px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                width: '100%',
                boxSizing: 'border-box'
            }}>
                <button 
                    onClick={onBack}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        fontSize: '24px',
                        cursor: 'pointer',
                        color: 'white',
                        padding: '4px'
                    }}
                >
                    ←
                </button>
                <h1 style={{ color: 'white', margin: 0, fontSize: '24px', fontWeight: '600' }}>
                    Archive
                </h1>
            </div>

            {/* Main Content Area - Full Width White */}
            <div style={{ 
                background: 'white', 
                padding: '24px 40px 40px 40px',
                width: '100%',
                boxSizing: 'border-box',
                minHeight: 'calc(100vh - 72px)'
            }}>
                {/* Filter Section */}
                <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '16px', 
                    marginBottom: '40px'
                }}>
                    <div style={{ fontSize: '20px', color: '#666' }}>🔽</div>
                    
                    {archiveType === 'academic-year' && (
                        <select 
                            value={academicYearFilter} 
                            onChange={e => setAcademicYearFilter(e.target.value)}
                            style={{
                                padding: '8px 16px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                background: 'white',
                                fontSize: '14px',
                                minWidth: '180px'
                            }}
                        >
                            <option value="all">All Academic Year</option>
                            {archivedAcademicYears.map(ay => (
                                <option key={ay.id} value={ay.label}>{ay.label}</option>
                            ))}
                        </select>
                    )}

                    {archiveType === 'course' && (
                        <>
                            <select 
                                value={courseFilter} 
                                onChange={e => setCourseFilter(e.target.value)}
                                style={{
                                    padding: '8px 16px',
                                    border: '1px solid #D1D5DB',
                                    borderRadius: '6px',
                                    background: 'white',
                                    fontSize: '14px',
                                    minWidth: '150px'
                                }}
                            >
                                <option value="all">All Course</option>
                                {archivedCourses.map(c => (
                                    <option key={c.id} value={c.name}>{c.name}</option>
                                ))}
                            </select>
                            <select 
                                value={academicYearFilter} 
                                onChange={e => setAcademicYearFilter(e.target.value)}
                                style={{
                                    padding: '8px 16px',
                                    border: '1px solid #D1D5DB',
                                    borderRadius: '6px',
                                    background: 'white',
                                    fontSize: '14px',
                                    minWidth: '180px'
                                }}
                            >
                                <option value="all">All Academic Year</option>
                                {archivedAcademicYears.map(ay => (
                                    <option key={ay.id} value={ay.label}>{ay.label}</option>
                                ))}
                            </select>
                        </>
                    )}

                    {archiveType === 'department' && (
                        <>
                            <select 
                                value={departmentFilter} 
                                onChange={e => setDepartmentFilter(e.target.value)}
                                style={{
                                    padding: '8px 16px',
                                    border: '1px solid #D1D5DB',
                                    borderRadius: '6px',
                                    background: 'white',
                                    fontSize: '14px',
                                    minWidth: '150px'
                                }}
                            >
                                <option value="all">All Department</option>
                                {archivedDepartments.map(d => (
                                    <option key={d.id} value={d.name}>{d.name}</option>
                                ))}
                            </select>
                            <select 
                                value={courseFilter} 
                                onChange={e => setCourseFilter(e.target.value)}
                                style={{
                                    padding: '8px 16px',
                                    border: '1px solid #D1D5DB',
                                    borderRadius: '6px',
                                    background: 'white',
                                    fontSize: '14px',
                                    minWidth: '150px'
                                }}
                            >
                                <option value="all">All Course</option>
                                {archivedCourses.map(c => (
                                    <option key={c.id} value={c.name}>{c.name}</option>
                                ))}
                            </select>
                        </>
                    )}
                </div>

                {/* Content Area */}
                {!hasArchivedItems ? (
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 'calc(100vh - 200px)',
                        textAlign: 'center'
                    }}>
                        {/* Archive Icon */}
                        <div style={{
                            width: '120px',
                            height: '100px',
                            border: '3px solid #C8B6E2',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: '24px',
                            background: 'white'
                        }}>
                            <div style={{
                                fontSize: '48px',
                                color: '#C8B6E2'
                            }}>
                                ↓
                            </div>
                        </div>
                        
                        {/* Title */}
                        <h2 style={{
                            fontSize: '28px',
                            fontWeight: '600',
                            color: '#4C1D95',
                            margin: '0 0 12px 0'
                        }}>
                            Welcome to your Archive!
                        </h2>
                        
                        {/* Subtitle */}
                        <p style={{
                            color: '#6B7280',
                            margin: 0,
                            fontSize: '16px',
                            fontWeight: '400',
                            maxWidth: '600px',
                            lineHeight: '1.5'
                        }}>
                            No archived items yet. Start archiving to keep your important files organized.
                        </p>
                    </div>
                ) : (
                    <div>
                        {/* Items Table */}
                        {filteredItems.length > 0 ? (
                            <div style={{
                                background: 'white',
                                borderRadius: '12px',
                                border: '1px solid #e6e6f2',
                                overflow: 'hidden',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                            }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ background: '#f8f9fa' }}>
                                            {archiveType === 'academic-year' && (
                                                <>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Academic Year</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Semester</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Start Date</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>End Date</th>
                                                </>
                                            )}
                                            {archiveType === 'course' && (
                                                <>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Course Code</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Course Name</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Department</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Credits</th>
                                                </>
                                            )}
                                            {archiveType === 'department' && (
                                                <>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Department Code</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Department Name</th>
                                                    <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Department Head</th>
                                                </>
                                            )}
                                            <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredItems.map(item => (
                                            <tr key={item.id} style={{ borderTop: '1px solid #e6e6ef' }}>
                                                {archiveType === 'academic-year' && (
                                                    <>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '140px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '100px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '120px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '120px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                    </>
                                                )}

                                                {archiveType === 'course' && (
                                                    <>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '90px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '180px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '160px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '60px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                    </>
                                                )}

                                                {archiveType === 'department' && (
                                                    <>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '120px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '220px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                        <td style={{ padding: '18px 20px' }}>
                                                            <div style={{ height: '16px', width: '160px', background: '#E5E7EB', borderRadius: '4px' }}></div>
                                                        </td>
                                                    </>
                                                )}

                                                <td style={{ padding: '18px 20px' }}>
                                                    <button
                                                        onClick={() => onRestore(archiveType, item.id)}
                                                        style={{
                                                            padding: '8px 16px',
                                                            background: '#22c55e',
                                                            color: 'white',
                                                            border: 'none',
                                                            borderRadius: '6px',
                                                            cursor: 'pointer',
                                                            fontSize: '14px',
                                                            fontWeight: '500'
                                                        }}
                                                    >
                                                        Restore
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minHeight: '300px',
                                textAlign: 'center'
                            }}>
                                <div style={{
                                    fontSize: '48px',
                                    color: '#C8B6E2',
                                    marginBottom: '16px'
                                }}>
                                    📦
                                </div>
                                <h3 style={{
                                    fontSize: '20px',
                                    fontWeight: '600',
                                    color: '#4C1D95',
                                    margin: '0 0 8px 0'
                                }}>
                                    No items found
                                </h3>
                                <p style={{
                                    color: '#6B7280',
                                    margin: 0,
                                    fontSize: '14px'
                                }}>
                                    Try adjusting your filters to see archived items.
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}