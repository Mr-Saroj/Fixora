
package com.saroj.fixora.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    @Autowired
    private JavaMailSender mailSender;

    // Password Reset OTP
    public void sendOtp(String toEmail, String otp) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("Fixora - Password Reset OTP");

        message.setText(
                "Hello,\n\n" +
                        "Your OTP for resetting your Fixora password is:\n\n" +
                        "  " + otp + "\n\n" +
                        "This OTP is valid for 5 minutes. Do not share it with anyone.\n\n" +
                        "If you did not request this, please ignore this email.\n\n" +
                        "— The Fixora Team");

        mailSender.send(message);
    }

    // Job Completion OTP
    public void sendCompletionOtp(String toEmail, String otp) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("Fixora - Job Completion Verification");

        message.setText(
                "Hello,\n\n" +
                        "Your technician has requested confirmation that your service is completed.\n\n" +
                        "Your completion verification OTP is: " + otp + "\n\n" +
                        "This OTP is valid for 5 minutes.\n\n" +
                        "Please share this OTP with your technician only after confirming that the service is completed.\n\n"
                        +
                        "Thank you,\n" +
                        "Fixora Team");

        mailSender.send(message);
    }

    public void sendRequestConfirmation(
            String toEmail,
            String requestId,
            String category,
            String city) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(toEmail);
        message.setSubject("Fixora - Service Request Created");

        message.setText(
                "Hello,\n\n" +
                        "Your service request has been successfully created!\n\n" +
                        "Request ID: " + requestId + "\n" +
                        "Service: " + category + "\n" +
                        "City: " + city + "\n\n" +
                        "Our technicians will be notified about your request.\n\n" +
                        "Thank you for choosing Fixora!\n" +
                        "Fixora Team");

        mailSender.send(message);
    }
}
