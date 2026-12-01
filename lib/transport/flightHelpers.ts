import { MultiCityLegInput } from '@/services/interfaces';

/**
 * Normalizes a multi-city `legs` query string parameter into MultiCityLegInput[].
 * Accepts objects shaped as either { from, to, departureDate } or
 * { fromAirport, toAirport, fromCity, toCity, departureDate }.
 */
export function parseMultiCityLegsParam(raw?: string | null): MultiCityLegInput[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item: any) => ({
        from: String(item?.from || item?.fromAirport || 'DAC').toUpperCase(),
        to: String(item?.to || item?.toAirport || 'CXB').toUpperCase(),
        fromCity: item?.fromCity ? String(item.fromCity) : undefined,
        toCity: item?.toCity ? String(item.toCity) : undefined,
        departureDate: String(item?.departureDate || ''),
      }))
      .filter((leg) => Boolean(leg.from && leg.to && leg.departureDate));
  } catch {
    return [];
  }
}

/**
 * Triggers the native browser date picker safely when clicking anywhere inside a date box.
 */
export function triggerNativeDatePicker(containerEl: HTMLElement | null) {
  if (!containerEl) return;
  const input =
    containerEl.tagName === 'INPUT'
      ? (containerEl as HTMLInputElement)
      : (containerEl.querySelector('input[type="date"]') as HTMLInputElement | null);
  if (!input) return;
  input.focus();
  try {
    if (typeof (input as any).showPicker === 'function') {
      (input as any).showPicker();
    }
  } catch {
    // Fallback gracefully on browsers without showPicker or nested restrictions
  }
}
