import type { WidgetCategory, WidgetDefinition } from '@/types/board';

/**
 * Central registry for interactive teaching widgets (number line, clock,
 * fractions, place-value table, geometry tools, tangram, fingers, symmetry).
 * Keeps widget rendering, persistence, and context actions modular.
 */
export class WidgetRegistry {
  private readonly definitions = new Map<string, WidgetDefinition>();

  register<TData extends object>(definition: WidgetDefinition<TData>): void {
    if (this.definitions.has(definition.type)) {
      return;
    }
    this.definitions.set(definition.type, definition as unknown as WidgetDefinition);
  }

  get(type: string): WidgetDefinition | undefined {
    return this.definitions.get(type);
  }

  has(type: string): boolean {
    return this.definitions.has(type);
  }

  list(): readonly WidgetDefinition[] {
    return Array.from(this.definitions.values());
  }

  listByCategory(category: WidgetCategory): readonly WidgetDefinition[] {
    return this.list().filter((d) => d.category === category);
  }
}

export const widgetRegistry = new WidgetRegistry();
