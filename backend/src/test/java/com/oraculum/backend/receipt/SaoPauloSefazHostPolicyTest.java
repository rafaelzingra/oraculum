package com.oraculum.backend.receipt;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;

import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** A política de produção, ativa fora do perfil de teste, recusa localhost e hosts fora da allowlist. */
@Tag("unit")
class SaoPauloSefazHostPolicyTest {
    private final SaoPauloSefazHostPolicy policy = new SaoPauloSefazHostPolicy();

    @Test
    void allowsOnlyHttpsToTheSaoPauloPublicConsultationHosts() {
        assertTrue(policy.allowsUri(URI.create("https://www.nfce.fazenda.sp.gov.br/NFCeConsultaPublica/x?p=1")));
        assertTrue(policy.allowsUri(URI.create("https://NFCE.fazenda.sp.gov.br:443/x")));
        for (String uri : new String[] {
            "http://www.nfce.fazenda.sp.gov.br/x", "https://www.nfce.fazenda.sp.gov.br:8443/x",
            "https://user@www.nfce.fazenda.sp.gov.br/x", "https://www.nfce.fazenda.sp.gov.br.evil.test/x",
            "https://fazenda.sp.gov.br/x", "https://www.sefaz.rs.gov.br/x", "http://localhost/x",
            "http://127.0.0.1:8080/x", "https://169.254.169.254/latest/meta-data"}) {
            assertFalse(policy.allowsUri(URI.create(uri)), uri);
        }
    }

    @Test
    void blocksLoopbackPrivateAndLinkLocalAddresses() throws UnknownHostException {
        for (String address : new String[] {
            "127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.0.1", "169.254.169.254", "100.64.0.1", "0.0.0.0",
            "::1", "fe80::1", "fc00::1", "fd12:3456::1", "224.0.0.1"}) {
            assertFalse(policy.allowsAddress(InetAddress.getByName(address)), address);
        }
        assertTrue(policy.allowsAddress(InetAddress.getByName("200.144.10.10")));
        assertTrue(policy.allowsAddress(InetAddress.getByName("2804:14c::1")));
    }
}
