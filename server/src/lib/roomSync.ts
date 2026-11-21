import type { LabType } from '../../generated/prisma/client';
import { KIND_DEFAULTS } from './equipment';

/*
 * A school's rooms from simple counts: "37 classrooms, 4 technology labs,
 * 4 computer labs…". A room's kind is its first lab type, or NORMAL.
 * Missing rooms are created with numbered names; extra rooms of a kind are
 * removed newest first (the caller previews this before applying).
 */

export type RoomKind = 'NORMAL' | LabType;

export const ROOM_KINDS: { kind: RoomKind; prefix: string; schoolField: SchoolCountField }[] = [
  { kind: 'NORMAL', prefix: 'Salle', schoolField: 'totalNormalClassesNumber' },
  { kind: 'SCIENCE', prefix: 'Labo Sciences', schoolField: 'totalScienceClassesNumber' },
  { kind: 'PHYSIC', prefix: 'Labo Physique', schoolField: 'totalPhysicClassesNumber' },
  { kind: 'INFORMATIQUE', prefix: 'Labo Informatique', schoolField: 'totalInformatiqueClassesNumber' },
  { kind: 'TECHNIQUE', prefix: 'Labo Technologie', schoolField: 'totalTechniqueClassesNumber' },
  { kind: 'SPORT', prefix: 'Salle de sport', schoolField: 'totalSportClassesNumber' },
];

export type SchoolCountField =
  | 'totalNormalClassesNumber'
  | 'totalScienceClassesNumber'
  | 'totalPhysicClassesNumber'
  | 'totalInformatiqueClassesNumber'
  | 'totalTechniqueClassesNumber'
  | 'totalSportClassesNumber';

export type RoomCounts = Record<RoomKind, number>;

type Room = { id: number; name: string; code?: string | null; labs: LabType[] };

export const kindOf = (room: Pick<Room, 'labs'>): RoomKind => room.labs[0] ?? 'NORMAL';

export const countRooms = (rooms: Pick<Room, 'labs'>[]): RoomCounts => {
  const counts = Object.fromEntries(ROOM_KINDS.map((k) => [k.kind, 0])) as RoomCounts;
  for (const room of rooms) counts[kindOf(room)]++;
  return counts;
};

/** First unused tag for a room of this kind: S1, S2… (taken = lower-cased tags). */
export const nextFreeCode = (kind: RoomKind, taken: Set<string>) => {
  for (let n = 1; ; n++) {
    const code = `${KIND_DEFAULTS[kind].tag}${n}`;
    if (!taken.has(code.toLowerCase())) return code;
  }
};

export interface RoomSyncPlan {
  create: { name: string; code: string; kind: RoomKind }[];
  remove: { id: number; name: string; kind: RoomKind }[];
  counts: RoomCounts; // after applying
}

export const planRoomSync = (rooms: Room[], wanted: Partial<RoomCounts>): RoomSyncPlan => {
  const taken = new Set(rooms.map((r) => r.name.toLowerCase()));
  const takenCodes = new Set(rooms.map((r) => (r.code ?? '').toLowerCase()).filter(Boolean));
  const create: RoomSyncPlan['create'] = [];
  const remove: RoomSyncPlan['remove'] = [];
  const counts = countRooms(rooms);

  for (const { kind, prefix } of ROOM_KINDS) {
    const want = wanted[kind];
    if (want === undefined) continue;
    const mine = rooms.filter((r) => kindOf(r) === kind).sort((a, b) => a.id - b.id);
    if (mine.length > want) {
      for (const r of mine.slice(want).reverse()) remove.push({ id: r.id, name: r.name, kind });
    }
    for (let n = 1; mine.length + create.filter((c) => c.kind === kind).length < want; n++) {
      const name = `${prefix} ${n}`;
      const code = `${KIND_DEFAULTS[kind].tag}${n}`;
      if (taken.has(name.toLowerCase()) || takenCodes.has(code.toLowerCase())) continue;
      taken.add(name.toLowerCase());
      takenCodes.add(code.toLowerCase());
      create.push({ name, code, kind });
    }
    counts[kind] = want;
  }
  return { create, remove, counts };
};
