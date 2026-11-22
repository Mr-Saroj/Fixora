package com.saroj.fixora.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.mongodb.repository.MongoRepository;

import com.saroj.fixora.model.Notification;

public interface NotificationRepository
        extends MongoRepository<Notification, String> {

    boolean existsByRequestId(String requestId);

    List<Notification>
    findByCategoryIgnoreCaseAndCityIgnoreCaseOrderByCreatedAtDesc(
            String category,
            String city
    );

    Optional<Notification> findByRequestId(String requestId);
}