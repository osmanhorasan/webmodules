/**
 * @fileoverview Factory pattern type definitions
 * @module factory
 */

export type Factory<T = any, P extends any[] = any[]> = (...args: P) => T | Promise<T>;

export class FactoryRegistry<T = any> {
  private factories = new Map<string, Factory<T>>();

  register<P extends any[] = any[]>(name: string, factory: Factory<T, P>): void {
    this.factories.set(name, factory as Factory<T>);
  }

  create<P extends any[] = any[]>(name: string, ...args: P): T | Promise<T> {
    const factory = this.factories.get(name);
    if (!factory) throw new Error(`Factory "${name}" not found`);
    return factory(...args);
  }

  has(name: string): boolean {
    return this.factories.has(name);
  }

  getAll(): readonly string[] {
    return Array.from(this.factories.keys());
  }
}

