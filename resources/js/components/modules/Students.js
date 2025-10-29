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
    const [successAutoClose, setSuccessAutoClose] = useState(true);
    const [localSaveMessage, setLocalSaveMessage] = useState('');
    const [localSaveCount, setLocalSaveCount] = useState(0);
    // Use the large modal success notification (keep parity with Settings)
    const [showArchive, setShowArchive] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [editingId, setEditingId] = useState(null);
    const [showEditForm, setShowEditForm] = useState(false);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    // Removed Add Course modal state
    const [selectedActiveIds, setSelectedActiveIds] = useState(new Set());
    const [selectedArchivedIds, setSelectedArchivedIds] = useState(new Set());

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
        const ay = coalesce(s.academic_year, s.school_year, s.academic_year_name, s.academicYear, '');
        const ayid = coalesce(s.academic_year_id, s.academicYearId, null);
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
            year_level: year,
            academic_year: ay,
            academic_year_id: ayid
        };
    };
 
    const handleBackFromEdit = () => {
        setShowEditForm(false);
        setSelectedStudent(null);
    };

    const handleEditSuccess = () => {
        setShowEditForm(false);
        setSelectedStudent(null);
        setSuccessTitle('Successfully Updated');
        setSuccessMessage('Your information has been updated!');
        setSuccessAutoClose(true);
        // Use the same large success modal as in Settings (non-compact)
        setShowSuccess(true);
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
        try {
            // Normalize the incoming row and populate the Add/Edit form so
            // the Edit UI uses the same one-page design as Add Student.
            const normalized = normalizeStudent(row) || row;
            const deptName = (normalized.department_name || '').toString();
            const courseName = (normalized.course_name || '').toString();
            const ayName = (normalized.academic_year || '').toString();

            const depId = (deptOptions.find(d => (d.name || '').trim() === deptName.trim()) || {}).id ?? null;
            const crsId = (courseOptions.find(c => (c.name || '').trim() === courseName.trim()) || {}).id ?? null;
            const ayId = (yearOptions.find(y => (y.name || '').trim() === ayName.trim()) || {}).id ?? null;

            setEditingId(normalized.student_id ?? null);
            setForm({
                studentId: normalized.student_id != null ? String(normalized.student_id) : (normalized.studentId || ''),
                firstName: normalized.first_name || '',
                middleName: normalized.middle_name || '',
                lastName: normalized.last_name || '',
                suffix: normalized.suffix || '',
                sex: normalized.sex || '',
                email: normalized.email_address || '',
                phoneNumber: normalized.phone_number || '',
                dateOfBirth: normalized.date_of_birth || '',
                address: normalized.address || '',
                departmentName: deptName || '',
                courseName: courseName || '',
                departmentId: depId,
                courseId: crsId,
                academicYearId: ayId,
                status: normalized.status ? (String(normalized.status).charAt(0).toUpperCase() + String(normalized.status).slice(1)) : '',
                yearLevel: normalized.year_level || ''
            });
            // Show the full-page Add/Edit form (reuses the Add Student UI)
            setShowAddForm(true);
            if (typeof console !== 'undefined' && console.debug) console.debug('[Students] openEdit -> showAddForm', { id: normalized.student_id, depId, crsId, ayId });
        } catch (err) {
            console.error('Failed to open Edit view for row', err, row);
            alert('Unable to open Edit form. See console for details.');
        }
    };

    // Normalizers for filters from Settings
    const normalizeKey = (s) => {
        return String(s || '')
            .toLowerCase()
            .replace(/&/g, ' and ')
            .replace(/\bprograms\b/g, 'program')
            .replace(/[^a-z0-9\s]/g, ' ')
            .replace(/\s+and\s+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    };
    const pickCourseNames = (list) => {
        const map = new Map();
        for (const c of (Array.isArray(list) ? list : [])) {
            if (!c || c.archived || c.archived_at) continue;
            const raw = (c.name || c.course_name || c.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = normalizeKey(label);
            if (!map.has(key)) map.set(key, label);
        }
        return ['All Course', ...Array.from(map.values())];
    };
    const pickDepartmentNames = (list) => {
        const map = new Map();
        for (const d of (Array.isArray(list) ? list : [])) {
            if (!d || d.archived || d.archived_at) continue;
            const raw = (d.name || d.department_name || d.code || '').toString();
            const label = raw.trim().replace(/\s+/g, ' ');
            if (!label) continue;
            const key = normalizeKey(label);
            if (!map.has(key)) map.set(key, label);
        }
        return ['All Department', ...Array.from(map.values())];
    };

    // Settings-powered course mapping for dependent filtering
    const [settingsCourses, setSettingsCourses] = useState([]); // [{ name, department }]
    const normalizeSettingsCourses = (list) => {
        const out = [];
        for (const c of (Array.isArray(list) ? list : [])) {
            if (!c || c.archived || c.archived_at) continue;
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
            for (const o of apiOpts) {
                if (!o) continue;
                if (o.archived || o.archived_at) continue;
                const oDept = ((o.departmentName || o.department || '') || '').toString().toLowerCase().trim();
                const target = (deptName || '').toLowerCase().trim();
                if (wantAll || (!target) || oDept === target) items.add(o.name);
            }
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
                // Exclude archived courses coming from Settings
                const filteredCourses = (detail.courses || []).filter(c => c && !(c.archived || c.archived_at));
                const normalized = normalizeSettingsCourses(filteredCourses);
                setSettingsCourses(normalized);
                // Update top filter
                setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
                if (!buildCourseFilterOptions(department, normalized, courseOptions).includes(course)) setCourse('All Course');
                // Update Add form course options directly from settings (id intentionally null to avoid sending fake IDs)
                const opts = filteredCourses.map((c, idx) => ({
                    id: null,
                    name: (c.name || c.course_name || c.code || '').toString(),
                    departmentId: null,
                    departmentName: (c.department || c.department_name || '').toString(),
                    __key: `sc::${idx}`
                })).filter(o => o.name);
                if (opts.length) setCourseOptions(prev => (prev && prev.length ? prev : opts));
            }
            if (Array.isArray(detail.departments)) {
                // Exclude archived departments
                const filteredDeps = (detail.departments || []).filter(d => d && !(d.archived || d.archived_at));
                setDepartments(pickDepartmentNames(filteredDeps));
                const opts = filteredDeps.map((d, idx) => ({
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
                        const filtered = val.filter(c => c && !(c.archived || c.archived_at));
                        const normalized = normalizeSettingsCourses(filtered);
                        setSettingsCourses(normalized);
                        setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
                        if (!buildCourseFilterOptions(department, normalized, courseOptions).includes(course)) setCourse('All Course');
                    }
                } else if (ev.key === 'settings_departments') {
                    const val = JSON.parse(ev.newValue || 'null');
                    if (Array.isArray(val)) {
                        const filtered = val.filter(d => d && !(d.archived || d.archived_at));
                        setDepartments(pickDepartmentNames(filtered));
                        const opts = filtered.map((d, idx) => ({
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
                    const filtered = savedCourses.filter(c => c && !(c.archived || c.archived_at));
                    const normalized = normalizeSettingsCourses(filtered);
                    setSettingsCourses(normalized);
                    setCourses(buildCourseFilterOptions(department, normalized, courseOptions));
                    if (!buildCourseFilterOptions(department, normalized, courseOptions).includes(course)) setCourse('All Course');
                }
            } catch(_) {}
            try {
                const savedDepartments = JSON.parse(localStorage.getItem('settings_departments') || 'null');
                if (Array.isArray(savedDepartments)) {
                    const filtered = savedDepartments.filter(d => d && !(d.archived || d.archived_at));
                    setDepartments(pickDepartmentNames(filtered));
                    const opts = filtered.map((d, idx) => ({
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

    // Broadcast students changes so other modules (Dashboard) can react in real time
    useEffect(() => {
        try {
            const count = Array.isArray(students) ? students.length : 0;
            window.dispatchEvent(new CustomEvent('students-updated', { detail: { count } }));
        } catch (_) {}
    }, [students]);

    const fetchCourses = async () => {
        // Settings-only source for filters and form options
        try {
            const saved = JSON.parse(localStorage.getItem('settings_courses') || '[]');
            const arr = Array.isArray(saved) ? saved : [];
            const normalized = normalizeSettingsCourses(arr);
            if (isMounted.current) setSettingsCourses(normalized);
            if (isMounted.current) setCourses(buildCourseFilterOptions(department, normalized, []));
            // Build form options from Settings as well (IDs if present in Settings)
            // Exclude archived courses when building form options
            const options = (arr || []).filter(Boolean).filter(c => !(c.archived || c.archived_at)).map((c, idx) => ({
                id: c.id ?? c.course_id ?? null,
                name: (c.name || c.course_name || c.code || '').toString(),
                departmentId: c.department_id ?? null,
                departmentName: (c.department || c.department_name || '').toString(),
                __key: `settings::${idx}`
            })).filter(o => o.name);
            if (isMounted.current) setCourseOptions(options);
        } catch(_) {
            // Safe defaults
            const seed = [{ id: null, name: 'Bachelor Of Science In Information Technology', departmentName: 'Computer Studies Program', __key: 'seed:bsit' }];
            if (isMounted.current) setCourseOptions(seed);
            if (isMounted.current) setCourses(buildCourseFilterOptions(department, [{ name: seed[0].name, department: seed[0].departmentName }], []));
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
        if (!deptId) return courseOptions.filter(o => !(o.archived || o.archived_at));
        return courseOptions.filter(o => {
            if (!o) return false;
            if (o.archived || o.archived_at) return false;
            const byId = (o.departmentId != null && o.departmentId === deptId);
            const byName = ((o.departmentName || '').trim().toLowerCase() === deptName);
            return byId || byName;
        });
    }, [form.departmentId, deptOptions, courseOptions]);

    const fetchDepartments = async () => {
        // Settings-only source
        try {
            const saved = JSON.parse(localStorage.getItem('settings_departments') || '[]');
            const arr = Array.isArray(saved) ? saved : [];
            // Exclude archived departments for filter/options
            const options = (arr || []).filter(d => d && !(d.archived || d.archived_at)).map((d, idx) => ({
                id: d.id ?? d.department_id ?? (idx + 1),
                name: (d.name ?? d.department_name ?? d.code ?? '').toString()
            })).filter(o => o.name);
            // Dedupe by normalized label
            const byKey = new Map();
            for (const o of options) {
                const key = normalizeKey(o.name);
                if (!byKey.has(key)) byKey.set(key, o);
            }
            const dedup = Array.from(byKey.values());
            if (isMounted.current) setDeptOptions(dedup);
            if (isMounted.current) setDepartments(['All Department', ...dedup.map(o => o.name)]);
        } catch(_) {
            const seed = [{ id: 1, name: 'Computer Studies Program' }];
            if (isMounted.current) setDeptOptions(seed);
            if (isMounted.current) setDepartments(['All Department', ...seed.map(o => o.name)]);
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

    // Attempt to sync locally saved students to server
    const syncLocalStudents = async () => {
        try {
            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
            const list = Array.isArray(local) ? local : [];
            if (!list.length) {
                setLocalSaveMessage('');
                setLocalSaveCount(0);
                return;
            }
            for (const s of list.slice()) {
                try {
                    // Build payload similar to Add flow
                    const payload = {
                        student_id: s.student_id || undefined,
                        first_name: s.first_name,
                        middle_name: s.middle_name,
                        last_name: s.last_name,
                        suffix: s.suffix || null,
                        sex: s.sex || null,
                        email_address: s.email_address,
                        phone_number: s.phone_number || null,
                        date_of_birth: s.date_of_birth || null,
                        address: s.address || null,
                        department_name: s.department_name || undefined,
                        course_name: s.course_name || undefined,
                        academic_year_id: s.academic_year_id ?? null,
                        status: s.status || 'active',
                        year_level: s.year_level || null
                    };
                    const meta = document.querySelector('meta[name="csrf-token"]');
                    const csrf = meta ? meta.getAttribute('content') : undefined;
                    const resp = await fetch('/api/students', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}) },
                        credentials: 'include',
                        body: JSON.stringify(payload)
                    });
                    if (resp.ok) {
                        // remove from local list
                        const remaining = JSON.parse(localStorage.getItem('students_local') || '[]').filter(x => (x.student_id || x.email_address) !== (s.student_id || s.email_address));
                        localStorage.setItem('students_local', JSON.stringify(remaining));
                        setLocalSaveCount((n) => Math.max(0, n - 1));
                    } else {
                        // if validation error, surface and stop
                        if (resp.status === 422) {
                            try {
                                const err = await resp.json();
                                setLocalSaveMessage('Server validation error while syncing: ' + JSON.stringify(err.errors || err));
                            } catch(_) {
                                setLocalSaveMessage('Server rejected the saved item during sync.');
                            }
                            return;
                        }
                    }
                } catch (err) {
                    // network error - keep trying later
                    setLocalSaveMessage('Network error while syncing. Check your connection and click Retry sync.');
                    return;
                }
            }
            // All synced
            setLocalSaveMessage('');
            setLocalSaveCount(0);
            // refresh from server
            await fetchStudents();
        } catch(_) {}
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
        setSuccessTitle('Student Archived');
        setSuccessMessage('The student has been moved to the Archived List.');
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1400);
    };

    // Delete student (active or archived)
    const handleDeleteStudent = async (id) => {
        if (!id) return;
        if (!confirm('Delete this student permanently?')) return;
        // Remove optimistically from UI and local cache
        setStudents(prev => prev.filter(s => s.student_id !== id));
        try {
            const local = JSON.parse(localStorage.getItem('students_local') || '[]');
            const list = Array.isArray(local) ? local : [];
            const next = list.filter(s => {
                const key = (s && (s.student_id != null ? s.student_id : `${s.first_name}|${s.email_address}`));
                return key !== id;
            });
            localStorage.setItem('students_local', JSON.stringify(next));
        } catch(_) {}
        // Try API DELETE in background
        try {
            const res = await fetch(`/api/students/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                credentials: 'include'
            });
            // ignore non-ok to keep local deletion
        } catch(_) {}
        setSuccessTitle('Student Deleted');
        setSuccessMessage('The student was removed successfully.');
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1400);
    };

    const bulkDeleteSelectedActive = async () => {
        const ids = Array.from(selectedActiveIds);
        if (!ids.length) return;
        for (const id of ids) { // sequential to avoid overwhelming
            // eslint-disable-next-line no-await-in-loop
            await handleDeleteStudent(id);
        }
        setSelectedActiveIds(new Set());
        setSuccessTitle('Students Deleted');
        setSuccessMessage(`Deleted ${ids.length} student(s).`);
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1400);
    };

    const bulkDeleteSelectedArchived = async () => {
        const ids = Array.from(selectedArchivedIds);
        if (!ids.length) return;
        for (const id of ids) {
            // eslint-disable-next-line no-await-in-loop
            await handleDeleteStudent(id);
        }
        setSelectedArchivedIds(new Set());
        setSuccessTitle('Students Deleted');
        setSuccessMessage(`Deleted ${ids.length} student(s).`);
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1400);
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
        setSuccessTitle('Student Restored');
        setSuccessMessage('Successfully restored to active list.');
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1400);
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

    // Multi-select handlers (active list)
    const toggleSelectActive = (id) => {
        setSelectedActiveIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };
    const selectAllActive = () => {
        setSelectedActiveIds(new Set(filtered.map(r => r.student_id)));
    };
    const clearActiveSelection = () => setSelectedActiveIds(new Set());

    // Multi-select handlers (archived list)
    const toggleSelectArchived = (id) => {
        setSelectedArchivedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };
    const selectAllArchived = () => {
        setSelectedArchivedIds(new Set(archivedFiltered.map(r => r.student_id)));
    };
    const clearArchivedSelection = () => setSelectedArchivedIds(new Set());

    const bulkArchiveSelected = async () => {
        const ids = Array.from(selectedActiveIds);
        if (!ids.length) return;
        for (const id of ids) {
            // Sequential to avoid server overload
            // eslint-disable-next-line no-await-in-loop
            await handleArchive(id);
        }
        setSelectedActiveIds(new Set());
        setSuccessTitle('Students Archived');
        setSuccessMessage(`Moved ${ids.length} to the Archived List.`);
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1600);
    };
    const bulkRestoreSelected = async () => {
        const ids = Array.from(selectedArchivedIds);
        if (!ids.length) return;
        for (const id of ids) {
            // eslint-disable-next-line no-await-in-loop
            await handleRestore(id);
        }
        setSelectedArchivedIds(new Set());
        setSuccessTitle('Students Restored');
        setSuccessMessage(`Restored ${ids.length} to the Active List.`);
        setShowSuccess(true);
        setTimeout(()=>setShowSuccess(false), 1600);
    };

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

    // Shared style tokens to match Faculty layout
    const layout = {
        container: { maxWidth: 1200, margin: '0 auto', padding: '0 20px' },
        // Use transparent page background so the content sits directly on the page like Reporting
        pagePadding: { background: 'transparent', padding: '24px 0' },
        card: { background: 'white', borderRadius: 12, border: '1px solid #E6E6F2', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', overflow: 'hidden' },
        input: { height: 42, padding: '10px 14px', border: '1px solid #D1D5DB', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' },
        actionBtn: { height: 42, padding: '8px 14px', borderRadius: 10, border: '1px solid #D1D5DB', background: 'white', cursor: 'pointer', fontSize: 14, transition: 'all 0.12s ease' },
        primaryBtn: { height: 42, padding: '8px 14px', borderRadius: 10, border: 'none', background: '#4C1D95', color: '#fff', cursor: 'pointer', fontSize: 14, transition: 'all 0.12s ease' },
        tableCell: { padding: '18px 20px', verticalAlign: 'middle' }
    };

    // monochrome SVG icons
    const IconSearch = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{display:'block'}}>
            <path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
    );
    const IconPencil = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor">
            <path d="M3 21l3-1 11-11 1-3-3 1L4 20z" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M14 7l3 3" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
    );
    const IconArchive = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor">
            <rect x="3" y="3" width="18" height="5" rx="1" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <polyline points="21 8 21 21 3 21 3 8" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="9" y1="12" x2="15" y2="12" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
    const IconTrash = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor">
            <polyline points="3 6 5 6 21 6" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <line x1="10" y1="11" x2="10" y2="17" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="14" y1="11" x2="14" y2="17" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
    const IconRestore = ({ size = 16 }) => (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="currentColor">
            <path d="M21 7v6h-6" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M3.51 15a9 9 0 1 0 .13-6.71L21 7" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
    );

    const formatName = (student) => {
        const name = `${student.first_name} ${student.middle_name || ''} ${student.last_name}`.trim();
        const suffix = student.suffix ? ` ${student.suffix}` : '';
        return name + suffix;
    };

    // NOTE: Instead of returning EditStudent (which would replace this
    // entire component tree and can trigger React host-node removal races),
    // we render the edit UI as a fixed overlay/modal inside this component.
    // This keeps the Students DOM mounted and avoids removeChild/unmount timing
    // issues observed in the wild.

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
                            // Resolve department/course IDs from options if user selected by name
                            const resolvedDeptId = (form.departmentId != null && form.departmentId !== '') ? form.departmentId : (deptOptions.find(d => (d.name || '').trim().toLowerCase() === (form.departmentName || '').trim().toLowerCase()) || {}).id ?? null;
                            const resolvedCourseEntry = (() => {
                                // if courseId truthy, use it
                                if (form.courseId != null && String(form.courseId) !== '') return { id: form.courseId, name: form.courseName };
                                // match by id in courseOptions
                                const byId = courseOptions.find(c => c && c.id != null && String(c.id) === String(form.courseId));
                                if (byId) return { id: byId.id, name: byId.name };
                                // match by name (case-insensitive)
                                const byName = courseOptions.find(c => c && (c.name || '').trim().toLowerCase() === (form.courseName || '').trim().toLowerCase());
                                if (byName) return { id: byName.id ?? null, name: byName.name };
                                return { id: null, name: form.courseName || '' };
                            })();

                            // If IDs are missing, try to resolve them from the API as a fallback
                            // Resolve department/course IDs using API responses more robustly.
                            const ensureIdsFromApi = async () => {
                                try {
                                    if (!resolvedDeptId) {
                                        const r = await fetch('/api/departments', { credentials: 'include' });
                                        if (r.ok) {
                                            let raw = null;
                                            try { raw = await r.json(); } catch(_) { raw = []; }
                                            const list = coerceArray(raw);
                                            const want = normalizeKey((form.departmentName || '').toString());
                                            const found = list.find(d => normalizeKey((d.department_name || d.name || '') || '') === want);
                                            if (found) return { deptId: found.department_id ?? found.id ?? null };
                                        }
                                    }
                                } catch(_) {}
                                return { deptId: resolvedDeptId };
                            };
                            const apiResolved = await ensureIdsFromApi();
                            const finalDeptId = apiResolved?.deptId ?? resolvedDeptId;

                            // Try to resolve course id similarly if missing
                            const ensureCourseIdFromApi = async () => {
                                try {
                                    if (!resolvedCourseEntry?.id) {
                                        const r = await fetch('/api/courses', { credentials: 'include' });
                                        if (r.ok) {
                                            let raw = null;
                                            try { raw = await r.json(); } catch(_) { raw = []; }
                                            const list = coerceArray(raw);
                                            const want = normalizeKey((form.courseName || '').toString());
                                            const found = list.find(c => normalizeKey((c.course_name || c.name || '') || '') === want);
                                            if (found) return { id: found.course_id ?? found.id ?? null, name: found.course_name ?? found.name ?? form.courseName };
                                        }
                                    }
                                } catch(_) {}
                                return { id: resolvedCourseEntry?.id ?? null, name: resolvedCourseEntry?.name ?? form.courseName };
                            };
                            const apiCourse = await ensureCourseIdFromApi();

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
                                department_id: finalDeptId ?? undefined,
                                department_name: finalDeptId ? undefined : form.departmentName || undefined,
                                course_id: (apiCourse && apiCourse.id != null) ? apiCourse.id : undefined,
                                course_name: (apiCourse && apiCourse.name) ? apiCourse.name : undefined,
                                academic_year_id: form.academicYearId,
                                status: (form.status || 'Active').toLowerCase(),
                                year_level: form.yearLevel || null
                            };
                            // Debug: log final payload before POST
                            if (typeof console !== 'undefined' && console.debug) console.debug('[Students] final payload before POST', payload);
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
                                // Log response for debugging
                                if (typeof console !== 'undefined' && console.debug) {
                                    try {
                                        const clone = await resp.clone().text();
                                        console.debug('[Students] POST /api/students response', resp.status, clone);
                                    } catch(_){}
                                }
                                if (!resp.ok) {
                                    if (resp.status === 422) {
                                        // validation errors
                                        try {
                                            const err = await resp.json();
                                            if (err && err.errors) {
                                                setAddErrors(prev => ({ ...prev, ...(err.errors || {}) }));
                                            }
                                        } catch(_) {}
                                    }
                                    throw new Error('Failed to add student');
                                }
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
                                        // Academic year fields for reporting mapping
                                        fallback.academic_year_id = payload.academic_year_id ?? null;
                                        if (fallback.academic_year_id != null) {
                                            const ayLabel = yearOptions.find(y=>String(y.id)===String(fallback.academic_year_id))?.name || '';
                                            if (ayLabel) fallback.academic_year = ayLabel;
                                        }
                                        norm = normalizeStudent(fallback);
                                    }
                                    if (norm) {
                                        // Prefer to refresh the list from the server to ensure DB state
                                        await fetchStudents();
                                    } else {
                                        // As a last resort, refresh from server
                                        await fetchStudents();
                                    }
                                } catch(_) {
                                    await fetchStudents();
                                }
                            }
                            setShowAddForm(false);
                            // Keep editingId available in closure - decide compact vs large notification
                            const wasEditing = Boolean(editingId);
                            setEditingId(null);
                            if (wasEditing) {
                                setSuccessTitle('Successfully Updated');
                                setSuccessMessage('Your information has been updated!');
                                setSuccessAutoClose(true);
                                // Show large modal (same as Settings)
                                setShowSuccess(true);
                            } else {
                                setSuccessTitle('New Student Added');
                                setSuccessMessage('You will be directed to the list of students.');
                                setSuccessAutoClose(true);
                                // Show large modal for added students as well
                                setShowSuccess(true);
                            }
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
                                        year_level: form.yearLevel || null,
                                        academic_year_id: form.academicYearId ?? null,
                                        academic_year: (form.academicYearId != null ? (yearOptions.find(y=>String(y.id)===String(form.academicYearId))?.name || '') : '')
                                    };
                                    map.set(editingId, { ...(map.get(editingId) || {}), ...tmp });
                                    localStorage.setItem('students_local', JSON.stringify(Array.from(map.values())));
                                    setStudents(prev => prev.map(p => (p.student_id === editingId ? tmp : p)));
                                    setShowAddForm(false);
                                    setEditingId(null);
                                    setShowSuccess(true);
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
                                        year_level: form.yearLevel || null,
                                        academic_year_id: form.academicYearId ?? null,
                                        academic_year: (form.academicYearId != null ? (yearOptions.find(y=>String(y.id)===String(form.academicYearId))?.name || '') : '')
                                    };
                                    list.push(tmp);
                                    localStorage.setItem('students_local', JSON.stringify(list));
                                    setStudents(prev => [...prev, tmp]);
                                    setShowAddForm(false);
                                    // Inform the user we saved locally because the API failed
                                    setLocalSaveMessage('Could not reach the server — the student was saved locally and will be retried. Click "Retry sync" to attempt to persist to the database.');
                                    setLocalSaveCount((n) => n + 1);
                                    setShowSuccess(false);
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
                                        <label style={{ display:'block', marginBottom:6, color:'#3b3561', fontWeight:500, fontSize:13 }}>Status:</label>
                                        <select value={form.status} onChange={(e)=>setForm({ ...form, status:e.target.value })}
                                            style={{ width:'100%', padding:'10px', border:'1px solid #ccc', background:'#FFFFFF', borderRadius:6, fontSize:14, marginBottom:'20px' }}>
                                            <option value="">Select status</option>
                                            <option value="Active">Active</option>
                                            <option value="Dropped">Dropped</option>
                                            <option value="Returnee">Returnee</option>
                                        </select>
                                    </div>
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
                            {(() => {
                                if (Array.isArray(deptOptions) && deptOptions.length) return deptOptions.map(d => <option key={d.id} value={d.name}>{d.name}</option>);
                                return (Array.isArray(departments) ? departments : []).map(d => <option key={d} value={d}>{d}</option>);
                            })()}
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
                        {/* Select-All and bulk actions are moved into the archive table header */}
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
                                        <th style={{ padding: '12px 16px', textAlign: 'left', color: '#666', fontWeight: '600', width: 200 }}>
                                            <div style={{display:'flex',alignItems:'center',gap:8}}>
                                                <input
                                                    type="checkbox"
                                                    checked={archivedFiltered.length>0 && archivedFiltered.every(r=>selectedArchivedIds.has(r.student_id))}
                                                    onChange={(e)=>{
                                                        if (e.target.checked) {
                                                            setSelectedArchivedIds(prev=>{ const next=new Set(prev); archivedFiltered.forEach(r=>next.add(r.student_id)); return next; });
                                                        } else {
                                                            setSelectedArchivedIds(prev=>{ const next=new Set(prev); archivedFiltered.forEach(r=>next.delete(r.student_id)); return next; });
                                                        }
                                                    }}
                                                    aria-label="Toggle select all in archive"
                                                    title="Toggle select all in archive"
                                                />
                                                <button onClick={selectAllArchived}
                                                    style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background:'white', cursor:'pointer', fontSize:12 }}>Select All</button>
                                                <button onClick={clearArchivedSelection}
                                                    disabled={selectedArchivedIds.size===0}
                                                    style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background: selectedArchivedIds.size? 'white':'#F3F4F6', color: selectedArchivedIds.size? '#374151':'#9CA3AF', cursor: selectedArchivedIds.size? 'pointer':'not-allowed', fontSize:12 }}>Clear</button>
                                                <button onClick={bulkRestoreSelected}
                                                    disabled={selectedArchivedIds.size===0}
                                                    title="Restore Selected"
                                                    style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedArchivedIds.size? '#22c55e':'#9CA3AF', color:'#fff', cursor: selectedArchivedIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconRestore size={14} /></button>
                                                <button onClick={bulkDeleteSelectedArchived}
                                                    disabled={selectedArchivedIds.size===0}
                                                    title="Delete Selected"
                                                    style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedArchivedIds.size? '#ef4444':'#9CA3AF', color:'#fff', cursor: selectedArchivedIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconTrash size={14} /></button>
                                            </div>
                                        </th>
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
                                                <input type="checkbox" checked={selectedArchivedIds.has(row.student_id)} onChange={()=>toggleSelectArchived(row.student_id)} />
                                            </td>
                                            <td style={{ padding: '18px 20px' }}>
                                                <div>
                                                    <div style={{ fontWeight: 600 }}>{`${row.first_name} ${row.middle_name || ''} ${row.last_name}`.trim()}</div>
                                                </div>
                                            </td>
                                            <td style={{ padding: '18px 20px' }}>{row.department_name}</td>
                                            <td style={{ padding: '18px 20px' }}><StatusPill value={row.status} /></td>
                                            <td style={{ padding: '18px 20px' }}>
                                                <button onClick={() => handleRestore(row.student_id)} title="Restore" style={{ padding:0, border:'none', background:'transparent', color:'#22c55e', fontSize:16, cursor:'pointer' }}><IconRestore size={14} /></button>
                                                <button onClick={() => handleDeleteStudent(row.student_id)} title="Delete" style={{ padding:0, border:'none', background:'transparent', color:'#ef4444', fontSize:16, cursor:'pointer', marginLeft:8 }}><IconTrash size={14} /></button>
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
        <div style={layout.pagePadding}>
            <div style={layout.container}>
            <SuccessNotification
                show={showSuccess}
                onClose={() => { setShowSuccess(false); setSuccessAutoClose(true); }}
                title={successTitle}
                message={successMessage}
                autoClose={successAutoClose}
                compact={false}
                smallCentered={true}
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

            {/* Local-save warning + retry */}
            {localSaveMessage ? (
                <div style={{ marginBottom: 12, padding: '12px 16px', borderRadius: 8, background: '#FFF4F4', color: '#7F1D1D', border: '1px solid #FECACA', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ maxWidth: 900 }}>{localSaveMessage} {localSaveCount ? `(Saved locally: ${localSaveCount})` : ''}</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={syncLocalStudents} style={{ padding: '8px 12px', background: '#4C1D95', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Retry sync</button>
                        <button onClick={() => { setLocalSaveMessage(''); }} style={{ padding: '8px 12px', background: 'transparent', color: '#7F1D1D', border: '1px solid #FECACA', borderRadius: 6, cursor: 'pointer' }}>Dismiss</button>
                    </div>
                </div>
            ) : null}

            {/* Controls Row */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16, alignItems: 'center', flexWrap: 'nowrap' }}>
                {/* Search */}
                <div style={{ flex: '1 1 0', position: 'relative' }}>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <div style={{ position: 'absolute', left: 12, color: '#9CA3AF', fontSize: 14, display:'flex', alignItems:'center' }}><IconSearch size={16} /></div>
                        <input type="text" placeholder="Search" value={query} onChange={(e)=>{ setQuery(e.target.value); setCurrentPage(1); }}
                            style={{ width: '100%', padding: '10px 16px 10px 40px', border: '1px solid #D1D5DB', borderRadius: 8, fontSize: 14, background: 'white', outline: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }} />
                    </div>
                </div>
                {/* Bulk actions moved into table header; keep controls row minimal */}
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
                                {(() => {
                                    if (Array.isArray(deptOptions) && deptOptions.length) return deptOptions.map(d => <option key={d.id} value={d.name}>{d.name}</option>);
                                    // fallback to departments strings
                                    return (Array.isArray(departments) ? departments : []).map(d => <option key={d} value={d}>{d}</option>);
                                })()}
                            </select>
                </div>
                {/* Move select-all and bulk action controls here (outside the table) */}
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                    <button onClick={selectAllActive}
                        style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background:'white', cursor:'pointer', fontSize:12 }}>Select All</button>
                    <button onClick={clearActiveSelection}
                        disabled={selectedActiveIds.size===0}
                        style={{ padding:'6px 10px', border:'1px solid #D1D5DB', borderRadius:6, background: selectedActiveIds.size? 'white':'#F3F4F6', color: selectedActiveIds.size? '#374151':'#9CA3AF', cursor: selectedActiveIds.size? 'pointer':'not-allowed', fontSize:12 }}>Clear</button>
                    <button onClick={bulkArchiveSelected}
                        disabled={selectedActiveIds.size===0}
                        title="Archive Selected"
                        style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedActiveIds.size? '#f97316':'#9CA3AF', color:'#fff', cursor: selectedActiveIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconArchive size={14} /></button>
                    <button onClick={bulkDeleteSelectedActive}
                        disabled={selectedActiveIds.size===0}
                        title="Delete Selected"
                        style={{ padding:'6px 10px', border:'none', borderRadius:6, background: selectedActiveIds.size? '#ef4444':'#9CA3AF', color:'#fff', cursor: selectedActiveIds.size? 'pointer':'not-allowed', fontSize:12 }}><IconTrash size={14} /></button>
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
            <div style={{ background: 'white', borderRadius: '12px', border: '1px solid #e6e6f2', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', width: '100%' }}>
                <table style={{width:'100%',borderCollapse:'separate', tableLayout: 'fixed'}}>
                    <thead>
                        <tr style={{textAlign:'left',color:'#374151'}}>
                            <th style={{padding:'12px 16px', fontWeight:600, fontSize:'14px', width:72}}>
                                <div>
                                    <input
                                        type="checkbox"
                                        checked={paginated.length>0 && paginated.every(r=>selectedActiveIds.has(r.student_id))}
                                        onChange={(e)=>{
                                            if (e.target.checked) {
                                                setSelectedActiveIds(prev=>{ const next=new Set(prev); paginated.forEach(r=>next.add(r.student_id)); return next; });
                                            } else {
                                                setSelectedActiveIds(prev=>{ const next=new Set(prev); paginated.forEach(r=>next.delete(r.student_id)); return next; });
                                            }
                                        }}
                                        aria-label="Toggle select page"
                                        title="Toggle select page"
                                    />
                                </div>
                            </th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px', width:'38%'}}>Student</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px', width:'36%'}}>Department Name</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px', width:'12%'}}>Status</th>
                            <th style={{padding:'16px 20px', fontWeight:600, fontSize:'14px', width:'14%'}}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginated.map(row => (
                            <tr key={row.student_id} style={{borderTop:'1px solid #E6E6F2'}}>
                                {/* Checkbox column (aligns with the header checkbox) */}
                                <td style={{padding:'16px 20px', verticalAlign:'middle', width:72}}>
                                    <input type="checkbox" checked={selectedActiveIds.has(row.student_id)} onChange={()=>toggleSelectActive(row.student_id)} />
                                </td>

                                {/* Student name column (single-line with ellipsis) */}
                                <td style={{padding:'16px 20px', verticalAlign:'middle', overflow:'hidden'}}>
                                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                        <div style={{ fontWeight: 500, fontSize: '14px', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{formatName(row)}</div>
                                        {row.email_address && <div style={{ fontSize: 13, color: '#6B7280', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.email_address}</div>}
                                    </div>
                                </td>

                                <td style={{padding:'16px 20px', verticalAlign:'middle'}}>{row.department_name}</td>
                                <td style={{padding:'16px 20px', verticalAlign:'middle'}}><StatusPill value={row.status}/></td>

                                <td style={{padding:'16px 20px', verticalAlign:'middle'}}>
                                    <div style={{ display:'flex', alignItems:'center', gap:12, justifyContent: 'flex-start' }}>
                                        <button 
                                            style={{ padding:4, border:'none', background:'transparent', color:'#374151', fontSize:14, cursor:'pointer' }}
                                            onClick={() => openEdit(row)}
                                            title="Edit"
                                        ><IconPencil size={14} /></button>
                                        <button onClick={() => handleArchive(row.student_id)}
                                            title="Archive"
                                            style={{ padding:4, border:'none', background:'transparent', color:'#6B7280', fontSize:14, cursor:'pointer' }}
                                        ><IconArchive size={14} /></button>
                                        <button onClick={() => handleDeleteStudent(row.student_id)}
                                            title="Delete"
                                            style={{ padding:4, border:'none', background:'transparent', color:'#ef4444', fontSize:14, cursor:'pointer' }}
                                        ><IconTrash size={14} /></button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan="5" style={{padding:'48px 20px',textAlign:'center',color:'#777'}}>No students found</td>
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
            {/* Edit overlay: keep Students DOM mounted and render EditStudent as an overlay */}
            {showEditForm && selectedStudent ? (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.45)', zIndex: 2000, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: 40 }}>
                    <div style={{ width: 'min(1100px, 96%)', maxHeight: 'calc(100vh - 80px)', overflow: 'auto', outline: 'none' }}>
                        <EditStudent
                            key={selectedStudent.student_id ?? String(selectedStudent.student_id ?? Date.now())}
                            record={selectedStudent}
                            onBack={handleBackFromEdit}
                            onSuccess={handleEditSuccess}
                        />
                    </div>
                </div>
            ) : null}
            </div>
        </div>
    );
}
