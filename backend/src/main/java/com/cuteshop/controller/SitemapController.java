package com.cuteshop.controller;

import com.cuteshop.entity.Product;
import com.cuteshop.repository.ProductRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
public class SitemapController {

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ISO_LOCAL_DATE;
    private static final MediaType XML_UTF8 = MediaType.parseMediaType("application/xml; charset=UTF-8");

    private record StaticRoute(String path, String changeFreq, String priority) {}

    private static final List<StaticRoute> STATIC_ROUTES = List.of(
            new StaticRoute("/", "daily", "1.0"),
            new StaticRoute("/shop", "daily", "0.9"),
            new StaticRoute("/taobao", "weekly", "0.8"),
            new StaticRoute("/privacy", "monthly", "0.3"),
            new StaticRoute("/terms", "monthly", "0.3")
    );

    private final ProductRepository productRepository;
    private final String configuredFrontendUrl;

    public SitemapController(
            ProductRepository productRepository,
            @Value("${app.frontend.url:}") String configuredFrontendUrl) {
        this.productRepository = productRepository;
        this.configuredFrontendUrl = configuredFrontendUrl;
    }

    @GetMapping(value = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public ResponseEntity<String> getSitemap(
            @RequestParam(required = false) String baseUrl,
            HttpServletRequest request) {

        String origin = resolveOrigin(baseUrl, request);
        List<Product> products = productRepository.findByActiveTrueOrderByIdDesc();

        StringBuilder xml = new StringBuilder(1024);
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");

        for (StaticRoute route : STATIC_ROUTES) {
            appendUrl(xml, origin + route.path(), null, route.changeFreq(), route.priority());
        }

        for (Product product : products) {
            if (product.getId() == null) continue;
            LocalDateTime lastModDt = product.getUpdatedAt() != null ? product.getUpdatedAt() : product.getCreatedAt();
            String lastMod = lastModDt != null ? lastModDt.format(DATE_FMT) : null;
            appendUrl(xml, origin + "/product/" + product.getId(), lastMod, "weekly", "0.8");
        }

        xml.append("</urlset>\n");

        return ResponseEntity.ok()
                .contentType(XML_UTF8)
                .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).cachePublic())
                .body(xml.toString());
    }

    private String resolveOrigin(String baseUrl, HttpServletRequest request) {
        String normalizedParam = normalizeHttpOrigin(baseUrl);
        if (normalizedParam != null) {
            return normalizedParam;
        }

        String normalizedConfigured = normalizeHttpOrigin(configuredFrontendUrl);
        if (normalizedConfigured != null) {
            return normalizedConfigured;
        }

        String forwardedProto = firstHeaderValue(request.getHeader("X-Forwarded-Proto"));
        String forwardedHost = firstHeaderValue(request.getHeader("X-Forwarded-Host"));
        if (forwardedHost != null) {
            String proto = ("http".equalsIgnoreCase(forwardedProto) || "https".equalsIgnoreCase(forwardedProto))
                    ? forwardedProto.toLowerCase()
                    : "https";
            String fromForwarded = normalizeHttpOrigin(proto + "://" + forwardedHost);
            if (fromForwarded != null) {
                return fromForwarded;
            }
        }

        String scheme = request.getScheme();
        String host = request.getServerName();
        int port = request.getServerPort();
        boolean isDefaultPort = ("http".equalsIgnoreCase(scheme) && port == 80)
                || ("https".equalsIgnoreCase(scheme) && port == 443)
                || port <= 0;
        return scheme + "://" + host + (isDefaultPort ? "" : ":" + port);
    }

    private static String normalizeHttpOrigin(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            URI uri = URI.create(raw.trim());
            String scheme = uri.getScheme();
            String authority = uri.getRawAuthority();
            if (scheme == null || authority == null || authority.isBlank()) return null;
            String lowerScheme = scheme.toLowerCase();
            if (!"http".equals(lowerScheme) && !"https".equals(lowerScheme)) return null;
            return lowerScheme + "://" + authority;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private static String firstHeaderValue(String header) {
        if (header == null || header.isBlank()) return null;
        return header.split(",")[0].trim();
    }

    private static void appendUrl(StringBuilder xml, String loc, String lastMod, String changeFreq, String priority) {
        xml.append("  <url>\n");
        xml.append("    <loc>").append(escapeXml(loc)).append("</loc>\n");
        if (lastMod != null) {
            xml.append("    <lastmod>").append(escapeXml(lastMod)).append("</lastmod>\n");
        }
        xml.append("    <changefreq>").append(changeFreq).append("</changefreq>\n");
        xml.append("    <priority>").append(priority).append("</priority>\n");
        xml.append("  </url>\n");
    }

    private static String escapeXml(String value) {
        StringBuilder out = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '&' -> out.append("&amp;");
                case '<' -> out.append("&lt;");
                case '>' -> out.append("&gt;");
                case '"' -> out.append("&quot;");
                case '\'' -> out.append("&apos;");
                default -> out.append(c);
            }
        }
        return out.toString();
    }
}
