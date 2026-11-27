package com.saroj.fixora.kafka;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import com.saroj.fixora.dto.RequestEvent;
import com.saroj.fixora.service.EmailService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class RequestEmailConsumer {

    private final EmailService emailService;

    @KafkaListener(
        topics = "request-events",
        groupId = "fixora-email-group"
    )
    public void consumeRequestEvent(RequestEvent event) {

        if (event == null) {
            return;
        }

        emailService.sendRequestConfirmation(
                event.getCustomerEmail(),
                event.getRequestId(),
                event.getCategory(),
                event.getCity()
        );

        log.info("Confirmation email sent for request {}",
                event.getRequestId());
    }
}