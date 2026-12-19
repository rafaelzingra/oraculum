package com.oraculum.backend.calendar;

/** O Google respondeu 404 ou 410 para o evento. Interna ao módulo; nunca carrega corpo de erro do Google. */
class EventNotFoundException extends RuntimeException {
    EventNotFoundException() {
        super("Evento não encontrado.");
    }
}
