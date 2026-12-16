package com.oraculum.backend.auth;

import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.Http403ForbiddenEntryPoint;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.AnyRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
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
                        // Feature 028: o callback só se identifica pelo state; o cookie SameSite=Strict não chega do Google.
                        .requestMatchers(HttpMethod.GET, "/families/me/calendar/callback").permitAll()
                        .requestMatchers("/families/me/calendar", "/families/me/calendar/**").authenticated()
                        // Feature 044: idioma da conta; método e caminho exatos, antes do denyAll.
                        .requestMatchers(HttpMethod.PUT, "/auth/me/language").authenticated()
                        // Feature 047: leituras de avisos da pessoa; método e caminho exatos.
                        .requestMatchers(HttpMethod.GET, "/users/me/notification-reads").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/users/me/notification-reads").authenticated()
                        .requestMatchers("/auth/register", "/auth/login", "/auth/expire-cookie", "/auth/federated/**", "/actuator/health", "/families/invitations/lookup").permitAll()
                        .requestMatchers("/auth/me", "/families", "/families/me", "/families/me/primary-responsible", "/families/me/invitations", "/families/me/invitations/active", "/families/me/users", "/families/invitations/accept", "/families/me/members", "/families/me/members/**", "/families/me/products", "/families/me/stores", "/families/me/purchases", "/families/me/receipt-imports", "/families/me/pantry", "/families/me/pantry/**", "/families/me/recipes/suggestions", "/families/me/shopping-list", "/families/me/shopping-list/**").authenticated()
                        // Feature 019: só PUT e DELETE em /{id}; outros métodos nesses caminhos continuam negados.
                        .requestMatchers(HttpMethod.PUT, "/families/me/products/*", "/families/me/stores/*",
                                "/families/me/purchases/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/families/me/products/*", "/families/me/stores/*",
                                "/families/me/purchases/*").authenticated()
                        // Feature 030: matchers por método; qualquer outro método ou subcaminho cai no denyAll.
                        .requestMatchers(HttpMethod.GET, "/families/me/bill-reminders").authenticated()
                        .requestMatchers(HttpMethod.POST, "/families/me/bill-reminders").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/families/me/bill-reminders/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/families/me/bill-reminders/*").authenticated()
                        // Feature 041: rotas de foto por método e caminho exatos, antes do denyAll.
                        .requestMatchers(HttpMethod.POST, "/families/me/product-photos/sync").authenticated()
                        .requestMatchers(HttpMethod.GET, "/families/me/products/*/photo-options").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/families/me/products/*/photo").authenticated()
                        .requestMatchers(HttpMethod.GET, "/families/me/products/*/photo/image").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/families/me/products/*/photo").authenticated()
                        .anyRequest().denyAll())
                .exceptionHandling(handling -> handling
                .defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                        PathPatternRequestMatcher.withDefaults().matcher("/families/me/calendar/**"))
                .defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                        new OrRequestMatcher(
                                PathPatternRequestMatcher.withDefaults().matcher("/families/me/product-photos/sync"),
                                PathPatternRequestMatcher.withDefaults().matcher("/families/me/products/*/photo"),
                                PathPatternRequestMatcher.withDefaults().matcher("/families/me/products/*/photo/image"),
                                PathPatternRequestMatcher.withDefaults().matcher("/families/me/products/*/photo-options")))
                .defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                        new OrRequestMatcher(
                                PathPatternRequestMatcher.withDefaults().matcher("/auth/me/language"),
                                PathPatternRequestMatcher.withDefaults().matcher("/users/me/notification-reads")))
                .defaultAuthenticationEntryPointFor(new Http403ForbiddenEntryPoint(), AnyRequestMatcher.INSTANCE))
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
