
package com.saroj.fixora.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;

import com.saroj.fixora.model.Notification;
import com.saroj.fixora.model.TechnicianProfile;
import com.saroj.fixora.model.User;
import com.saroj.fixora.repository.NotificationRepository;
import com.saroj.fixora.repository.TechnicianProfileRepository;
import com.saroj.fixora.repository.UserRepository;
import com.saroj.fixora.service.NotificationService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final TechnicianProfileRepository technicianProfileRepository;

    @Override
    public List<Notification> getMyNotifications(String technicianEmail) {

        // Get logged-in technician
        User user = userRepository.findByEmail(technicianEmail)
                .orElseThrow(() ->
                        new RuntimeException("Technician not found"));

        // Get technician profile
        TechnicianProfile profile =
                technicianProfileRepository.findByUserId(user.getId())
                        .orElseThrow(() ->
                                new RuntimeException("Technician profile not found"));

        String category = profile.getTechnicianType().name();
        String city = profile.getCity();

        // Return shared notifications matching technician category and city
        return notificationRepository
                .findByCategoryIgnoreCaseAndCityIgnoreCaseOrderByCreatedAtDesc(
                        category,
                        city
                );
    }
}
