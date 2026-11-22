
package com.saroj.fixora.model;

import java.io.Serializable;
import java.time.LocalDateTime;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Document(collection = "notifications")
public class Notification implements Serializable {

    private static final long serialVersionUID = 1L;

    @Id
    private String id;

    // One shared notification per customer request
    @Indexed(unique = true)
    private String requestId;

    private String title;
    private String message;

    private String category;
    private String city;

    private LocalDateTime createdAt;
}
