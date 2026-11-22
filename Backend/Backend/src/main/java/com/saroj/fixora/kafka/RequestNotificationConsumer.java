
package com.saroj.fixora.kafka;

import java.time.LocalDateTime;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.saroj.fixora.dto.RequestEvent;
import com.saroj.fixora.model.Notification;
import com.saroj.fixora.repository.NotificationRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class RequestNotificationConsumer {

    private final NotificationRepository notificationRepository;

    @KafkaListener(
            topics = "request-events",
            groupId = "fixora-notification-group"
    )
    public void consumeRequestEvent(RequestEvent event) {

        if (event == null ||
                !"REQUEST_CREATED".equals(event.getEvent())) {
            return;
        }

        createNotification(event);
    }

    private void createNotification(RequestEvent event) {

        if (notificationRepository.existsByRequestId(event.getRequestId())) {
            return;
        }

        Notification notification = new Notification();

        notification.setRequestId(event.getRequestId());
        notification.setTitle("New Job Available!");

        notification.setMessage(
                "A new " + event.getCategory()
                        + " job is available in "
                        + event.getCity()
        );

        notification.setCategory(event.getCategory());
        notification.setCity(event.getCity());
        notification.setCreatedAt(LocalDateTime.now());

        try {
            notificationRepository.save(notification);
        } catch (DuplicateKeyException exception) {
            // A duplicate event was already processed.
            // The unique requestId index prevents duplicate documents.
        }
    }
}
