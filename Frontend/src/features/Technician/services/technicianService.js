// technicianService.js
import API from '../../../services/api';

export const getMatchingRequests = (cursor = null, size = 10) => {
    const params = { size };
    if (cursor) params.cursor = cursor;
    return API.get('/requests/technician', { params });
};

export const acceptRequest = (id) =>
    API.patch(`/requests/${id}/accept`);

export const declineRequest = (id) =>
    API.patch(`/requests/${id}/decline`);

export const getMyJobs = (cursor = null, size = 10) => {
    const params = { size };
    if (cursor) params.cursor = cursor;
    return API.get('/requests/my-jobs', { params });
};

// Only for ACCEPTED -> IN_PROGRESS
export const updateJobStatus = (id, status) =>
    API.patch(`/requests/${id}/status`, { status });

// Request completion OTP
export const sendCompletionOtp = (id) =>
    API.post(`/requests/${id}/completion-otp`);

// Verify OTP and complete job
export const verifyCompletionOtp = (id, otp) =>
    API.patch(`/requests/${id}/verify-completion-otp`, { otp });

export const getSubscriptionStatus = () =>
    API.get('/payment/subscription-status');