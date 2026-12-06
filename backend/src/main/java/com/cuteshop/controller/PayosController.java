package com.cuteshop.controller;

import com.cuteshop.dto.response.ResponseDTOs.ApiResponse;
import com.cuteshop.dto.response.ResponseDTOs.OrderResponse;
import com.cuteshop.service.impl.PayosService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/payments/payos")
@RequiredArgsConstructor
public class PayosController {

    private final PayosService payosService;

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatus() {
        return ResponseEntity.ok(ApiResponse.success(Map.of("enabled", payosService.isConfigured())));
    }

    @PostMapping("/create/{orderId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createPaymentLink(
            @PathVariable Long orderId,
            HttpServletRequest request) {
        String origin = request.getHeader("Origin");
        try {
            Map<String, Object> result = payosService.createPaymentLink(orderId, origin);
            return ResponseEntity.ok(ApiResponse.success("Tạo link thanh toán PayOS thành công", result));
        } catch (IllegalStateException | IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @GetMapping("/verify/{orderId}")
    public ResponseEntity<ApiResponse<OrderResponse>> verifyPayment(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.success(payosService.verifyOrderPayment(orderId)));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, Object>> handleWebhook(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> res = payosService.handleWebhook(payload);
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }
}
