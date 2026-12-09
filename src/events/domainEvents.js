/**
 * @file src/events/domainEvents.js
 * @description Domain-Driven Design Alan Olayları ve Event Bus (In-Memory Event Dispatcher)
 * @author Rumeysa Aydın
 */

import crypto from 'crypto';
import { EventEmitter } from 'events';

/**
 * Temel Domain Event Sınıfı (CloudEvents Standardı)
 */
export class DomainEvent {
  constructor(eventType, aggregateId, payload, metadata = {}) {
    this.eventId = crypto.randomUUID ? crypto.randomUUID() : `event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.eventType = eventType;
    this.aggregateId = aggregateId;
    this.occurredOn = new Date().toISOString();
    this.payload = payload;
    this.metadata = metadata;
  }
}

/**
 * Kullanıcı Kayıt Olduğunda Tetiklenen Alan Olayı (UserRegistered)
 */
export class UserRegisteredEvent extends DomainEvent {
  constructor(payload, metadata = {}) {
    super('UserRegistered', payload.userId || payload.id, payload, metadata);
  }
}

/**
 * Kullanıcı Rolü Değiştirildiğinde veya Atandığında Tetiklenen Alan Olayı (RoleAssigned)
 */
export class RoleAssignedEvent extends DomainEvent {
  constructor(payload, metadata = {}) {
    super('RoleAssigned', payload.userId || payload.id, payload, metadata);
  }
}

/**
 * Singleton Domain Event Bus
 */
class DomainEventBus {
  constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(50);
    this.eventHistory = [];
  }

  /**
   * Alan olayını yayınlar ve tüm dinleyicilere dağıtır
   * @param {DomainEvent} event
   */
  publish(event) {
    this.eventHistory.push(event);
    console.log(`[DOMAIN EVENT PUBLISHED] ${event.eventType} (EventID: ${event.eventId}, AggregateID: ${event.aggregateId})`);
    this.emitter.emit(event.eventType, event);
    this.emitter.emit('*', event);
  }

  /**
   * Belirli bir olay tipine dinleyici ekler
   * @param {string} eventType
   * @param {Function} handler
   */
  subscribe(eventType, handler) {
    this.emitter.on(eventType, handler);
  }

  /**
   * Testler ve denetim için geçmiş olayları döner
   * @returns {Array<DomainEvent>}
   */
  getEvents() {
    return [...this.eventHistory];
  }

  /**
   * Testler için olay geçmişini sıfırlar
   */
  clear() {
    this.eventHistory = [];
  }
}

export const domainEventBus = new DomainEventBus();
export default domainEventBus;
