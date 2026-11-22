
package com.saroj.fixora.service;

import java.util.List;

import com.saroj.fixora.model.Notification;

public interface NotificationService {

    List<Notification> getMyNotifications(String technicianEmail);
}
