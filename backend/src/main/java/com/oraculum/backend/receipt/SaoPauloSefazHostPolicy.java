package com.oraculum.backend.receipt;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Component;

/**
 * Allowlist de produção da consulta pública da NFC-e da SEFAZ-SP. A lista é fixa no código e não vem de
 * configuração; a substituição para testes existe só em {@code src/test}.
 */
@Component
public class SaoPauloSefazHostPolicy implements SefazHostPolicy {
    static final Set<String> HOSTS = Set.of("www.nfce.fazenda.sp.gov.br", "nfce.fazenda.sp.gov.br");

    @Override
    public boolean allowsUri(URI uri) {
        return uri != null && "https".equalsIgnoreCase(uri.getScheme()) && uri.getUserInfo() == null
                && (uri.getPort() == -1 || uri.getPort() == 443) && uri.getHost() != null
                && HOSTS.contains(uri.getHost().toLowerCase(Locale.ROOT));
    }

    @Override
    public boolean allowsAddress(InetAddress address) {
        if (address.isLoopbackAddress() || address.isAnyLocalAddress() || address.isLinkLocalAddress()
                || address.isSiteLocalAddress() || address.isMulticastAddress()) {
            return false;
        }
        byte[] bytes = address.getAddress();
        if (address instanceof Inet4Address) {
            int first = bytes[0] & 0xFF;
            int second = bytes[1] & 0xFF;
            return !(first == 100 && second >= 64 && second <= 127) && first != 0;
        }
        return !(address instanceof Inet6Address) || (bytes[0] & 0xFE) != 0xFC;
    }
}
