package com.oraculum.backend.receipt;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class SefazTransportConfiguration {
    @Bean
    SefazTransport sefazTransport(@Value("${receipt.sefaz-fetch-function-arn:}") String functionArn) {
        return functionArn.isBlank() ? new DirectSefazTransport() : new LambdaSefazTransport(functionArn.strip());
    }
}
