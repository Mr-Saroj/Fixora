import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
    getMyJobs,
    updateJobStatus,
    sendCompletionOtp as sendCompletionOtpApi,
    verifyCompletionOtp as verifyCompletionOtpApi,
} from '../services/technicianService';

// ── Backend status -> UI status ─────────────────────────────
const STATUS_MAP = {
    ACCEPTED: 'scheduled',
    IN_PROGRESS: 'in-progress',
    COMPLETED: 'completed',
};

const STEP_TO_STATUS = ['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'];

const steps = [
    { icon: 'assignment_turned_in', label: 'Accepted' },
    { icon: 'engineering', label: 'In Progress' },
    { icon: 'task_alt', label: 'Completed' },
];

const filters = [
    { key: 'all', label: 'All Jobs', icon: 'list_alt' },
    { key: 'in-progress', label: 'In Progress', icon: 'engineering' },
    { key: 'scheduled', label: 'Scheduled', icon: 'event' },
    { key: 'completed', label: 'Completed', icon: 'check_circle' },
];

const formatDate = (iso) => {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString(undefined, {
            month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    } catch { return iso; }
};

const capitalize = (str) =>
    str ? str.charAt(0).toUpperCase() + str.slice(1).toLowerCase() : '';

const mapJob = (req) => {
    const currentStep = Math.max(0, STEP_TO_STATUS.indexOf(req.status));
    return {
        id: req.id,
        name: req.fullName,
        phone: req.mobileNumber,
        category: req.category ? capitalize(req.category) : 'General',
        issue: req.description,
        address: req.location,
        urgency: req.urgency ? capitalize(req.urgency) : 'Standard',
        status: STATUS_MAP[req.status] || 'scheduled',
        rawStatus: req.status,
        currentStep,
        createdAt: req.createdAt,
        photos: req.photoUrls ? req.photoUrls.length : 0,
        photoUrls: req.photoUrls || [],
        rating: req.rating || null,
        review: req.review || null,
    };
};

export const useTechnicianJobs = () => {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState(null);
    const [cursor, setCursor] = useState(null);
    const [hasMore, setHasMore] = useState(false);
    const [updatingId, setUpdatingId] = useState(null);

    const [activeFilter, setActiveFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedJob, setSelectedJob] = useState(null);
    const [showCompleteConfirm, setShowCompleteConfirm] = useState(null);

    const sentinelRef = useRef(null);
    const [completionJobId, setCompletionJobId] = useState(null);
    const [otpSent, setOtpSent] = useState(false);
    const [otpSending, setOtpSending] = useState(false);
    const [otpVerifying, setOtpVerifying] = useState(false);
    const [completionError, setCompletionError] = useState(null);

    // ── Initial fetch ────────────────────────────────────────
    const fetchJobs = useCallback(async () => {
        setLoading(true);
        setError(null);
        setCursor(null);
        setJobs([]);
        try {
            const res = await getMyJobs(null, 10);
            const body = res.data;
            if (!body.success) {
                setError(body.message || 'Failed to load jobs');
                return;
            }
            const { requests: data, nextCursor, hasMore } = body.data;
            setJobs((data || []).map(mapJob));
            setCursor(nextCursor);
            setHasMore(hasMore);
        } catch (err) {
            setError(err?.response?.data?.message || 'Something went wrong loading your jobs.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchJobs(); }, [fetchJobs]);

    // ── Load more ────────────────────────────────────────────
    const loadMore = useCallback(async () => {
        if (!hasMore || loadingMore) return;
        try {
            setLoadingMore(true);
            const res = await getMyJobs(cursor, 10);
            const body = res.data;
            if (!body.success) return;
            const { requests: data, nextCursor, hasMore: more } = body.data;
            setJobs((prev) => [...prev, ...(data || []).map(mapJob)]);
            setCursor(nextCursor);
            setHasMore(more);
        } catch (err) {
            setError('Failed to load more jobs.');
        } finally {
            setLoadingMore(false);
        }
    }, [cursor, hasMore, loadingMore]);

    // ── IntersectionObserver ─────────────────────────────────
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel) return;
        const observer = new IntersectionObserver(
            (entries) => { if (entries[0].isIntersecting) loadMore(); },
            { threshold: 0.1 }
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [loadMore]);

    // ── Advance status via API ───────────────────────────────
    const advanceJob = async (jobId) => {
        const job = jobs.find((j) => j.id === jobId);

        // Only ACCEPTED jobs can advance through this API
        if (!job || job.rawStatus !== 'ACCEPTED') return;

        const nextStatus = 'IN_PROGRESS';

        setUpdatingId(jobId);

        try {
            const res = await updateJobStatus(jobId, nextStatus);
            const body = res.data;

            if (!body.success) {
                alert(body.message || 'Could not update status');
                return;
            }

            setJobs((prev) =>
                prev.map((j) =>
                    j.id === jobId
                        ? {
                            ...j,
                            currentStep: 1,
                            rawStatus: 'IN_PROGRESS',
                            status: 'in-progress',
                        }
                        : j
                )
            );

            setSelectedJob((prev) =>
                prev && prev.id === jobId
                    ? {
                        ...prev,
                        currentStep: 1,
                        rawStatus: 'IN_PROGRESS',
                        status: 'in-progress',
                    }
                    : prev
            );

        } catch (err) {
            alert(
                err?.response?.data?.message || 'Could not update status'
            );
        } finally {
            setUpdatingId(null);
        }
    };

    // ── UI Helpers ───────────────────────────────────────────
    const getCategoryColor = (category) => {
        const map = {
            Plumbing: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100' },
            Electrical: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-100' },
            Hvac: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100' },
            Carpenter: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-100' },
            Painter: { bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-100' },
        };
        return map[category] || { bg: 'bg-slate-50', text: 'text-slate-600', border: 'border-slate-100' };
    };

    const getCategoryIcon = (category) => {
        const map = {
            Plumbing: 'water_drop',
            Electrical: 'bolt',
            Hvac: 'ac_unit',
            Carpenter: 'carpenter',
            Painter: 'format_paint',
        };
        return map[category] || 'build';
    };

    const getStatusConfig = (status) => {
        const map = {
            'in-progress': { label: 'In Progress', bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200', icon: 'engineering' },
            scheduled: { label: 'Accepted', bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200', icon: 'event' },
            completed: { label: 'Completed', bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200', icon: 'check_circle' },
        };
        return map[status] || map.scheduled;
    };

    // ── Filtered jobs ────────────────────────────────────────
    const filteredJobs = useMemo(() => {
        let result = [...jobs];
        if (activeFilter !== 'all') {
            result = result.filter((job) => job.status === activeFilter);
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(
                (job) =>
                    job.name?.toLowerCase().includes(q) ||
                    job.issue?.toLowerCase().includes(q) ||
                    job.category?.toLowerCase().includes(q) ||
                    job.id?.toLowerCase().includes(q) ||
                    job.address?.toLowerCase().includes(q)
            );
        }
        return result;
    }, [jobs, activeFilter, searchQuery]);

    const counts = {
        all: jobs.length,
        'in-progress': jobs.filter((j) => j.status === 'in-progress').length,
        scheduled: jobs.filter((j) => j.status === 'scheduled').length,
        completed: jobs.filter((j) => j.status === 'completed').length,
    };

    const openCompletionModal = (jobId) => {
        setCompletionJobId(jobId);
        setOtpSent(false);
        setCompletionError(null);
    };

    const closeCompletionModal = () => {
        if (otpSending || otpVerifying) return;

        setCompletionJobId(null);
        setOtpSent(false);
        setCompletionError(null);
    };

    const sendCompletionOtp = async () => {
        if (!completionJobId) return;

        setOtpSending(true);
        setCompletionError(null);

        try {
            const res = await sendCompletionOtpApi(completionJobId);
            const body = res.data;

            if (!body.success) {
                setCompletionError(body.message || 'Unable to send OTP');
                return;
            }

            setOtpSent(true);
        } catch (err) {
            setCompletionError(
                err?.response?.data?.message || 'Unable to send OTP. Please try again.'
            );
        } finally {
            setOtpSending(false);
        }
    };

    const verifyCompletionOtp = async (otp) => {
        if (!completionJobId) return;

        setOtpVerifying(true);
        setCompletionError(null);

        try {
            const res = await verifyCompletionOtpApi(completionJobId, otp);
            const body = res.data;

            if (!body.success) {
                setCompletionError(body.message || 'OTP verification failed');
                return;
            }

            // Update jobs list after backend confirms completion
            setJobs((prev) =>
                prev.map((job) =>
                    job.id === completionJobId
                        ? {
                            ...job,
                            status: 'completed',
                            rawStatus: 'COMPLETED',
                            currentStep: 2,
                        }
                        : job
                )
            );

            // Update currently selected job detail
            setSelectedJob((prev) =>
                prev && prev.id === completionJobId
                    ? {
                        ...prev,
                        status: 'completed',
                        rawStatus: 'COMPLETED',
                        currentStep: 2,
                    }
                    : prev
            );

            // Close popup only after successful verification
            setCompletionJobId(null);
            setOtpSent(false);
            setCompletionError(null);

        } catch (err) {
            setCompletionError(
                err?.response?.data?.message || 'OTP verification failed. Please try again.'
            );
        } finally {
            setOtpVerifying(false);
        }
    };

    return {
        jobs, loading, loadingMore, error,
        hasMore, sentinelRef,
        updatingId, activeFilter, setActiveFilter,
        searchQuery, setSearchQuery,
        selectedJob, setSelectedJob,

        // Completion OTP
        completionJobId,
        otpSent,
        otpSending,
        otpVerifying,
        completionError,
        openCompletionModal,
        closeCompletionModal,
        sendCompletionOtp,
        verifyCompletionOtp,

        filteredJobs, counts,
        fetchJobs, advanceJob,
        steps, filters, formatDate,
        getCategoryColor, getCategoryIcon, getStatusConfig,
    };
};