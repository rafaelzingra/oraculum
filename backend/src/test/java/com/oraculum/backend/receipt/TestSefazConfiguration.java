package com.oraculum.backend.receipt;

import java.util.Set;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.context.annotation.Profile;

/**
 * Substitui a allowlist de produção pelo stub local. Existe só em {@code src/test} e só com o perfil
 * {@code test}; o pacote da aplicação contém apenas {@link SaoPauloSefazHostPolicy}.
 */
@TestConfiguration
@Profile("test")
class TestSefazConfiguration {
    static final SefazStub STUB = new SefazStub();
    static final SefazStub OUTSIDE = new SefazStub();

    @Bean
    @Primary
    SefazHostPolicy localStubHostPolicy() {
        return new LocalStubHostPolicy(Set.of(STUB.port()));
    }
}
