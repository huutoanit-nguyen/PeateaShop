package com.cuteshop.service.impl;

import com.cuteshop.entity.Order;
import com.cuteshop.repository.OrderRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PayosServiceTest {

    private static final String CHECKSUM_KEY = "test_checksum_key_123456";

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private OrderServiceImpl orderService;
    @Mock
    private RestTemplate restTemplate;

    private PayosService payosService;

    @BeforeEach
    void setUp() {
        payosService = new PayosService(
                orderRepository,
                orderService,
                restTemplate,
                "client-id",
                "api-key",
                CHECKSUM_KEY,
                "https://api-merchant.payos.vn",
                "http://localhost:5173"
        );
    }

    @Test
    void handleWebhook_validSignatureMarksOrderPaid() {
        Order order = Order.builder()
                .id(7L)
                .orderCode("SH-1007")
                .payosOrderCode(1796000000012L)
                .total(BigDecimal.valueOf(250000))
                .paymentMethod(Order.PaymentMethod.PAYOS)
                .paymentStatus(Order.PaymentStatus.PENDING)
                .status(Order.OrderStatus.PENDING)
                .build();

        when(orderRepository.findByPayosOrderCode(1796000000012L)).thenReturn(Optional.of(order));
        when(orderService.markOrderPaid(order)).thenReturn(order);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("orderCode", 1796000000012L);
        data.put("amount", 250000);
        data.put("description", "Peatea SH-1007");
        data.put("code", "00");
        data.put("desc", "success");

        String sig = PayosService.hmacSha256Hex(PayosService.buildSortedQueryString(data), CHECKSUM_KEY);

        Map<String, Object> payload = Map.of(
                "code", "00",
                "desc", "success",
                "success", true,
                "data", data,
                "signature", sig
        );

        Map<String, Object> result = payosService.handleWebhook(payload);

        assertThat(result).containsEntry("received", true).containsEntry("matched", true);
        verify(orderService).markOrderPaid(order);
    }

    @Test
    void handleWebhook_invalidSignatureThrows() {
        Map<String, Object> data = Map.of(
                "orderCode", 1796000000012L,
                "amount", 250000
        );
        Map<String, Object> payload = Map.of(
                "code", "00",
                "success", true,
                "data", data,
                "signature", "0000000000000000000000000000000000000000000000000000000000000000"
        );

        assertThatThrownBy(() -> payosService.handleWebhook(payload))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("signature");
        verify(orderService, never()).markOrderPaid(any());
    }

    @Test
    void handleWebhook_unknownOrderCodePingSucceedsGracefully() {
        when(orderRepository.findByPayosOrderCode(123L)).thenReturn(Optional.empty());

        Map<String, Object> data = Map.of(
                "orderCode", 123L,
                "amount", 3000,
                "description", "VQRIO123"
        );
        String sig = PayosService.hmacSha256Hex(PayosService.buildSortedQueryString(data), CHECKSUM_KEY);

        Map<String, Object> payload = Map.of(
                "code", "00",
                "success", true,
                "data", data,
                "signature", sig
        );

        Map<String, Object> result = payosService.handleWebhook(payload);
        assertThat(result).containsEntry("received", true).containsEntry("matched", false);
        verify(orderService, never()).markOrderPaid(any());
    }
}
