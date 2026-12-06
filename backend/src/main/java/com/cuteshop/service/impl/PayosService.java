package com.cuteshop.service.impl;

import com.cuteshop.dto.response.ResponseDTOs.OrderResponse;
import com.cuteshop.entity.Order;
import com.cuteshop.entity.OrderItem;
import com.cuteshop.repository.OrderRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.MapperFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.json.JsonMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class PayosService {

    private static final ObjectMapper SORTED_MAPPER = JsonMapper.builder()
            .configure(MapperFeature.SORT_PROPERTIES_ALPHABETICALLY, true)
            .configure(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS, true)
            .build();

    private final OrderRepository orderRepository;
    private final OrderServiceImpl orderService;
    private final RestTemplate restTemplate;
    private final String clientId;
    private final String apiKey;
    private final String checksumKey;
    private final String apiUrl;
    private final String defaultFrontendUrl;

    public PayosService(
            OrderRepository orderRepository,
            OrderServiceImpl orderService,
            RestTemplate restTemplate,
            @Value("${payos.client-id:}") String clientId,
            @Value("${payos.api-key:}") String apiKey,
            @Value("${payos.checksum-key:}") String checksumKey,
            @Value("${payos.api-url:https://api-merchant.payos.vn}") String apiUrl,
            @Value("${app.frontend.url:http://localhost:5173}") String defaultFrontendUrl) {
        this.orderRepository = orderRepository;
        this.orderService = orderService;
        this.restTemplate = restTemplate;
        this.clientId = clientId != null ? clientId.trim() : "";
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.checksumKey = checksumKey != null ? checksumKey.trim() : "";
        this.apiUrl = (apiUrl != null && !apiUrl.isBlank()) ? apiUrl.replaceAll("/+$", "") : "https://api-merchant.payos.vn";
        this.defaultFrontendUrl = (defaultFrontendUrl != null && !defaultFrontendUrl.isBlank())
                ? defaultFrontendUrl.replaceAll("/+$", "")
                : "http://localhost:5173";
    }

    public boolean isConfigured() {
        return !clientId.isBlank() && !apiKey.isBlank() && !checksumKey.isBlank();
    }

    @Transactional
    public Map<String, Object> createPaymentLink(Long orderId, String frontendOrigin) {
        if (!isConfigured()) {
            throw new IllegalStateException("Cổng thanh toán PayOS chưa được cấu hình (thiếu PAYOS_CLIENT_ID / PAYOS_API_KEY / PAYOS_CHECKSUM_KEY).");
        }

        Order order = orderService.getAccessibleOrder(orderId);
        if (order.getPaymentMethod() != Order.PaymentMethod.PAYOS) {
            throw new IllegalArgumentException("Đơn hàng không sử dụng phương thức thanh toán PayOS.");
        }
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            throw new IllegalStateException("Đơn hàng này đã được thanh toán.");
        }

        // Reuse existing PayOS link if still pending on PayOS
        if (order.getPayosOrderCode() != null && order.getPayosCheckoutUrl() != null && !order.getPayosCheckoutUrl().isBlank()) {
            Map<String, Object> existingData = fetchPaymentInfo(order.getPayosOrderCode());
            if (existingData != null) {
                String existingStatus = String.valueOf(existingData.get("status"));
                if ("PAID".equalsIgnoreCase(existingStatus)) {
                    orderService.markOrderPaid(order);
                    throw new IllegalStateException("Đơn hàng này đã được thanh toán.");
                }
                if ("PENDING".equalsIgnoreCase(existingStatus) || "PROCESSING".equalsIgnoreCase(existingStatus)) {
                    return Map.of(
                            "checkoutUrl", order.getPayosCheckoutUrl(),
                            "qrCode", String.valueOf(existingData.getOrDefault("qrCode", "")),
                            "payosOrderCode", order.getPayosOrderCode(),
                            "orderCode", order.getOrderCode(),
                            "amount", order.getTotal().longValue()
                    );
                }
            }
        }

        long payosOrderCode = generatePayosOrderCode();
        long amount = order.getTotal().longValue();
        if (amount <= 0) {
            throw new IllegalArgumentException("Số tiền thanh toán không hợp lệ.");
        }

        String rawDesc = "Peatea " + order.getOrderCode();
        String description = rawDesc.length() > 25 ? rawDesc.substring(0, 25) : rawDesc;

        String origin = normalizeOrigin(frontendOrigin);
        String returnUrl = origin + "/checkout/payos-return?orderId=" + order.getId();
        String cancelUrl = origin + "/checkout/payos-return?orderId=" + order.getId() + "&cancelled=1";

        String signaturePayload = "amount=" + amount
                + "&cancelUrl=" + cancelUrl
                + "&description=" + description
                + "&orderCode=" + payosOrderCode
                + "&returnUrl=" + returnUrl;
        String signature = hmacSha256Hex(signaturePayload, checksumKey);

        List<Map<String, Object>> payosItems = new ArrayList<>();
        for (OrderItem item : order.getItems()) {
            payosItems.add(Map.of(
                    "name", item.getProductName(),
                    "quantity", item.getQuantity(),
                    "price", item.getUnitPrice().longValue()
            ));
        }
        if (order.getShippingFee() != null && order.getShippingFee().compareTo(BigDecimal.ZERO) > 0) {
            payosItems.add(Map.of(
                    "name", "Phí vận chuyển",
                    "quantity", 1,
                    "price", order.getShippingFee().longValue()
            ));
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("orderCode", payosOrderCode);
        body.put("amount", amount);
        body.put("description", description);
        body.put("items", payosItems);
        body.put("returnUrl", returnUrl);
        body.put("cancelUrl", cancelUrl);
        body.put("signature", signature);

        HttpHeaders headers = buildHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                apiUrl + "/v2/payment-requests",
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                new ParameterizedTypeReference<>() {}
        );

        Map<String, Object> resBody = response.getBody();
        if (resBody == null || !"00".equals(String.valueOf(resBody.get("code")))) {
            String desc = resBody != null ? String.valueOf(resBody.get("desc")) : "Không nhận được phản hồi từ PayOS";
            throw new IllegalStateException("Không thể tạo link thanh toán PayOS: " + desc);
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> data = (Map<String, Object>) resBody.get("data");
        if (data == null || data.get("checkoutUrl") == null) {
            throw new IllegalStateException("PayOS không trả về checkoutUrl.");
        }

        String checkoutUrl = String.valueOf(data.get("checkoutUrl"));
        order.setPayosOrderCode(payosOrderCode);
        order.setPayosCheckoutUrl(checkoutUrl);
        orderRepository.save(order);

        return Map.of(
                "checkoutUrl", checkoutUrl,
                "qrCode", String.valueOf(data.getOrDefault("qrCode", "")),
                "payosOrderCode", payosOrderCode,
                "orderCode", order.getOrderCode(),
                "amount", amount
        );
    }

    @Transactional
    public OrderResponse verifyOrderPayment(Long orderId) {
        Order order = orderService.getAccessibleOrder(orderId);
        if (order.getPaymentStatus() == Order.PaymentStatus.PAID) {
            return orderService.toResponse(order);
        }
        if (!isConfigured() || order.getPayosOrderCode() == null) {
            return orderService.toResponse(order);
        }

        Map<String, Object> data = fetchPaymentInfo(order.getPayosOrderCode());
        if (data != null && "PAID".equalsIgnoreCase(String.valueOf(data.get("status")))) {
            long paidAmount = toLong(data.get("amountPaid"));
            if (paidAmount <= 0) {
                paidAmount = toLong(data.get("amount"));
            }
            if (paidAmount >= order.getTotal().longValue()) {
                order = orderService.markOrderPaid(order);
            }
        }
        return orderService.toResponse(order);
    }

    @Transactional
    public Map<String, Object> handleWebhook(Map<String, Object> payload) {
        if (!isConfigured()) {
            throw new IllegalStateException("PayOS is not configured");
        }
        if (payload == null) {
            throw new IllegalArgumentException("Empty webhook payload");
        }

        Object rawData = payload.get("data");
        String signature = payload.get("signature") != null ? String.valueOf(payload.get("signature")) : "";
        if (!(rawData instanceof Map<?, ?> rawMap) || signature.isBlank()) {
            throw new IllegalArgumentException("Invalid PayOS webhook format");
        }

        Map<String, Object> data = new LinkedHashMap<>();
        rawMap.forEach((k, v) -> data.put(String.valueOf(k), v));

        if (!verifyWebhookSignature(data, signature)) {
            throw new IllegalArgumentException("Invalid PayOS webhook signature");
        }

        boolean success = Boolean.TRUE.equals(payload.get("success")) || "00".equals(String.valueOf(payload.get("code")));
        if (!success) {
            return Map.of("received", true, "matched", false);
        }

        long payosOrderCode = toLong(data.get("orderCode"));
        if (payosOrderCode <= 0) {
            return Map.of("received", true, "matched", false);
        }

        Optional<Order> maybeOrder = orderRepository.findByPayosOrderCode(payosOrderCode);
        if (maybeOrder.isEmpty()) {
            // Also allows PayOS webhook verification test ping (orderCode=123) to succeed
            return Map.of("received", true, "matched", false);
        }

        Order order = maybeOrder.get();
        long paidAmount = toLong(data.get("amount"));
        if (paidAmount >= order.getTotal().longValue()) {
            orderService.markOrderPaid(order);
            return Map.of("received", true, "matched", true, "orderCode", order.getOrderCode());
        }

        return Map.of("received", true, "matched", true, "underpaid", true);
    }

    public boolean verifyWebhookSignature(Map<String, Object> data, String signature) {
        String dataStr = buildSortedQueryString(data);
        String expected = hmacSha256Hex(dataStr, checksumKey);
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                signature.trim().toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8)
        );
    }

    public static String buildSortedQueryString(Map<String, Object> data) {
        TreeMap<String, Object> sorted = new TreeMap<>(data);
        StringBuilder sb = new StringBuilder();
        boolean first = true;
        for (Map.Entry<String, Object> entry : sorted.entrySet()) {
            if (!first) sb.append('&');
            first = false;
            sb.append(entry.getKey()).append('=').append(stringifyValue(entry.getValue()));
        }
        return sb.toString();
    }

    private static String stringifyValue(Object value) {
        if (value == null) return "";
        if (value instanceof String s) {
            return ("null".equals(s) || "undefined".equals(s)) ? "" : s;
        }
        if (value instanceof Collection<?> || value instanceof Map<?, ?>) {
            try {
                return SORTED_MAPPER.writeValueAsString(value);
            } catch (JsonProcessingException e) {
                return String.valueOf(value);
            }
        }
        return String.valueOf(value);
    }

    public static String hmacSha256Hex(String data, String key) {
        try {
            Mac sha256 = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256.init(secretKey);
            byte[] hash = sha256.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256", e);
        }
    }

    private Map<String, Object> fetchPaymentInfo(Long payosOrderCode) {
        try {
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    apiUrl + "/v2/payment-requests/" + payosOrderCode,
                    HttpMethod.GET,
                    new HttpEntity<>(buildHeaders()),
                    new ParameterizedTypeReference<>() {}
            );
            Map<String, Object> resBody = response.getBody();
            if (resBody != null && "00".equals(String.valueOf(resBody.get("code")))) {
                @SuppressWarnings("unchecked")
                Map<String, Object> data = (Map<String, Object>) resBody.get("data");
                return data;
            }
        } catch (Exception ignored) {
            // Fall through and let caller handle null
        }
        return null;
    }

    private HttpHeaders buildHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.set("x-client-id", clientId);
        headers.set("x-api-key", apiKey);
        return headers;
    }

    private String normalizeOrigin(String frontendOrigin) {
        if (frontendOrigin != null && !frontendOrigin.isBlank()) {
            String trimmed = frontendOrigin.trim().replaceAll("/+$", "");
            if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
                return trimmed;
            }
        }
        return defaultFrontendUrl;
    }

    private static long generatePayosOrderCode() {
        long ts = System.currentTimeMillis();
        int rand = ThreadLocalRandom.current().nextInt(10, 99);
        return ts * 100L + rand;
    }

    private static long toLong(Object val) {
        if (val instanceof Number n) return n.longValue();
        if (val instanceof String s && !s.isBlank()) {
            try {
                return Long.parseLong(s.trim());
            } catch (NumberFormatException ignored) {
                return 0L;
            }
        }
        return 0L;
    }
}
