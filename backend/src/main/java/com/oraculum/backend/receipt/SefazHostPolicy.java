package com.oraculum.backend.receipt;

import java.net.InetAddress;
import java.net.URI;

/** Decide para quais endereços a consulta da NFC-e pode seguir (FR-002). */
public interface SefazHostPolicy {
    boolean allowsUri(URI uri);

    boolean allowsAddress(InetAddress address);
}
