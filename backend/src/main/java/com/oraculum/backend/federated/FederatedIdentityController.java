package com.oraculum.backend.federated;

import java.net.URI;
import java.time.Duration;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

import com.nimbusds.jose.JWSVerifier;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.crypto.RSASSAVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.oraculum.backend.auth.JwtService;
import com.oraculum.backend.auth.LoginEvents;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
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
    private static final Logger log = LoggerFactory.getLogger(FederatedIdentityController.class);
    private final FederatedIdentityService identityService;
    private final JwtService jwtService;

    @Value("${google.oidc.client-id:}") private String googleClientId;
    @Value("${google.oidc.client-secret:}") private String googleClientSecret;
    @Value("${google.oidc.redirect-uri:http://localhost:8080/auth/federated/google/callback}") private String googleRedirectUri;
    @Value("${app.frontend-url:http://localhost:5173}") private String frontendUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    private final LoginEvents loginEvents;

    public FederatedIdentityController(FederatedIdentityService identityService, JwtService jwtService) {
        this(identityService, jwtService, null);
    }

    @Autowired
    public FederatedIdentityController(FederatedIdentityService identityService, JwtService jwtService,
                                       LoginEvents loginEvents) {
        this.identityService = identityService;
        this.jwtService = jwtService;
        this.loginEvents = loginEvents;
    }

    @GetMapping("/{provider}/start")
    public RedirectView start(@PathVariable String provider) {
        if (!provider.equals("google")) {
            throw new IllegalArgumentException("Provedor não suportado.");
        }
        String clientId = googleClientId;
        String redirectUri = googleRedirectUri;
        if (clientId == null || clientId.isBlank()) {
            String message = "Google OIDC não configurado.";
            String failureUrl = UriComponentsBuilder.fromPath("/")
                    .queryParam("federatedError", message)
                    .build().encode().toUriString();
            return new RedirectView(failureUrl);
        }

        String nonce = UUID.randomUUID().toString();
        String state = jwtService.generateLoginState(provider, nonce);

        UriComponentsBuilder builder = UriComponentsBuilder
                .fromUriString("https://accounts.google.com/o/oauth2/v2/auth")
                .queryParam("scope", "openid email profile");

        String authorizationUrl = builder
                .queryParam("client_id", clientId)
                .queryParam("response_type", "code")
                .queryParam("redirect_uri", redirectUri)
                .queryParam("state", state)
                .queryParam("nonce", nonce)
                .queryParam("prompt", "select_account")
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
        JwtService.LoginState loginState = parseState(state);
        if (loginState == null || !loginState.provider().equals(provider)
                || code == null || code.isBlank()) {
            return redirectFailure("Falha no callback federado.");
        }

        try {
            String clientId = googleClientId;
            String clientSecret = googleClientSecret;
            String redirectUri = googleRedirectUri;

            String tokenEndpoint = "https://oauth2.googleapis.com/token";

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

            Claims claims = validateIdToken(provider, clientId, loginState.nonce(),
                    tokenResponse.get("id_token").toString());
            UUID accountId = identityService.resolve(provider, claims.subject(), claims.email(), claims.emailVerified());
            if (loginEvents != null) {
                loginEvents.record(accountId);
            }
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
        } catch (com.oraculum.backend.auth.AccessNotAllowedException exception) {
            log.warn("Google OIDC login refused: e-mail fora da lista de acesso");
            return redirectFailure("Acesso restrito.");
        } catch (Exception exception) {
            log.warn("Google OIDC callback failed", exception);
            return redirectFailure("Falha ao autenticar pelo provedor.");
        }
    }

    Claims validateIdToken(String provider, String clientId, String nonce, String idToken) throws Exception {
        SignedJWT signedJwt = SignedJWT.parse(idToken);
        String keyId = signedJwt.getHeader().getKeyID();
        String jwksUri = "https://www.googleapis.com/oauth2/v3/certs";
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
        boolean issuerValid = "accounts.google.com".equals(issuer)
                || "https://accounts.google.com".equals(issuer);
        if (!issuerValid) {
            throw new IllegalArgumentException("Issuer OIDC inválido.");
        }
        if (!nonce.equals(claims.getStringClaim("nonce"))) {
            throw new IllegalArgumentException("Nonce OIDC inválido.");
        }

        Object verifiedClaim = claims.getClaim("email_verified");
        boolean emailVerified = Boolean.TRUE.equals(verifiedClaim);
        if (verifiedClaim == null) {
            emailVerified = false;
        }
        String email = claims.getStringClaim("email");
        if (email == null) {
            email = claims.getStringClaim("preferred_username");
        }
        return new Claims(claims.getSubject(), email, emailVerified);
    }

    private JwtService.LoginState parseState(String state) {
        if (state == null || state.isBlank()) {
            return null;
        }
        try {
            return jwtService.parseLoginState(state);
        } catch (RuntimeException exception) {
            return null;
        }
    }

    private ResponseEntity<?> redirectFailure(String message) {
        String location = UriComponentsBuilder.fromUriString(frontendUrl)
                .queryParam("federatedError", message)
                .build().encode().toUriString();
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, location)
                .build();
    }

    record Claims(String subject, String email, boolean emailVerified) {
    }
}
