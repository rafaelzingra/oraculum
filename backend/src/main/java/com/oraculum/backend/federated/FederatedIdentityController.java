package com.oraculum.backend.federated;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import com.nimbusds.jose.JWSVerifier;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.oraculum.backend.auth.JwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.servlet.view.RedirectView;
import org.springframework.web.util.UriComponentsBuilder;

@RestController
@RequestMapping("/auth/federated")
public class FederatedIdentityController {
    private final FederatedIdentityService identityService;
    private final JwtService jwtService;

    @Value("${microsoft.oidc.client-id:}") private String microsoftClientId;
    @Value("${microsoft.oidc.client-secret:}") private String microsoftClientSecret;
    @Value("${microsoft.oidc.redirect-uri:http://localhost:8080/auth/federated/microsoft/callback}") private String microsoftRedirectUri;
    @Value("${google.oidc.client-id:}") private String googleClientId;
    @Value("${google.oidc.client-secret:}") private String googleClientSecret;
    @Value("${google.oidc.redirect-uri:http://localhost:8080/auth/federated/google/callback}") private String googleRedirectUri;
    @Value("${app.frontend-url:http://localhost:5173}") private String frontendUrl;

    private final ConcurrentHashMap<String, PendingLogin> pending = new ConcurrentHashMap<>();
    private final RestTemplate restTemplate = new RestTemplate();

    public FederatedIdentityController(FederatedIdentityService identityService, JwtService jwtService) {
        this.identityService = identityService;
        this.jwtService = jwtService;
    }

    @GetMapping("/{provider}/start")
    public RedirectView start(@PathVariable String provider) {
        if (!provider.equals("microsoft") && !provider.equals("google")) {
            throw new IllegalArgumentException("Provedor não suportado.");
        }
        String clientId = provider.equals("google") ? googleClientId : microsoftClientId;
        String redirectUri = provider.equals("google") ? googleRedirectUri : microsoftRedirectUri;
        if (clientId == null || clientId.isBlank()) {
            String message = provider.equals("google")
                    ? "Google OIDC não configurado."
                    : "Microsoft OIDC não configurado.";
            String failureUrl = UriComponentsBuilder.fromPath("/")
                    .queryParam("federatedError", message)
                    .build().encode().toUriString();
            return new RedirectView(failureUrl);
        }

        String state = UUID.randomUUID().toString();
        String nonce = UUID.randomUUID().toString();
        pending.put(state, new PendingLogin(provider, nonce, Instant.now().plus(Duration.ofMinutes(10))));

        UriComponentsBuilder builder;
        if (provider.equals("google")) {
            builder = UriComponentsBuilder
                    .fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                    .queryParam("scope", "openid email profile");
        } else {
            builder = UriComponentsBuilder
                    .fromUriString("https://login.microsoftonline.com/common/oauth2/v2.0/authorize")
                    .queryParam("scope", "openid email profile");
        }

        String authorizationUrl = builder
                .queryParam("client_id", clientId)
                .queryParam("response_type", "code")
                .queryParam("redirect_uri", redirectUri)
                .queryParam("state", state)
                .queryParam("nonce", nonce)
                .build().encode().toUriString();
        return new RedirectView(authorizationUrl);
    }

