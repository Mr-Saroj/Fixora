
import { useState, useRef } from 'react';
import { createRequest } from '../services/requestService';
import { uploadPhotosToCloudinary } from '../services/cloudinaryService';

const CATEGORY_MAP = {
    plumbing: 'PLUMBER',
    electrical: 'ELECTRICIAN',
    hvac: 'HVAC',
    carpentry: 'CARPENTER',
    painting: 'PAINTER',
    cleaning: 'CLEANER',
    appliance: 'APPLIANCE_REPAIR',
    other: 'OTHER',
};

const URGENCY_MAP = {
    standard: 'STANDARD',
    emergency: 'EMERGENCY',
};

const initialFormState = {
    fullName: '',
    mobileNumber: '',
    location: '',
    state: '',
    district: '',
    city: '',
    pinCode: '',
    nearbyLandmark: '',
    category: '',
    description: '',
    urgency: 'standard',
};

export const useRequest = () => {
    const [formData, setFormData] = useState(initialFormState);
    const [uploadedPhotos, setUploadedPhotos] = useState([]);
    const [locationStatus, setLocationStatus] = useState('idle');
    const [formSubmitted, setFormSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState(null);

    const fileInputRef = useRef(null);

    // Handle text/select input changes
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Handle photo upload
    const handlePhotoUpload = (e) => {
        const files = Array.from(e.target.files);

        if (files.length === 0) return;

        const remainingSlots = 5 - uploadedPhotos.length;
        const selectedFiles = files.slice(0, remainingSlots);

        const newPhotos = selectedFiles.map((file) => ({
            file,
            preview: URL.createObjectURL(file),
            name: file.name,
            size: (file.size / 1024).toFixed(1) + ' KB',
        }));

        setUploadedPhotos((prev) => [...prev, ...newPhotos]);

        e.target.value = '';
    };

    // Remove a single photo
    const removePhoto = (index) => {
        setUploadedPhotos((prev) => {
            URL.revokeObjectURL(prev[index].preview);

            return prev.filter((_, i) => i !== index);
        });
    };

    // Fetch current location and extract address details
    const fetchCurrentLocation = () => {
        if (!navigator.geolocation) {
            setLocationStatus('error');
            return;
        }

        setLocationStatus('fetching');

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;

                try {
                    const url =
                        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1&zoom=18`;

                    const response = await fetch(url, {
                        headers: {
                            'Accept-Language': 'en',
                        },
                    });

                    if (!response.ok) {
                        throw new Error('Location lookup failed');
                    }

                    const data = await response.json();
                    const addr = data?.address || {};

                    const localArea =
                        addr.neighbourhood ||
                        addr.suburb ||
                        addr.quarter ||
                        addr.village ||
                        addr.hamlet ||
                        '';

                    const city =
                        addr.city ||
                        addr.town ||
                        addr.municipality ||
                        '';

                    const district =
                        addr.state_district ||
                        addr.county ||
                        '';

                    const state = addr.state || '';
                    const pinCode = addr.postcode || '';

                    const addressParts = [
                        addr.house_number && addr.road
                            ? `${addr.house_number} ${addr.road}`
                            : addr.road,
                        localArea,
                        city,
                        district,
                        state,
                        pinCode,
                    ].filter(Boolean);

                    const fullAddress =
                        addressParts.length > 0
                            ? [...new Set(addressParts)].join(', ')
                            : data?.display_name || '';

                    setFormData((prev) => ({
                        ...prev,
                        location: fullAddress,
                        state,
                        district,
                        city,
                        pinCode,
                    }));

                    setLocationStatus('success');

                } catch (error) {
                    console.error('Reverse geocoding error:', error);
                    setLocationStatus('error');
                }
            },
            (error) => {
                console.error('Geolocation error:', error);
                setLocationStatus('error');
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0,
            }
        );
    };

    // Handle form submission
    const handleSubmit = async (e) => {
        e.preventDefault();

        setSubmitError(null);
        setIsSubmitting(true);

        try {
            // 1. Upload photos to Cloudinary
            let photoUrls = [];

            if (uploadedPhotos.length > 0) {
                const files = uploadedPhotos.map((p) => p.file);
                photoUrls = await uploadPhotosToCloudinary(files);
            }

            // 2. Build backend payload
            const payload = {
                fullName: formData.fullName,
                mobileNumber: formData.mobileNumber,

                // Customer location
                location: formData.location,
                state: formData.state,
                district: formData.district,
                city: formData.city,
                pinCode: formData.pinCode,
                nearbyLandmark: formData.nearbyLandmark,

                category:
                    CATEGORY_MAP[formData.category] || formData.category,

                description: formData.description,

                urgency:
                    URGENCY_MAP[formData.urgency] || formData.urgency,

                photoUrls,
            };

            // 3. Submit request
            const response = await createRequest(payload);
            const data = response.data;

            if (data.success) {
                setFormSubmitted(true);
            } else {
                const message =
                    data.message || 'Failed to submit request.';

                setSubmitError(message);
                alert(message);
            }

        } catch (error) {
            const message =
                error.response?.data?.message ||
                error.message ||
                'Failed to submit request. Please try again.';

            setSubmitError(message);
            alert(message);

        } finally {
            setIsSubmitting(false);
        }
    };

    // Reset form
    const handleReset = () => {
        setFormData(initialFormState);

        uploadedPhotos.forEach((photo) => {
            URL.revokeObjectURL(photo.preview);
        });

        setUploadedPhotos([]);
        setLocationStatus('idle');
        setFormSubmitted(false);
        setSubmitError(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const viewRequest = () => setFormSubmitted(false);

    return {
        formData,
        setFormData,
        uploadedPhotos,
        locationStatus,
        formSubmitted,
        isSubmitting,
        submitError,
        fileInputRef,
        handleInputChange,
        handlePhotoUpload,
        removePhoto,
        fetchCurrentLocation,
        handleSubmit,
        handleReset,
        viewRequest,
    };
};
