
import API from '../../../services/api';

// Fetch notifications for the logged-in technician
export const getNotifications = () => API.get('/notifications');
