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
                        // Feature 052: painel de administração; o 404 para não admin é do controller.
                        .requestMatchers(HttpMethod.GET, "/admin/overview").authenticated()
                        .requestMatchers("/auth/register", "/auth/login", "/auth/logout", "/auth/federated/**", "/actuator/health", "/families/invitations/lookup").permitAll()
                        .requestMatchers("/auth/me", "/families", "/families/me", "/families/me/primary-responsible", "/families/me/invitations", "/families/me/invitations/active", "/families/me/users", "/families/invitations/accept", "/families/me/members", "/families/me/members/**", "/families/me/products", "/families/me/stores", "/families/me/purchases", "/families/me/receipt-imports", "/families/me/pantry", "/families/me/pantry/**", "/families/me/recipes/suggestions", "/families/me/shopping-list", "/families/me/shopping-list/**").authenticated()
                        // Feature 019: só PUT e DELETE em /{id}; outros métodos nesses caminhos continuam negados.
                        // Feature 088: produto rápido pelo nome.
                        .requestMatchers(HttpMethod.POST, "/families/me/products/quick", "/families/me/products/*/suggest-category",
                                "/families/me/products/*/complete").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/families/me/products/*", "/families/me/stores/*",
                                "/families/me/purchases/*").authenticated()
                        // Feature 089: completar o total da nota de compra já importada.
                        .requestMatchers(HttpMethod.PUT, "/families/me/purchases/by-access-key/*/receipt-total").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/families/me/products/*", "/families/me/stores/*",
                                "/families/me/purchases/*").authenticated()
                        // Feature 030: matchers por método; qualquer outro método ou subcaminho cai no denyAll.
                        .requestMatchers(HttpMethod.GET, "/families/me/bill-reminders").authenticated()
                        .requestMatchers(HttpMethod.POST, "/families/me/bill-reminders").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/families/me/bill-reminders/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, "/families/me/bill-reminders/*").authenticated()
                        .anyRequest().denyAll())
                .exceptionHandling(handling -> handling
                .defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                        PathPatternRequestMatcher.withDefaults().matcher("/families/me/calendar/**"))
                .defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                        new OrRequestMatcher(
                                PathPatternRequestMatcher.withDefaults().matcher("/auth/me/language"),
                                PathPatternRequestMatcher.withDefaults().matcher("/admin/**"),
                                PathPatternRequestMatcher.withDefaults().matcher("/users/me/notification-reads")))
                .defaultAuthenticationEntryPointFor(new Http403ForbiddenEntryPoint(), AnyRequestMatcher.INSTANCE))
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .build();
    }
}
