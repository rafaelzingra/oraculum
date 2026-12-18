package com.oraculum.backend.receipt;

import java.net.InetAddress;
import java.net.URI;
import java.util.Set;

/** Política só de teste: permite o servidor local que simula a SEFAZ, nas portas informadas. */
class LocalStubHostPolicy implements SefazHostPolicy {
    private final Set<Integer> ports;

    LocalStubHostPolicy(Set<Integer> ports) {
        this.ports = ports;
    }

    @Override
    public boolean allowsUri(URI uri) {
        return uri != null && "http".equals(uri.getScheme()) && "127.0.0.1".equals(uri.getHost())
                && ports.contains(uri.getPort());
    }

    @Override
    public boolean allowsAddress(InetAddress address) {
        return address.isLoopbackAddress();
    }
}
