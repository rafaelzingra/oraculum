package com.oraculum.backend.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpMethod;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, JwtAuthenticationFilter jwtFilter) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/auth/register", "/auth/login", "/auth/expire-cookie", "/auth/federated/**", "/actuator/health", "/families/invitations/lookup").permitAll()
                        .requestMatchers("/auth/me", "/families", "/families/me", "/families/me/primary-responsible", "/families/me/invitations", "/families/me/invitations/active", "/families/me/users", "/families/invitations/accept", "/families/me/members", "/families/me/members/**", "/families/me/products", "/families/me/stores", "/families/me/purchases", "/families/me/receipt-imports", "/families/me/pantry", "/families/me/pantry/**", "/families/me/recipes/suggestions", "/families/me/shopping-list", "/families/me/shopping-list/**").authenticated()
                        // Feature 019: só PUT e DELETE em /{id}; outros métodos nesses caminhos continuam negados.
                        .requestMatchers(HttpMethod.PUT, "/families/me/products/*", "/families/me/stores/*",
                                "/families/me/purchases/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/families/me/products/*", "/families/me/stores/*",
                                "/families/me/purchases/*").authenticated()
                        .anyRequest().denyAll())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
