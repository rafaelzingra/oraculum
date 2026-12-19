package com.oraculum.backend.admin;

import com.oraculum.backend.auth.AdminGuard;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Feature 052: painel de administração. Quem não é admin recebe 404, como se a rota não existisse. */
@RestController
@RequestMapping("/admin")
public class AdminController {
    private final AdminGuard adminGuard;
    private final AdminOverviewService overviewService;

    public AdminController(AdminGuard adminGuard, AdminOverviewService overviewService) {
        this.adminGuard = adminGuard;
        this.overviewService = overviewService;
    }

    @GetMapping("/overview")
    public ResponseEntity<?> overview(Authentication authentication) {
        if (!adminGuard.isAdmin(authentication)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
        return ResponseEntity.ok(overviewService.overview());
    }
}
