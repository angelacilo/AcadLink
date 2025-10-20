import React, { useMemo, useState, useEffect, useRef } from 'react';
import EditStudent from './EditStudent';
import SuccessNotification from '../SuccessNotification';

export default function Students() {
    const [query, setQuery] = useState('');
    const [department, setDepartment] = useState('All Department');
    const [course, setCourse] = useState('All Course');
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [addLoading, setAddLoading] = useState(false);
    const [addErrors, setAddErrors] = useState({});
    const [form, setForm] = useState({
        studentId: '',
        firstName: '',
        middleName: '',
        lastName: '',
        suffix: '',
        sex: '',
        email: '',
        phoneNumber: '',
        dateOfBirth: '',
        address: '',
        departmentName: '',
        courseName: '',
        departmentId: null,
        courseId: null,
        academicYearId: null,
        status: '',
        yearLevel: ''
    });
    const [showSuccess, setShowSuccess] = useState(false);
    const [successTitle, setSuccessTitle] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [showArchive, setShowArchive] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [editingId, setEditingId] = useState(null);
    const [showEditForm, setShowEditForm] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    // Removed Add Course modal state

    // Prevent state updates on unmounted component
    const isMounted = useRef(true);
    useEffect(() => {
        return () => { isMounted.current = false; };
    }, []);

    // Helpers
    const coalesce = (...vals) => {
        for (let i = 0; i < vals.length; i++) {
            const v = vals[i];
            if (v !== null && v !== undefined) return v;
        }
        return undefined;
    };
    const normalizeStudent = (s) => {
        if (!s || typeof s !== 'object') return null;
        const id = coalesce(s.student_id, s.id, s.studentId, s.StudentID, Date.now());
        const first = coalesce(s.first_name, s.firstName, s.firstname, s.fname, '');
        const middle = coalesce(s.middle_name, s.middleName, s.middlename, s.mname, '');
        const last = coalesce(s.last_name, s.lastName, s.lastname, s.lname, '');
        const email = coalesce(s.email_address, s.email, s.emailAddress, '');
        const dept = coalesce(s.department_name, s.departmentName, s.department, (s.department && s.department.name), '');
        const course = coalesce(s.course_name, s.courseName, s.course, (s.course && s.course.name), '');
        const status = String(coalesce(s.status, 'active')).toLowerCase();
        const year = coalesce(s.year_level, s.yearLevel, s.year, '');
        return {
            student_id: id,
            first_name: first,
            middle_name: middle,
            last_name: last,
            suffix: coalesce(s.suffix, s.Suffix, null),
            sex: coalesce(s.sex, s.gender, null),
            email_address: email,
            phone_number: coalesce(s.phone_number, s.phoneNumber, s.contact, null),
            date_of_birth: coalesce(s.date_of_birth, s.birthdate, s.dateOfBirth, null),
            address: coalesce(s.address, null),
            department_name: dept,
            course_name: course,
            status: status,
            year_level: year
        };
    };
 
    const handleBackFromEdit = () => {
        setShowEditForm(false);
        setSelectedStudent(null);
    };

    const handleEditSuccess = () => {
        setShowEditForm(false);
        setSelectedStudent(null);
        setSuccessTitle('Student Updated');
        setSuccessMessage('Changes have been saved successfully.');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 1600);
        fetchStudents();
    };
    const coerceArray = (raw) => {
        if (Array.isArray(raw)) return raw;
        if (raw && Array.isArray(raw.data)) return raw.data;
        if (raw && raw.data && Array.isArray(raw.data.items)) return raw.data.items;
        if (raw && Array.isArray(raw.items)) return raw.items;
        if (raw && Array.isArray(raw.students)) return raw.students;
        if (raw && raw.result && Array.isArray(raw.result)) return raw.result;
        if (raw && raw.records && Array.isArray(raw.records)) return raw.records;
        return [];
    };

    const openEdit = (row) => {
        if (!row) return;
        setSelectedStudent(row);
        setShowEditForm(true);
    };

    // Normalizers for filters from Settings
    const pickCourseNames = (list) => {
        const map = new Map();
        for (const c of (Array.isArray(list) ? list : [])) {
            if (!c || c.archived) continue;
            const raw = (c.name || c.course_name || c.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = label.toLowerCase();
            if (!map.has(key)) map.set(key, label);
        }
        return ['All Course', ...Array.from(map.values())];
    };
    const pickDepartmentNames = (list) => {
        const map = new Map();
        for (const d of (Array.isArray(list) ? list : [])) {
            if (!d || d.archived) continue;
            const raw = (d.name || d.department_name || d.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = label.toLowerCase();
            if (!map.has(key)) map.set(key, label);
        }
        return ['All Department', ...Array.from(map.values())];
    };

    // Settings-powered course mapping for dependent filtering
    const [settingsCourses, setSettingsCourses] = useState([]); // [{ name, department }]
    const normalizeSettingsCourses = (list) => {
        const out = [];
        for (const c of (Array.isArray(list) ? list : [])) {
            if (!c || c.archived) continue;
            const name = (c.name || c.course_name || c.code || '').toString().trim();
            const dept = (c.department || c.department_name || '').toString().trim();
            if (!name) continue;
            out.push({ name, department: dept });
        }
        return out;
    };
    const buildCourseFilterOptions = (deptName, settingsList, apiOpts) => {
        const wantAll = !deptName || deptName === 'All Department';
        const items = new Set();
        if (Array.isArray(settingsList) && settingsList.length) {
            const target = (deptName || '').toLowerCase().trim();
            for (const c of settingsList) {
                const cDept = (c.department || '').toLowerCase().trim();
                if (wantAll || cDept === target) items.add(c.name);
            }
        } else if (Array.isArray(apiOpts) && apiOpts.length) {
            for (const o of apiOpts) items.add(o.name);
        }
        return ['All Course', ...Array.from(items.values())];
    };

    // ID option stores for form selects
    const [deptOptions, setDeptOptions] = useState([]); // [{id,name}]
    const [courseOptions, setCourseOptions] = useState([]); // [{id,name}]
    const [yearOptions, setYearOptions] = useState([]); // [{id,name}]

    // Fetch data
    useEffect(() => {
        fetchStudents();
        fetchCourses();
        fetchDepartments();
        fetchAcademicYears();
        // Listen for settings updates (courses/departments/academicYears)
        const handler = (e) => {
            const detail = e.detail || {};
            if (Array.isArray(detail.courses)) {
                const normalized = normalizeSettingsCourses(detail.courses);
                setSettingsCourses(normalized);
                // Update top filter
                setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
                if (!buildCourseFilterOptions(department, normalized, courseOptions).includes(course)) setCourse('All Course');
                // Update Add form course options directly from settings (id intentionally null to avoid sending fake IDs)
                const opts = detail.courses.filter(Boolean).map((c, idx) => ({
                    id: null,
                    name: (c.name || c.course_name || c.code || '').toString(),
                    departmentId: null,
                    departmentName: (c.department || c.department_name || '').toString(),
                    __key: `sc::${idx}`
                })).filter(o => o.name);
                if (opts.length) setCourseOptions(prev => (prev && prev.length ? prev : opts));
            }
            if (Array.isArray(detail.departments)) {
                setDepartments(pickDepartmentNames(detail.departments));
                const opts = detail.departments.filter(Boolean).map((d, idx) => ({
                    id: d.id ?? d.department_id ?? (idx + 1),
                    name: (d.name || d.department_name || d.code || '').toString()
                })).filter(o => o.name);
                if (opts.length) {
                    setDeptOptions(prev => {
                        const by = new Map((Array.isArray(prev)?prev:[]).map(o => [String((o.name||'').trim().toLowerCase()), o]));
                        for (const o of opts) {
                            const k = String((o.name||'').trim().toLowerCase());
                            if (!by.has(k)) by.set(k, o);
                        }
                        return Array.from(by.values());
                    });
                }
            }
            if (Array.isArray(detail.academicYears)) {
                // Build yearOptions directly from settings if backend not available
                const opts = detail.academicYears.filter(Boolean).map((a, idx) => ({
                    id: a.id ?? (idx + 1),
                    name: (a.label || a.name || '').toString()
                })).filter(o => o.name);
                if (opts.length) setYearOptions(prev => (prev && prev.length ? prev : opts));
                // Prefer Active AY from settings if present
                const active = detail.academicYears.find(a => String(a.status || '').toLowerCase() === 'active');
                if (active) {
                    setForm(prev => {
                        const match = (y)=> (y.name||'').trim() === (active.label||'').trim();
                        const id = (yOpts)=> (yOpts.find(match)?.id) || prev.academicYearId;
                        return { ...prev, academicYearId: id((typeof yearOptions!== 'undefined') ? yearOptions : []) };
                    });
                }
            }
        };
        window.addEventListener('settings-updated', handler);
        const onStorage = (ev) => {
            if (!ev) return;
            try {
                if (ev.key === 'settings_courses') {
                    const val = JSON.parse(ev.newValue || 'null');
                    if (Array.isArray(val)) {
                        const normalized = normalizeSettingsCourses(val);
                        setSettingsCourses(normalized);
                        setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
                        if (!buildCourseFilterOptions(department, normalized, courseOptions).includes(course)) setCourse('All Course');
                    }
                } else if (ev.key === 'settings_departments') {
                    const val = JSON.parse(ev.newValue || 'null');
                    if (Array.isArray(val)) {
                        setDepartments(pickDepartmentNames(val));
                        const opts = val.filter(Boolean).map((d, idx) => ({
                            id: d.id ?? d.department_id ?? (idx + 1),
                            name: (d.name || d.department_name || d.code || '').toString()
                        })).filter(o => o.name);
                        if (opts.length) {
                            setDeptOptions(prev => {
                                const by = new Map((Array.isArray(prev)?prev:[]).map(o => [String((o.name||'').trim().toLowerCase()), o]));
                                for (const o of opts) {
                                    const k = String((o.name||'').trim().toLowerCase());
                                    if (!by.has(k)) by.set(k, o);
                                }
                                return Array.from(by.values());
                            });
                        }
                    }
                }
            } catch(_) {}
        };
        const onFocus = () => {
            try {
                const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
                if (Array.isArray(savedCourses)) {
                    const normalized = normalizeSettingsCourses(savedCourses);
                    setSettingsCourses(normalized);
                    setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
                    if (!buildCourseFilterOptions(department, normalized, courseOptions).includes(course)) setCourse('All Course');
                }
            } catch(_) {}
            try {
                const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(savedDepartments)) {
                    setDepartments(pickDepartmentNames(savedDepartments));
                    const opts = savedDepartments.filter(Boolean).map((d, idx) => ({
                        id: d.id ?? d.department_id ?? (idx + 1),
                        name: (d.name || d.department_name || d.code || '').toString()
                    })).filter(o => o.name);
                    if (opts.length) {
                        setDeptOptions(prev => {
                            const by = new Map((Array.isArray(prev)?prev:[]).map(o => [String((o.name||'').trim().toLowerCase()), o]));
                            for (const o of opts) {
                                const k = String((o.name||'').trim().toLowerCase());
                                if (!by.has(k)) by.set(k, o);
                            }
                            return Array.from(by.values());
                        });
                    }
                }
            } catch(_) {}
            try {
                const savedAY = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');
                if (Array.isArray(savedAY)) {
                    // Once backend yearOptions are loaded, filter to match labels
                    setYearOptions(prev => {
                        if (!prev || !prev.length) return prev;
                        const labels = new Set(savedAY.map(a => (a.label || a.name || '').trim()));
                        const filtered = prev.filter(y => labels.has((y.name || '').trim()));
                        return filtered.length ? filtered : prev;
                    });
                    const active = savedAY.find(a => String(a.status || '').toLowerCase() === 'active');
                    if (active) {
                        setForm(prev => {
                            const match = (y)=> (y.name||'').trim() === (active.label||'').trim();
                            const id = (yOpts)=> (yOpts.find(match)?.id) || prev.academicYearId;
                            return { ...prev, academicYearId: id((typeof yearOptions!== 'undefined') ? yearOptions : []) };
                        });
                    }
                }
            } catch(_) {}
        };
        window.addEventListener('storage', onStorage);
        window.addEventListener('focus', onFocus);
        // Prime from localStorage when available
        try {
            const savedCourses = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
            const savedAY = JSON.parse(localStorage.getItem('settings_academicYears') || 'null');
            if (Array.isArray(savedCourses)) {
                const normalized = normalizeSettingsCourses(savedCourses);
                setSettingsCourses(normalized);
                setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
            }
            if (Array.isArray(savedDepartments)) setDepartments(pickDepartmentNames(savedDepartments));
            if (Array.isArray(savedAY)) {
                // Defer filtering until backend yearOptions fetched; set default AY once fetchAcademicYears finishes
                const active = savedAY.find(a => String(a.status || '').toLowerCase() === 'active');
                if (active) {
                    // After fetchAcademicYears we will select matching label
                    const selectActiveAfterFetch = () => {
                        if (!isMounted.current) return;
                        setYearOptions(prev => {
                            if (!prev || !prev.length) return prev;
                            const match = prev.find(y => (y.name||'').trim() === (active.label||'').trim());
                            if (match) setForm(p => ({ ...p, academicYearId: match.id }));
                            return prev;
                        });
                    };
                    // Small timeout to run after initial fetchAcademicYears
                    var __tid = setTimeout(selectActiveAfterFetch, 0);
                }
            }
        } catch(_) {}
        return () => {
            window.removeEventListener('settings-updated', handler);
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('focus', onFocus);
            try { if (typeof __tid !== 'undefined') clearTimeout(__tid); } catch(_) {}
        };
    }, []);

    const fetchStudents = async () => {
        try {
            if (isMounted.current) setLoading(true);
            let apiList = [];
            try {
                const response = await fetch('/api/students', {
                    credentials: 'include',
                    headers: {
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    }
                });
                if (response.ok) {
                    let raw = null;
                    try { raw = await response.json(); } catch(_) { raw = []; }
                    const arr = coerceArray(raw);
                    apiList = arr.map(normalizeStudent).filter(Boolean);
                }
            } catch (_) {}

            // Local fallback
            let localList = [];
            try {
                const saved = JSON.parse(localStorage.getItem('students_local') || '[]');
                if (Array.isArray(saved)) localList = saved;
            } catch (_) {}

            // Merge API + local (prefer API items by id)
            const byId = new Map();
            for (const s of Array.isArray(apiList) ? apiList : []) {
                const key = (s.student_id !== null && s.student_id !== undefined) ? s.student_id : `${s.first_name}|${s.email_address}`;
                byId.set(key, s);
            }
            for (const s of localList) {
                const norm = normalizeStudent(s) || s;
                const key = coalesce(norm.student_id, `${norm.first_name}|${norm.email_address}`);
                if (!byId.has(key)) byId.set(key, norm);
            }
            if (isMounted.current) setStudents(Array.from(byId.values()));
        } catch (err) {
            if (isMounted.current) setError(err.message);
            console.error('Error fetching students:', err);
        } finally {
            if (isMounted.current) setLoading(false);
        }
    };

    const fetchCourses = async () => {
        // 1) Prefer Settings.js data for the filter dropdown
        let hasLocalCourses = false;
        try {
            const saved = JSON.parse(localStorage.getItem('settings_courses') || 'null');
            if (Array.isArray(saved) && saved.length) {
                const normalized = normalizeSettingsCourses(saved);
                setSettingsCourses(normalized);
                setCourses(buildCourseFilterOptions(department, normalized, []));
                hasLocalCourses = true;
            }
        } catch(_) {}

        // 2) Still try backend for Add Student form select (IDs), fallback-safe for filter if no local
        try {
            const resp = await fetch('/api/courses', { credentials: 'include' });
            if (!resp.ok) throw new Error('Failed to load courses');
            const data = await resp.json();
            const parsed = (Array.isArray(data) ? data : []);
            const options = parsed.map(c => ({
                id: c.course_id ?? c.id ?? null,
                name: c.course_name ?? c.name ?? c.code ?? '',
                departmentId: c.department_id ?? c.departmentId ?? null,
                departmentName: c.department_name ?? c.department ?? c.departmentName ?? '',
                __key: String(c.course_id ?? c.id ?? c.code ?? c.name ?? Math.random())
            }));
            if (options.length) {
                if (isMounted.current) setCourseOptions(options);
                if (!hasLocalCourses && isMounted.current) {
                    setCourses(buildCourseFilterOptions(department, settingsCourses, options));
                }
            } else {
                // Backend is reachable but empty: fallback
                throw new Error('No courses in API');
            }
        } catch(_) {
            // Fallback to local settings as selectable options for the form
            try {
                const saved = JSON.parse(localStorage.getItem('settings_courses') || '[]');
                if (Array.isArray(saved) && saved.length) {
                    const options = saved.filter(Boolean).map((c, idx) => ({
                        id: c.id ?? null,
                        name: c.name ?? c.course_name ?? c.code ?? '',
                        departmentId: c.department_id ?? null,
                        departmentName: c.department ?? c.department_name ?? '',
                        __key: `name::${c.name ?? c.code ?? idx}`
                    }));
                    if (isMounted.current) setCourseOptions(options);
                } else {
                    // Final default seeds (mirror Settings.js initial values)
                    const seed = [{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program', __key: 'seed:bsit' }];
                    if (isMounted.current) setCourseOptions(seed);
                }
            } catch(___) {
                // Final default seeds if parsing fails
                const seed = [{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program', __key: 'seed:bsit' }];
                if (isMounted.current) setCourseOptions(seed);
            }
            if (!hasLocalCourses) {
                try {
                    const saved = JSON.parse(localStorage.getItem('settings_courses') || '[]');
                    if (Array.isArray(saved) && saved.length) {
                        const normalized = normalizeSettingsCourses(saved);
                        if (isMounted.current) setSettingsCourses(normalized);
                        if (isMounted.current) setCourses(buildCourseFilterOptions(department, normalized, []));
                    }
                    else if (isMounted.current) setCourses(buildCourseFilterOptions(department, [{ name: 'Bachelor Of Science In Information Technology', department: 'Computer Studies Program' }], []));
                } catch(__) {
                    if (isMounted.current) setCourses(buildCourseFilterOptions(department, [{ name: 'Bachelor Of Science In Information Technology', department: 'Computer Studies Program' }], []));
                }
            }
        }
    };

    // Recompute course filter when department or sources change
    useEffect(() => {
        const next = buildCourseFilterOptions(department, settingsCourses, courseOptions);
        setCourses(next);
        if (!next.includes(course)) setCourse('All Course');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [department, settingsCourses, courseOptions]);

    // Filter Course options for Add/Edit form by selected department
    const formCourseOptions = useMemo(() => {
        const deptId = form.departmentId;
        const deptName = (deptOptions.find(o => o.id === deptId)?.name || '').trim().toLowerCase();
        if (!deptId) return courseOptions;
        return courseOptions.filter(o => {
            const byId = (o.departmentId != null && o.departmentId === deptId);
            const byName = ((o.departmentName || '').trim().toLowerCase() === deptName);
            return byId || byName;
        });
    }, [form.departmentId, deptOptions, courseOptions]);

    const fetchDepartments = async () => {
        try {
            const resp = await fetch('/api/departments', { credentials: 'include' });
            if (!resp.ok) throw new Error('Failed to load departments');
            const data = await resp.json();
            // Accept both shapes: {department_id, department_name} or {id, name}
            const options = (Array.isArray(data) ? data : []).map((d, idx) => ({
                id: d.department_id ?? d.id ?? (idx + 1),
                name: d.department_name ?? d.name ?? d.code ?? ''
            })).filter(o => o.name);
            if (isMounted.current) setDeptOptions(options);
            if (isMounted.current) setDepartments(['All Department', ...options.map(o => o.name)]);
        } catch(_) {
            // Fallback to Settings stored departments
            try {
                const saved = JSON.parse(localStorage.getItem('settings_departments') || '[]');
                const options = (Array.isArray(saved) ? saved : []).map((d, idx) => ({
                    id: d.id ?? d.department_id ?? (idx + 1),
                    name: d.name ?? d.department_name ?? ''
                })).filter(o => o.name);
                if (options.length) {
                    if (isMounted.current) setDeptOptions(options);
                    if (isMounted.current) setDepartments(['All Department', ...options.map(o => o.name)]);
                } else {
                    // Final default department seed
                    const seed = [{ id: 1, name: 'Computer Studies Program' }];
                    if (isMounted.current) setDeptOptions(seed);
                    if (isMounted.current) setDepartments(['All Department', ...seed.map(o => o.name)]);
                }
            } catch(__) {
                const seed = [{ id: 1, name: 'Computer Studies Program' }];
                if (isMounted.current) setDeptOptions(seed);
                if (isMounted.current) setDepartments(['All Department', ...seed.map(o => o.name)]);
            }
        }
    };

    const fetchAcademicYears = async () => {
        try {
            const resp = await fetch('/api/academic-years', { credentials: 'include' });
            if (!resp.ok) throw new Error('Failed to load academic years');
            const data = await resp.json();
            const parsed = (Array.isArray(data) ? data : []);
            const options = parsed.map(y => ({
                id: y.academic_year_id ?? y.id ?? null,
                name: y.school_year ?? y.academic_year ?? y.label ?? y.name ?? ''
            }));
            if (options.length) {
                if (isMounted.current) setYearOptions(options);
                // Set default academic year if not set
                if (isMounted.current) setForm(prev => prev.academicYearId ? prev : { ...prev, academicYearId: (options[0]?.id ?? null) });
            } else {
                // Reachable but empty -> fallback
                throw new Error('No academic years in API');
            }
        } catch(_) {
            // Fallback to settings from localStorage so the UI still shows choices
            try {
                const savedAY = JSON.parse(localStorage.getItem('settings_academicYears') || '[]');
                const options = (Array.isArray(savedAY) ? savedAY : []).map((a, idx) => ({
                    id: a.id ?? idx + 1,
                    name: a.label ?? a.name ?? ''
                }));
                if (options.length) {
                    if (isMounted.current) setYearOptions(options);
                    if (isMounted.current) setForm(prev => prev.academicYearId ? prev : { ...prev, academicYearId: (options[0]?.id ?? null) });
                } else {
                    // Final default AY seed
                    const seed = [{ id: 1, name: '2025 - 2026' }];
                    if (isMounted.current) setYearOptions(seed);
                    if (isMounted.current) setForm(prev => prev.academicYearId ? prev : { ...prev, academicYearId: 1 });
                }
            } catch(__) {
                const seed = [{ id: 1, name: '2025 - 2026' }];
                if (isMounted.current) setYearOptions(seed);
                if (isMounted.current) setForm(prev => prev.academicYearId ? prev : { ...prev, academicYearId: 1 });
            }
        }
    };

    const handleArchive = async (id) => {
        // Optimistic UI: move to archive immediately
        setStudents(prev => prev.map(s => s.student_id === id ? { ...s, status: 'archived' } : s));
        try {
            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
            const list = Array.isArray(local) ? local : [];
            const map = new Map(list.map(p => [
                (p.student_id !== null && p.student_id !== undefined) ? p.student_id : `${p.first_name}|${p.email_address}`,
                p
            ]));
            for (const [k, v] of map) { if (v.student_id === id) { map.set(k, { ...v, status: 'archived' }); break; } }
            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
        } catch(_) {}
        // Fire API in background; do not block UX
        try {
            const response = await fetch(`/api/students/${id}/archive`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                credentials: 'include'
            });
            if (!response.ok) throw new Error('Failed to archive');
        } catch (err) {
            console.warn('Archive API failed; kept local archived state:', err);
        }
    };

    const handleRestore = async (id) => {
        // Optimistic UI: restore immediately
        setStudents(prev => prev.map(s => s.student_id === id ? { ...s, status: 'active' } : s));
        try {
            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
            const list = Array.isArray(local) ? local : [];
            const map = new Map(list.map(p => [
                (p.student_id !== null && p.student_id !== undefined) ? p.student_id : `${p.first_name}|${p.email_address}`,
                p
            ]));
            for (const [k, v] of map) { if (v.student_id === id) { map.set(k, { ...v, status: 'active' }); break; } }
            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
        } catch(_) {}
        setShowArchive(false);
        // Fire API in background
        try {
            const response = await fetch(`/api/students/${id}/restore`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                credentials: 'include'
            });
            if (!response.ok) throw new Error('Failed to restore');
        } catch (err) {
            console.warn('Restore API failed; kept local restored state:', err);
        }
    };

    const filtered = useMemo(() => {
        const depKey = department.toLowerCase().trim();
        const courseKey = course.toLowerCase().trim();
        return students.filter(r =>
            (String(r.status || '').toLowerCase() !== 'archived') &&
            (course === 'All Course' || (r.course_name || '').toLowerCase().trim() === courseKey) &&
            (department === 'All Department' || (r.department_name || '').toLowerCase().trim() === depKey) &&
            (query.trim() === '' || 
             `${r.first_name} ${r.middle_name || ''} ${r.last_name}`.toLowerCase().includes(query.toLowerCase()) ||
             (r.email_address||'').toLowerCase().includes(query.toLowerCase()))
        );
    }, [query, course, department, students]);

    const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const paginated = filtered.slice(startIndex, startIndex + itemsPerPage);

    const archivedList = useMemo(() => students.filter(s => s.status === 'archived'), [students]);
    const archivedFiltered = useMemo(() => {
        const depKey = department.toLowerCase().trim();
        const courseKey = course.toLowerCase().trim();
        return archivedList.filter(r =>
            (course === 'All Course' || (r.course_name || '').toLowerCase().trim() === courseKey) &&
            (department === 'All Department' || (r.department_name || '').toLowerCase().trim() === depKey)
        );
    }, [archivedList, course, department]);

    const StatusPill = ({ value }) => {
        const v = String(value || '').toLowerCase();
        let label = 'Active';
        let color = '#10B981'; // green
        if (v === 'archived') { label = 'Archived'; color = '#9CA3AF'; }
        else if (v === 'continuing') { label = 'Continuing'; color = '#34D399'; }
        else if (v === 'returnee') { label = 'Returnee'; color = '#F59E0B'; }
        else if (v === 'dropped') { label = 'Dropped'; color = '#EF4444'; }
        else if (v === 'active') { label = 'Active'; color = '#10B981'; }
        return <span style={{ color, fontWeight: 600 }}>{label}</span>;
    };

    const formatName = (student) => {
        const name = `${student.first_name} ${student.middle_name || ''} ${student.last_name}`.trim();
        const suffix = student.suffix ? ` ${student.suffix}` : '';
        return name + suffix;
    };

    if (showEditForm && selectedStudent) {
        return (
            <EditStudent
                record={selectedStudent}
                onBack={handleBackFromEdit}
                onSuccess={handleEditSuccess}
            />
        );
    }

    // Dedicated Add Student page (match Faculty pattern)
    if (showAddForm) {
        return (
            <div style={{ padding: '40px 64px', background: 'white', minHeight: '100vh' }}>
                <div style={{ margin: '0 auto', maxWidth: '1100px' }}>
                    <h2 style={{ color: '#3b3561', fontSize: '24px', marginBottom: '8px' }}>{editingId ? 'Edit Student' : 'Add Student'}</h2>
                    <div className="subtitle" style={{ color: '#6e6b80', marginBottom: '40px' }}>{editingId ? 'Update information' : 'Enter student details to add them to the system'}</div>
                </div>
                <div className="card" style={{ background:'#fff', borderRadius:12, boxShadow:'0 2px 8px rgba(0,0,0,0.05)', padding:'36px 48px', maxWidth: '1100px', margin:'0 auto' }}>
                    <form onSubmit={async (e)=>{
                        e.preventDefault();
                        const errs = {};
                        if (!form.firstName.trim()) errs.firstName = 'First name is required';
                        if (!form.lastName.trim()) errs.lastName = 'Last name is required';
                        if (!form.email.trim()) errs.email = 'Email is required';
                        if (!form.departmentId) errs.departmentName = 'Department is required';
                        if (!form.courseId && !form.courseName) errs.courseName = 'Course is required';
                        if (!form.academicYearId) errs.academicYearId = 'Academic Year is required';
                        setAddErrors(errs);
                        if (Object.keys(errs).length) return;
                        setAddLoading(true);
                        try {
                            const meta = document.querySelector('meta[name="csrf-token"]');
                            const csrf = meta ? meta.getAttribute('content') : undefined;
                            const payload = {
                                student_id: form.studentId || undefined,
                                first_name: form.firstName,
                                middle_name: form.middleName,
                                last_name: form.lastName,
                                suffix: form.suffix || null,
                                sex: form.sex || null,
                                email_address: form.email,
                                phone_number: form.phoneNumber || null,
                                date_of_birth: form.dateOfBirth || null,
                                address: form.address || null,
                                department_id: form.departmentId,
                                department_name: form.departmentName || undefined,
                                course_id: form.courseId || undefined,
                                course_name: form.courseName || undefined,
                                academic_year_id: form.academicYearId,
                                status: (form.status || 'Active').toLowerCase(),
                                year_level: form.yearLevel || null
                            };
                            if (editingId) {
                                const resp = await fetch(`/api/students/${editingId}`, {
                                    method: 'PUT',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {})
                                    },
                                    credentials: 'include',
                                    body: JSON.stringify(payload)
                                });
                                if (!resp.ok) throw new Error('Failed to update student');
                                try {
                                    let updated = null;
                                    try {
                                        const updatedRaw = await resp.json();
                                        updated = Array.isArray(updatedRaw) ? updatedRaw[0] : ((updatedRaw && updatedRaw.data) || updatedRaw);
                                    } catch(_) { updated = null; }
                                    const norm = normalizeStudent(updated) || normalizeStudent({ ...payload, student_id: editingId }) || null;
                                    if (norm) {
                                        setStudents(prev => prev.map(p => (p.student_id === editingId ? norm : p)));
                                        try {
                                            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
                                            const list = Array.isArray(local) ? local : [];
                                            const map = new Map(list.map(p => [
                                                (p.student_id !== null && p.student_id !== undefined) ? p.student_id : `${p.first_name}|${p.email_address}`,
                                                p
                                            ]));
                                            map.set(editingId, { ...(map.get(editingId) || {}), ...norm });
                                            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
                                        } catch(_) {}
                                    }
                                } catch(_) {
                                    await fetchStudents();
                                }
                            } else {
                                const resp = await fetch('/api/students', {
                                    method: 'POST',
                                    headers: {
                                        'Content-Type': 'application/json',
                                        ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {})
                                    },
                                    credentials: 'include',
                                    body: JSON.stringify(payload)
                                });
                                if (!resp.ok) throw new Error('Failed to add student');
                                try {
                                    let created = null;
                                    try {
                                        const createdRaw = await resp.json();
                                        created = Array.isArray(createdRaw) ? createdRaw[0] : ((createdRaw && createdRaw.data) || createdRaw);
                                    } catch(_) { created = null; }
                                    let norm = normalizeStudent(created) || null;
                                    if (!norm) {
                                        // Fallback: construct from the submitted payload when API returns no body
                                        const fallback = { ...payload };
                                        if (!fallback.student_id) fallback.student_id = Date.now();
                                        fallback.first_name = payload.first_name;
                                        fallback.middle_name = payload.middle_name;
                                        fallback.last_name = payload.last_name;
                                        fallback.email_address = payload.email_address;
                                        fallback.department_name = payload.department_name || (deptOptions.find(d=>d.id===payload.department_id)?.name) || '';
                                        fallback.course_name = payload.course_name || (courseOptions.find(c=>c.id===payload.course_id)?.name) || '';
                                        fallback.status = payload.status || 'active';
                                        norm = normalizeStudent(fallback);
                                    }
                                    if (norm) {
                                        setStudents(prev => {
                                            const byId = new Map(prev.map(p => [
                                                (p.student_id !== null && p.student_id !== undefined) ? p.student_id : `${p.first_name}|${p.email_address}`,
                                                p
                                            ]));
                                            const key = coalesce(norm.student_id, `${norm.first_name}|${norm.email_address}`);
                                            byId.set(key, norm);
                                            return Array.from(byId.values());
                                        });
                                        try {
                                            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
                                            const list = Array.isArray(local) ? local : [];
                                            const key = coalesce(norm.student_id, `${norm.first_name}|${norm.email_address}`);
                                            const map = new Map(list.map(p => [
                                                (p.student_id !== null && p.student_id !== undefined) ? p.student_id : `${p.first_name}|${p.email_address}`,
                                                p
                                            ]));
                                            map.set(key, norm);
                                            localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
                                        } catch(_) {}
                                    } else {
                                        // As a last resort, refresh from server
                                        await fetchStudents();
                                    }
                                } catch(_) {
                                    await fetchStudents();
                                }
                            }
                            setShowAddForm(false);
                            setEditingId(null);
                            setSuccessTitle(editingId ? 'Student Updated' : 'New Student Added');
                            setSuccessMessage(editingId ? 'Changes have been saved successfully.' : 'You will be directed to the list of students.');
                            setShowSuccess(true);
                            setTimeout(()=>setShowSuccess(false), 1400);
                            // reset
                            setForm({
                                studentId: '', firstName: '', middleName: '', lastName: '', suffix: '', sex: '', email: '', phoneNumber: '', dateOfBirth: '', address: '', departmentName: '', courseName: '', departmentId: null, courseId: null, academicYearId: (yearOptions[0]?.id ?? null), status: '', yearLevel: ''
                            });
                        } catch(err){
                            try {
                                const local = JSON.parse(localStorage.getItem('students_local') || '[]');
                                const list = Array.isArray(local) ? local : [];
                                if (editingId) {
                                    const map = new Map(list.map(p => [
                                        (p.student_id !== null && p.student_id !== undefined) ? p.student_id : `${p.first_name}|${p.email_address}`,
                                        p
                                    ]));
                                    const tmp = {
                                        student_id: editingId,
                                        first_name: form.firstName,
                                        middle_name: form.middleName,
                                        last_name: form.lastName,
                                        suffix: form.suffix || null,
                                        sex: form.sex || null,
                                        email_address: form.email,
                                        phone_number: form.phoneNumber || null,
                                        date_of_birth: form.dateOfBirth || null,
                                        address: form.address || null,
                                        department_name: form.departmentName || null,
                                        course_name: form.courseName || null,
                                        status: (form.status || 'Active').toLowerCase(),
                                        year_level: form.yearLevel || null
                                    };
                                    map.set(editingId, { ...(map.get(editingId) || {}), ...tmp });
                                    localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
                                    setStudents(prev => prev.map(p => (p.student_id === editingId ? tmp : p)));
                                    setShowAddForm(false);
                                    setEditingId(null);
                                    setShowSuccess(true);
                                    setTimeout(()=>setShowSuccess(false), 1400);
                                } else {
                                    const tmp = {
                                        student_id: form.studentId || Date.now(),
                                        first_name: form.firstName,
                                        middle_name: form.middleName,
                                        last_name: form.lastName,
                                        suffix: form.suffix || null,
                                        sex: form.sex || null,
                                        email_address: form.email,
                                        phone_number: form.phoneNumber || null,
                                        date_of_birth: form.dateOfBirth || null,
                                        address: form.address || null,
                                        department_name: form.departmentName || null,
                                        course_name: form.courseName || null,
                                        status: (form.status || 'Active').toLowerCase(),
                                        year_level: form.yearLevel || null
                                    };
                                    list.push(tmp);
                                    localStorage.setItem('students_local', JSON.stringify(list));
                                    setStudents(prev => [...prev, tmp]);
                                    setShowAddForm(false);
                                    setShowSuccess(true);
                                    setTimeout(()=>setShowSuccess(false), 1400);
                                }
                                setForm({ studentId: '', firstName: '', middleName: '', lastName: '', suffix: '', sex: '', email: '', phoneNumber: '', dateOfBirth: '', address: '', departmentName: '', courseName: '', departmentId: null, courseId: null, academicYearId: (yearOptions[0]?.id ?? null), status: '', yearLevel: '' });
                            } catch(_) {
                                alert(err.message || (editingId ? 'Failed to update student' : 'Failed to add student'));
                            }
                        } finally {
                            setAddLoading(false);
                        }
                    }}>
                        <div style={{ background:'#fff', borderRadius:'12px', padding:'36px 48px', boxShadow:'0 2px 8px rgba(0,0,0,0.05)' }}>
                        {/* Row 1: Student ID, Department, Course, AY */}
                        <div className="row" style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'48px', marginBottom:'24px' }}>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Student ID:</label>
                                <input value={form.studentId} onChange={(e)=>setForm({ ...form, studentId:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:`1px solid #ccc`, background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }} />
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Department:</label>
                                <select
                                    value={form.departmentId ?? ''}
                                    onChange={(e)=>{
                                        const id = e.target.value ? parseInt(e.target.value, 10) : null;
                                        const name = id ? (deptOptions.find(o=>o.id===id)?.name || '') : '';
                                        // Reset course selection when department changes
                                        setForm({ ...form, departmentId: id, departmentName: name, courseId: null, courseName: '' });
                                    }}
                                    style={{ width:'100%', padding:'10px', border:`1px solid ${addErrors.departmentName ? '#EF4444' : '#ccc'}`, background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }}>
                                    <option value=""></option>
                                    {deptOptions.map(o=> <option key={o.id} value={o.id}>{o.name}</option>)}
                                </select>
                                {addErrors.departmentName && <span style={{color:'#EF4444', fontSize:12}}>Department is required</span>}
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Course:</label>
                                <select
                                    value={String(form.courseId ?? form.courseName ?? '')}
                                    onChange={(e)=>{
                                        const raw = e.target.value;
                                        let found = null;
                                        // Try match by id first
                                        const asNum = Number(raw);
                                        if (!Number.isNaN(asNum)) {
                                            found = formCourseOptions.find(o => (o.id != null && String(o.id) === String(asNum)));
                                        }
                                        if (!found) {
                                            found = formCourseOptions.find(o => String(o.name) === raw);
                                        }
                                        const id = found?.id ?? null;
                                        const name = found?.name ?? (raw || '');
                                        setForm({ ...form, courseId: id, courseName: name });
                                    }}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }}>
                                    <option value=""></option>
                                    {formCourseOptions.map(o=> (
                                        <option key={String(o.id ?? o.name)} value={String(o.id ?? o.name)}>{o.name}</option>
                                    ))}
                                </select>
                                {addErrors.courseName && <span style={{color:'#EF4444', fontSize:12}}>Course is required</span>}
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Academic Year:</label>
                                <select
                                    value={form.academicYearId ?? ''}
                                    onChange={(e)=>{
                                        const id = e.target.value ? parseInt(e.target.value, 10) : null;
                                        setForm({ ...form, academicYearId: id });
                                    }}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, marginBottom:'20px' }}>
                                    <option value=""></option>
                                    {yearOptions.map(y=> <option key={y.id} value={y.id}>{y.name}</option>)}
                                </select>
                            </div>
                        </div>
                        {/* Row 2 */}
                        <div className="row" style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'48px', marginBottom:'24px' }}>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>First Name:</label>
                                <input value={form.firstName} onChange={(e)=>setForm({ ...form, firstName:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:`1px solid ${addErrors.firstName ? '#EF4444' : '#ccc'}`, background:'#FFFFFF', borderRadius:6, fontSize:14, marginBottom:'20px' }} />
                                {addErrors.firstName && <span style={{color:'#EF4444', fontSize:12}}>First name is required</span>}
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Middle Name:</label>
                                <input value={form.middleName} onChange={(e)=>setForm({ ...form, middleName:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, marginBottom:'20px' }} />
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Last Name:</label>
                                <input value={form.lastName} onChange={(e)=>setForm({ ...form, lastName:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:`1px solid ${addErrors.lastName ? '#EF4444' : '#ccc'}`, background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }} />
                                {addErrors.lastName && <span style={{color:'#EF4444', fontSize:12}}>Last name is required</span>}
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Suffix:</label>
                                <input value={form.suffix} onChange={(e)=>setForm({ ...form, suffix:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }} />
                            </div>
                        </div>
                        {/* Row 3 */}
                        <div className="row" style={{ display:'grid', gridTemplateColumns:'repeat(4, 1fr)', gap:'48px', marginBottom:'24px' }}>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Sex:</label>
                                <select value={form.sex} onChange={(e)=>setForm({ ...form, sex:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }}>
                                    <option value=""></option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Email Address:</label>
                                <input type="email" value={form.email} onChange={(e)=>setForm({ ...form, email:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:`1px solid ${addErrors.email ? '#EF4444' : '#ccc'}`, background:'#FFFFFF', borderRadius:6, fontSize:14, marginBottom:'20px' }} />
                                {addErrors.email && <span style={{color:'#EF4444', fontSize:12}}>Email is required</span>}
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Phone Number:</label>
                                <input type="tel" value={form.phoneNumber} onChange={(e)=>setForm({ ...form, phoneNumber:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }} />
                            </div>
                            <div>
                                <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Date of Birth:</label>
                                <input type="date" value={form.dateOfBirth} onChange={(e)=>setForm({ ...form, dateOfBirth:e.target.value })}
                                    style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, color:'#1A1A1A', marginBottom:'20px' }} />
                            </div>
                        </div>
                        {/* Row 4 */}
                        <div>
                            <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Address:</label>
                            <input value={form.address} onChange={(e)=>setForm({ ...form, address:e.target.value })}
                                style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, marginBottom:'20px' }} />
                        </div>
                        </div>
                        <div style={{ display:'flex', justifyContent:'flex-end', gap:12, marginTop:32 }}>
                            <button type="button" onClick={() => { setShowAddForm(false); setEditingId(null); }}
                                style={{ padding:'10px 24px', border:'1px solid #ddd', background:'#FFFFFF', color:'#374151', borderRadius:6, fontWeight:500 }}>Cancel</button>
                            <button type="submit" disabled={addLoading}
                                style={{ padding:'10px 24px', border:'none', backgroundColor: addLoading ? '#9CA3AF' : '#b8a2f0', color:'#FFFFFF', borderRadius:6, cursor: addLoading ? 'not-allowed' : 'pointer', fontWeight:500 }}
                            >{addLoading ? 'Submitting...' : 'Submit'}</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
                <div>Loading students data...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
                <div style={{ color: 'red' }}>Error: {error}</div>
            </div>
        );
    }

    if (showArchive) {
        return (
            <div style={{ width: '100%', minHeight: '100vh', background: 'white' }}>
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
                        onClick={() => setShowArchive(false)}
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

                <div style={{
                    background: 'white',
                    padding: '24px 40px 40px 40px',
                    width: '100%',
                    boxSizing: 'border-box',
                    minHeight: 'calc(100vh - 72px)'
                }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        marginBottom: '40px'
                    }}>
                        <div style={{ fontSize: '20px', color: '#666' }}>🔽</div>
                        <select
                            value={department}
                            onChange={(e) => setDepartment(e.target.value)}
                            style={{
                                padding: '8px 16px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                background: 'white',
                                fontSize: '14px',
                                minWidth: '150px'
                            }}
                        >
                            {departments.map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                        <select
                            value={course}
                            onChange={(e) => setCourse(e.target.value)}
                            style={{
                                padding: '8px 16px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                background: 'white',
                                fontSize: '14px',
                                minWidth: '150px'
                            }}
                        >
                            {courses.map(c => (
                                <option key={c} value={c}>{c}</option>
                            ))}
                        </select>
                        <select
                            value={"Student"}
                            disabled
                            style={{
                                padding: '8px 16px',
                                border: '1px solid #D1D5DB',
                                borderRadius: '6px',
                                background: 'white',
                                fontSize: '14px',
                                minWidth: '120px',
                                color: '#111827'
                            }}
                        >
                            <option>Student</option>
                        </select>
                    </div>

                    {!archivedFiltered.length ? (
                        <div style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minHeight: 'calc(100vh - 200px)',
                            textAlign: 'center'
                        }}>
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
                            <h2 style={{
                                fontSize: '28px',
                                fontWeight: '600',
                                color: '#4C1D95',
                                margin: '0 0 12px 0'
                            }}>
                                Welcome to your Archive!
                            </h2>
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
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Student</th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Department Name</th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Status</th>
                                        <th style={{ padding: '16px 20px', textAlign: 'left', color: '#666', fontWeight: '600' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {archivedFiltered.map(row => (
                                        <tr key={row.student_id} style={{ borderTop: '1px solid #e6e6ef' }}>
                                            <td style={{ padding: '18px 20px' }}>
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>{`${row.first_name} ${row.middle_name || ''} ${row.last_name}`.trim()}</div>
                                                    <div style={{ fontSize: '14px', color: '#666' }}>{row.email_address}</div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '18px 20px' }}>{row.department_name}</td>
                                            <td style={{ padding: '18px 20px' }}><StatusPill value={row.status} /></td>
                                            <td style={{ padding: '18px 20px' }}>
                                                <button
                                                    onClick={() => handleRestore(row.student_id)}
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
                    )}
                </div>
            </div>
        );
    }
    return (
        <div style={{ padding: '24px' }}>
            <SuccessNotification
                show={showSuccess}
                onClose={() => setShowSuccess(false)}
                title={successTitle}
                message={successMessage}
            />
            {/* Header */}
            <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                        <div style={{ fontSize: 28, fontWeight: 700, color: '#4C1D95', lineHeight: 1 }}>{showArchive ? 'Archive' : 'Student'}</div>
                        <div className="muted" style={{ marginTop: 4 }}>Father Saturnino Urios University - Student Records</div>
                    </div>
                    <button
                        onClick={() => { 
                            setEditingId(null);
                            setForm({ studentId: '', firstName: '', middleName: '', lastName: '', suffix: '', sex: '', email: '', phoneNumber: '', dateOfBirth: '', address: '', departmentName: '', courseName: '', departmentId: null, courseId: null, academicYearId: (yearOptions[0]?.id ?? null), status: '', yearLevel: '' });
                            setShowAddForm(true);
                        }}
                        style={{ padding: '10px 16px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, fontWeight: 500, background: 'white', color: '#374151', cursor: 'pointer', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
                    >
                        + Add Students
                    </button>
                </div>
            </div>

            {/* Controls Row */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'nowrap' }}>
                {/* Search */}
                <div style={{ flex: '1 1 0', position: 'relative' }}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <div style={{ position: 'absolute', left: 12, color: '#9CA3AF', fontSize: 16 }}>🔍</div>
                        <input type="text" placeholder="Search" value={query} onChange={(e)=>{ setQuery(e.target.value); setCurrentPage(1); }}
                            style={{ width: '100%', padding: '10px 16px 10px 40px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, background: 'white', outline: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }} />
                    </div>
                </div>
                {/* Archived List */}
                <button disabled={showArchive} onClick={() => { if (!showArchive) setShowArchive(true); }}
                    style={{ padding: '10px 16px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, fontWeight: 500, background: showArchive ? '#F3F4F6' : 'white', color: showArchive ? '#9CA3AF' : '#374151', cursor: showArchive ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>Archived List</button>
                {/* All Courses */}
                <div style={{ flex: '0 0 auto' }}>
                    <select value={course} onChange={(e)=>{ setCourse(e.target.value); setCurrentPage(1); }}
                        style={{ padding: '10px 16px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, background: 'white', minWidth: 140, outline: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', cursor: 'pointer' }}>
                        {courses.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
                {/* All Department */}
                <div style={{ flex: '0 0 auto' }}>
                    <select value={department} onChange={(e)=>{ setDepartment(e.target.value); setCurrentPage(1); }}
                        style={{ padding: '10px 16px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, background: 'white', minWidth: 160, outline: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.05)', cursor: 'pointer' }}>
                        {departments.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </div>
            </div>

            {/* When in Archive view, show archived students table */}
            {showArchive ? (
                <div className="card" style={{padding:0, border:'1px solid #E5E7EB', borderRadius:'8px', boxShadow:'0 1px 3px rgba(0,0,0,0.1)'}}>
                    <table style={{width:'100%',borderCollapse:'collapse'}}>
                        <thead>
                            <tr style={{textAlign:'left',color:'#374151'}}>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Student</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Department Name</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Status</th>
                                <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {archivedList.map(row => (
                                <tr key={row.student_id} style={{borderTop:'2px solid #E5E7EB'}}>
                                    <td style={{padding:'16px 20px'}}>
                                        <div>
                                            <div style={{fontWeight: 600}}>{formatName(row)}</div>
                                            <div style={{fontSize: '14px', color: '#666'}}>{row.email_address}</div>
                                        </div>
                                    </td>
                                    <td style={{padding:'16px 20px'}}>{row.department_name}</td>
                                    <td style={{padding:'16px 20px'}}><StatusPill value={row.status}/></td>
                                    <td style={{padding:'16px 20px'}}>
                                        <button onClick={()=>handleRestore(row.student_id)}
                                            style={{ padding:'6px 14px', border:'1px solid #D1D5DB', borderRadius:'9999px', background:'white', color:'#374151', fontSize:12, cursor:'pointer' }}
                                        >Restore</button>
                                    </td>
                                </tr>
                            ))}
                            {archivedList.length === 0 && (
                                <tr>
                                    <td colSpan="5" style={{padding:'48px 20px',textAlign:'center',color:'#777'}}>No archived students</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
            /* Table */
            <div className="card" style={{padding:0, border:'1px solid #E5E7EB', borderRadius:'8px', boxShadow:'0 1px 3px rgba(0,0,0,0.1)'}}>
                <table style={{width:'100%',borderCollapse:'collapse'}}>
                    <thead>
                        <tr style={{textAlign:'left',color:'#374151'}}>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Student</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Department Name</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Status</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px'}}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginated.map(row => (
                            <tr key={row.student_id} style={{borderTop:'2px solid #E5E7EB'}}>
                                <td style={{padding:'16px 20px'}}>
                                    <div style={{ 
                                        fontWeight: '500', 
                                        fontSize: '14px',
                                        color: '#111827'
                                    }}>
                                        {formatName(row)}
                                    </div>
                                </td>
                                <td style={{padding:'16px 20px'}}>{row.department_name}</td>
                                <td style={{padding:'16px 20px'}}><StatusPill value={row.status}/></td>
                                <td style={{padding:'16px 20px'}}>
                                    <div style={{ display:'flex', alignItems:'center', gap:16 }}>
                                        <button 
                                            style={{
                                                padding:'6px 14px',
                                                border:'1px solid #D1D5DB',
                                                borderRadius:'9999px',
                                                fontSize:'12px',
                                                fontWeight:500,
                                                background:'white',
                                                color:'#374151',
                                                cursor:'pointer',
                                                transition:'all 0.2s'
                                            }}
                                            onClick={() => openEdit(row)}
                                            onMouseEnter={(e) => {
                                                e.target.style.background = '#F3F4F6';
                                                e.target.style.borderColor = '#9CA3AF';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.target.style.background = 'white';
                                                e.target.style.borderColor = '#D1D5DB';
                                            }}
                                        >Edit</button>
                                        <button onClick={() => handleArchive(row.student_id)}
                                            style={{ padding:0, border:'none', background:'transparent', color:'#6B7280', fontSize:12, cursor:'pointer' }}
                                        >Archived</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan="4" style={{padding:'48px 20px',textAlign:'center',color:'#777'}}>No students found</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            )}

            {/* Pagination */}
            {filtered.length > 0 && (
                <div style={{ display:'flex', justifyContent:'flex-end', alignItems:'center', gap:10, marginTop:12 }}>
                    <button onClick={() => setCurrentPage(p => Math.max(p-1, 1))} disabled={currentPage===1}
                        style={{ background:'transparent', border:'none', color: currentPage===1 ? '#D1D5DB' : '#374151', cursor: currentPage===1 ? 'not-allowed' : 'pointer' }}>‹</button>
                    <span className="muted" style={{ minWidth: 200, textAlign: 'center' }}>Showing {paginated.length} of {filtered.length} students</span>
                    <button onClick={() => setCurrentPage(p => Math.min(p+1, totalPages))} disabled={currentPage===totalPages}
                        style={{ background:'transparent', border:'none', color: currentPage===totalPages ? '#D1D5DB' : '#374151', cursor: currentPage===totalPages ? 'not-allowed' : 'pointer' }}>›</button>
                </div>
            )}
            {/* Success notification handled by component above */}
        </div>
    );
}
