
package com.saroj.fixora;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;

import io.github.cdimascio.dotenv.Dotenv;

@SpringBootApplication
@EnableCaching
public class BackendApplication {

    public static void main(String[] args) throws Exception {

        // Load other environment variables
        Dotenv dotenv = Dotenv.configure()
                .ignoreIfMissing()
                .load();

        dotenv.entries().forEach(entry -> {
            if (!"KAFKA_CA_CERT".equals(entry.getKey())) {
                System.setProperty(entry.getKey(), entry.getValue());
            }
        });

        // Load certificate from src/main/resources/certs/aiven-ca.pem
        try (var input = BackendApplication.class
                .getResourceAsStream("/certs/aiven-ca.pem")) {

            if (input == null) {
                throw new IllegalStateException(
                        "Kafka certificate not found: /certs/aiven-ca.pem");
            }

            String certificate = new String(
                    input.readAllBytes(),
                    StandardCharsets.UTF_8).trim();

            // Validate certificate
            CertificateFactory factory = CertificateFactory.getInstance("X.509");

            X509Certificate x509Certificate = (X509Certificate) factory.generateCertificate(
                    new ByteArrayInputStream(
                            certificate.getBytes(StandardCharsets.UTF_8)));

            System.out.println("Kafka CA certificate loaded successfully.");
            System.out.println("Certificate subject: "
                    + x509Certificate.getSubjectX500Principal());

            // Pass certificate to Spring Kafka
            System.setProperty("KAFKA_CA_CERT", certificate);
        }

        SpringApplication.run(BackendApplication.class, args);
    }
}
