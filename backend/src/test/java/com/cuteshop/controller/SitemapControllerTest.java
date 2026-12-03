package com.cuteshop.controller;

import com.cuteshop.entity.Product;
import com.cuteshop.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SitemapControllerTest {

    @Mock
    private ProductRepository productRepository;

    private SitemapController controller;

    @BeforeEach
    void setUp() {
        controller = new SitemapController(productRepository, "");
    }

    @Test
    void getSitemap_usesBaseUrlAndIncludesActiveProducts() {
        Product p1 = Product.builder().id(10L).name("Squishy Mochi").price(BigDecimal.valueOf(50000)).active(true).build();
        p1.setCreatedAt(LocalDateTime.of(2026, 11, 20, 10, 0));
        p1.setUpdatedAt(LocalDateTime.of(2026, 12, 1, 14, 30));

        when(productRepository.findByActiveTrueOrderByIdDesc()).thenReturn(List.of(p1));

        MockHttpServletRequest req = new MockHttpServletRequest();
        ResponseEntity<String> res = controller.getSitemap("https://peatea-demo.vercel.app/", req);

        assertThat(res.getStatusCode().value()).isEqualTo(200);
        assertThat(res.getHeaders().getContentType().toString()).contains("application/xml");
        assertThat(res.getBody())
                .contains("<loc>https://peatea-demo.vercel.app/</loc>")
                .contains("<loc>https://peatea-demo.vercel.app/shop</loc>")
                .contains("<loc>https://peatea-demo.vercel.app/taobao</loc>")
                .contains("<loc>https://peatea-demo.vercel.app/product/10</loc>")
                .contains("<lastmod>2026-12-01</lastmod>");
    }

    @Test
    void getSitemap_rejectsInvalidBaseUrlAndFallsBackToForwardedHeaders() {
        when(productRepository.findByActiveTrueOrderByIdDesc()).thenReturn(List.of());

        MockHttpServletRequest req = new MockHttpServletRequest();
        req.addHeader("X-Forwarded-Proto", "https");
        req.addHeader("X-Forwarded-Host", "peatea.vercel.app");

        ResponseEntity<String> res = controller.getSitemap("javascript:alert(1)", req);

        assertThat(res.getBody())
                .contains("<loc>https://peatea.vercel.app/</loc>")
                .doesNotContain("javascript:");
    }
}
