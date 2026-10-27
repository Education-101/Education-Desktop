import type { RoomKind } from './roomSync';

/** Standard equipment names; rooms may also list any custom item. */
export const EQUIPMENT = {
  PCS: 'PCs',
  PROJECTOR: 'Projector / smart board',
  PHYSICS_BENCHES: 'Lab benches (physique)',
  SVT_BENCHES: 'Lab benches (SVT)',
  SPORT: 'Sports ground / gym',
  TECHNOLOGY: 'Technology workshop',
} as const;

export const STANDARD_EQUIPMENT: string[] = Object.values(EQUIPMENT);

export type EquipmentItem = { name: string; quantity: number };

/** Equipment names compare case- and space-insensitively. */
export const equipmentKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, ' ');

/** What a room created from counts gets, and its short tag prefix. */
export const KIND_DEFAULTS: Record<RoomKind, { tag: string; equipment: EquipmentItem[] }> = {
  NORMAL: { tag: 'S', equipment: [{ name: EQUIPMENT.PROJECTOR, quantity: 1 }] },
  INFORMATIQUE: {
    tag: 'INF',
    equipment: [
      { name: EQUIPMENT.PCS, quantity: 15 },
      { name: EQUIPMENT.PROJECTOR, quantity: 1 },
    ],
  },
  TECHNIQUE: { tag: 'TECH', equipment: [{ name: EQUIPMENT.TECHNOLOGY, quantity: 1 }] },
  SCIENCE: { tag: 'SVT', equipment: [{ name: EQUIPMENT.SVT_BENCHES, quantity: 1 }] },
  PHYSIC: { tag: 'PHY', equipment: [{ name: EQUIPMENT.PHYSICS_BENCHES, quantity: 1 }] },
  SPORT: { tag: 'SPT', equipment: [{ name: EQUIPMENT.SPORT, quantity: 1 }] },
};
