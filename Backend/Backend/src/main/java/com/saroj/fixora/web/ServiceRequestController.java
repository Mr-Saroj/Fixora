package com.saroj.fixora.web;

import com.saroj.fixora.dto.RatingRequest;
import com.saroj.fixora.dto.ServiceRequestDTO;
import com.saroj.fixora.dto.UpdateStatusRequest;
import com.saroj.fixora.dto.VerifyCompletionOtpRequest;
import com.saroj.fixora.response.ApiResponse;
import com.saroj.fixora.service.ServiceRequestService;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
public class ServiceRequestController {


    private final ServiceRequestService requestService;

    // Customer creates a new service request
    @PostMapping
    public ResponseEntity<ApiResponse<?>> createRequest(
            @RequestBody ServiceRequestDTO dto,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.createRequest(dto, email));
    }

    // Technician sees only requests matching their technicianType
    @GetMapping("/technician")
    public ResponseEntity<ApiResponse<?>> getRequestsForTechnician(
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.getRequestsForTechnician(email, cursor, size));
    }

    // Customer sees their own submitted requests
    @GetMapping("/my-requests")
    public ResponseEntity<ApiResponse<?>> getMyRequests(
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.getMyRequests(email, cursor, size));
    }

    @PatchMapping("/{id}/accept")
    public ResponseEntity<ApiResponse<?>> acceptRequest(
            @PathVariable String id,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.acceptRequest(id, email));
    }

    // Technician's own accepted/in-progress/completed jobs
    @GetMapping("/my-jobs")
    public ResponseEntity<ApiResponse<?>> getMyJobs(
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.getMyJobs(email, cursor, size));
    }

    // Technician updates status of a job they own
    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<?>> updateStatus(
            @PathVariable String id,
            @RequestBody UpdateStatusRequest dto,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.updateRequestStatus(id, email, dto));
    }

    // 🔑 NEW — customer rates the technician for a completed job
    @PatchMapping("/{id}/rate")
    public ResponseEntity<ApiResponse<?>> rateTechnician(
            @PathVariable String id,
            @RequestBody RatingRequest dto,
            Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(requestService.rateTechnician(id, email, dto));
    }

    @PostMapping("/{requestId}/completion-otp")
    public ResponseEntity<ApiResponse<?>> sendCompletionOtp(
            @PathVariable String requestId,
            Authentication authentication) {

        ApiResponse<?> response = requestService.sendCompletionOtp(
                requestId,
                authentication.getName());

        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{requestId}/verify-completion-otp")
    public ResponseEntity<ApiResponse<?>> verifyCompletionOtp(
            @PathVariable String requestId,
            @RequestBody VerifyCompletionOtpRequest dto,
            Authentication authentication) {

        ApiResponse<?> response = requestService.verifyCompletionOtp(
                requestId,
                authentication.getName(),
                dto.getOtp());

        return ResponseEntity.ok(response);
    }
}