    @GetMapping("/{provider}/callback")
    public ResponseEntity<?> callback(@PathVariable String provider,
                                      @RequestParam(required = false) String code,
                                      @RequestParam(required = false) String state,
                                      @RequestParam(required = false) String error) {
        if (error != null) {
            return redirectFailure("Autenticação federada cancelada.");
        }
        PendingLogin pendingLogin = state == null ? null : pending.remove(state);
        if (pendingLogin == null || !pendingLogin.provider().equals(provider)
                || pendingLogin.expiresAt().isBefore(Instant.now())
                || code == null || code.isBlank()) {
            return redirectFailure("Falha no callback federado.");
        }

        try {
            String clientId = provider.equals("google") ? googleClientId : microsoftClientId;
            String clientSecret = provider.equals("google") ? googleClientSecret : microsoftClientSecret;
            String redirectUri = provider.equals("google") ? googleRedirectUri : microsoftRedirectUri;

            String tokenEndpoint = provider.equals("google")
                    ? "https://oauth2.googleapis.com/token"
                    : "https://login.microsoftonline.com/common/oauth2/v2.0/token";

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("client_id", clientId);
            form.add("client_secret", clientSecret);
            form.add("code", code);
            form.add("grant_type", "authorization_code");
            form.add("redirect_uri", redirectUri);

            Map<String, Object> tokenResponse = restTemplate.postForObject(
                    tokenEndpoint, new org.springframework.http.HttpEntity<>(form, headers), Map.class);
            if (tokenResponse == null || tokenResponse.get("id_token") == null) {
                return redirectFailure("Falha ao validar autenticação federada.");
            }

            Claims claims = validateIdToken(provider, clientId, pendingLogin.nonce(),
                    tokenResponse.get("id_token").toString());
            UUID accountId = identityService.resolve(provider, claims.subject(), claims.email(), claims.emailVerified());
            String token = jwtService.generateToken(accountId);
            ResponseCookie cookie = ResponseCookie.from("jwt", token)
                    .httpOnly(true)
                    .path("/")
                    .sameSite("Strict")
                    .maxAge(Duration.ofHours(4))
                    .build();

            return ResponseEntity.status(HttpStatus.FOUND)
                    .header(HttpHeaders.LOCATION, frontendUrl + "/?federatedSuccess=true")
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .build();
        } catch (Exception exception) {
            return redirectFailure("Falha ao autenticar pelo provedor.");
        }
    }

    private Claims validateIdToken(String provider, String clientId, String nonce, String idToken) throws Exception {
        SignedJWT signedJwt = SignedJWT.parse(idToken);
        String keyId = signedJwt.getHeader().getKeyID();
        String jwksUri = provider.equals("google")
                ? "https://www.googleapis.com/oauth2/v3/certs"
                : "https://login.microsoftonline.com/common/discovery/v2.0/keys";
        JWKSet jwkSet = JWKSet.load(URI.create(jwksUri).toURL());
        JWK jwk = jwkSet.getKeys().stream()
                .filter(candidate -> keyId.equals(candidate.getKeyID()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Chave OIDC não encontrada."));
        if (!(jwk instanceof RSAKey rsaKey)) {
            throw new IllegalArgumentException("Chave OIDC inválida.");
        }

        JWSVerifier verifier = new RSASSAVerifier(rsaKey.toRSAPublicKey());
        if (!signedJwt.verify(verifier)) {
            throw new IllegalArgumentException("Assinatura OIDC inválida.");
        }

        JWTClaimsSet claims = signedJwt.getJWTClaimsSet();
        Date expiration = claims.getExpirationTime();
        if (expiration == null || expiration.before(new java.util.Date())) {
            throw new IllegalArgumentException("Token OIDC expirado.");
        }
        if (!claims.getAudience().contains(clientId)) {
            throw new IllegalArgumentException("Audience OIDC inválida.");
        }
        String issuer = claims.getIssuer();
        boolean issuerValid = provider.equals("google")
                ? "accounts.google.com".equals(issuer) || "https://accounts.google.com".equals(issuer)
                : issuer != null && issuer.contains("login.microsoftonline.com") || issuer != null && issuer.contains("sts.windows.net");
        if (!issuerValid) {
            throw new IllegalArgumentException("Issuer OIDC inválido.");
        }
        if (!nonce.equals(claims.getStringClaim("nonce"))) {
            throw new IllegalArgumentException("Nonce OIDC inválido.");
        }

        Object verifiedClaim = claims.getClaim("email_verified");
        boolean emailVerified = Boolean.TRUE.equals(verifiedClaim);
        if (verifiedClaim == null && provider.equals("google")) {
            emailVerified = false;
        }
        String email = claims.getStringClaim("email");
        if (email == null) {
            email = claims.getStringClaim("preferred_username");
        }
        return new Claims(claims.getSubject(), email, emailVerified);
    }

    private ResponseEntity<?> redirectFailure(String message) {
        String location = UriComponentsBuilder.fromHttpUrl(frontendUrl)
                .queryParam("federatedError", message)
                .build().encode().toUriString();
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, location)
                .build();
    }

    private record PendingLogin(String provider, String nonce, Instant expiresAt) {
    }

    private record Claims(String subject, String email, boolean emailVerified) {
    }
}
