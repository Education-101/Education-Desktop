import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, DoorOpen, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import Button from "../components/Button";
import Pagination from "../components/Pagination";
import { useAppSelector } from "../redux/hooks";
import { useCanManage } from "../hooks/useCanManage";
import {
  ClassroomRecord,
  EquipmentItem,
  ROOM_KIND_LABELS,
  RoomKind,
  STANDARD_EQUIPMENT,
  kindOf,
} from "../types/managementTypes";
import { t, tn } from '../i18n';

type Draft = Omit<ClassroomRecord, "id"> & { id: number | null };
const emptyDraft: Draft = {
  id: null,
  name: "",
  code: "",
  building: "",
  floor: null,
  capacity: 30,
  labs: [],
  equipment: [],
};
const KINDS = Object.keys(ROOM_KIND_LABELS) as RoomKind[];
const noCounts = () => Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<RoomKind, number>;
const sameItem = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const input = "border border-gray-300 rounded-lg px-3 py-2 text-sm w-full";
const ROOMS_PER_PAGE = 12;

/** Check an item on or off, or change its quantity. */
const withItem = (list: EquipmentItem[], name: string, quantity: number | null) => {
  const rest = list.filter((e) => !sameItem(e.name, name));
  return quantity === null ? rest : [...rest, { name: name.trim(), quantity }];
};

const ClassroomsPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [rooms, setRooms] = useState<ClassroomRecord[]>([]);
  const [knownEquipment, setKnownEquipment] = useState<string[]>(STANDARD_EQUIPMENT);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [otherItem, setOtherItem] = useState("");
  const [counts, setCounts] = useState(noCounts);
  const [newRoomSeats, setNewRoomSeats] = useState(""); // empty = the biggest class size
  const [kindFilter, setKindFilter] = useState<RoomKind | "ALL">("ALL");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // opening the form (add or edit): bring it into view, cursor in Name
  const draftKey = draft ? draft.id ?? "new" : null;
  useEffect(() => {
    if (draftKey === null) return;
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    formRef.current?.querySelector<HTMLInputElement>('input[name="roomName"]')?.focus();
  }, [draftKey]);

  const currentCounts = useMemo(() => {
    const c = noCounts();
    for (const room of rooms) c[kindOf(room)]++;
    return c;
  }, [rooms]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const [result, names] = await Promise.all([
      window.api.getClassrooms(schoolId),
      window.api.getEquipmentNames(schoolId),
    ]);
    if (result.success) setRooms(result.data);
    else setError(result.error);
    if (names.success) setKnownEquipment(names.data);
  }, [schoolId]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => setCounts(currentCounts), [currentCounts]);

  const applyCounts = async () => {
    if (!schoolId) return;
    setNotice(null);
    const preview = await window.api.syncRooms(schoolId, counts, false);
    if (!preview.success) return setError(preview.error);
    const { create, remove } = preview.data as { create: { name: string }[]; remove: { name: string }[] };
    if (!create.length && !remove.length) return setNotice(t("Rooms already match these numbers."));
    if (
      remove.length &&
      !window.confirm(
        t("This removes {n} room(s): {names}.\nLessons in them keep their time but lose the room until you regenerate the timetable. Continue?", { n: remove.length, names: remove.map((r) => r.name).join(", ") }),
      )
    )
      return;
    const applied = await window.api.syncRooms(schoolId, counts, true, Number(newRoomSeats) || undefined);
    if (!applied.success) return setError(applied.error);
    setError(null);
    setNotice(
      [create.length && t("{n} room(s) created", { n: create.length }), remove.length && t("{n} removed", { n: remove.length })]
        .filter(Boolean)
        .join(", ") + ". " + t("Edit any room to change its tag or equipment."),
    );
    await load();
  };

  const save = async () => {
    if (!draft || !schoolId) return;
    const { id, name, code, building, floor, capacity, labs, equipment } = draft;
    const body = { name, code: code?.trim() || null, building, floor, capacity, labs, equipment };
    const result = id === null
      ? await window.api.createClassroom(schoolId, body)
      : await window.api.updateClassroom(id, body);
    if (!result.success) return setError(result.error);
    setError(null);
    setDraft(null);
    await load();
  };

  const remove = async (room: ClassroomRecord) => {
    if (!window.confirm(t("Delete {name}?", { name: room.name }))) return;
    const result = await window.api.deleteClassroom(room.id);
    if (result.success) await load();
    else setError(result.error);
  };

  const addOther = () => {
    if (!draft || !otherItem.trim()) return;
    setDraft({ ...draft, equipment: withItem(draft.equipment, otherItem, 1) });
    setOtherItem("");
  };

  const shownRooms = kindFilter === "ALL" ? rooms : rooms.filter((r) => kindOf(r) === kindFilter);
  const totalSeats = rooms.reduce((sum, r) => sum + r.capacity, 0);
  const countsChanged = KINDS.some((k) => counts[k] !== currentCounts[k]);
  // checkboxes: the standard items, everything used in the school, and what this room has
  const checkboxItems = draft
    ? [...knownEquipment, ...draft.equipment.map((e) => e.name)].filter(
        (name, i, all) => all.findIndex((n) => sameItem(n, name)) === i,
      )
    : [];

  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(shownRooms.length / ROOMS_PER_PAGE));
  const visibleRooms = shownRooms.slice((page - 1) * ROOMS_PER_PAGE, page * ROOMS_PER_PAGE);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">{t("Classrooms")}</h2>
          <p className="text-gray-600 mt-1">
            {tn(rooms.length, "{n} room", "{n} rooms")} · {t("{n} seats in total", { n: totalSeats })}
          </p>
        </div>
        {canManage && (
          <Button icon={Plus} onClick={() => setDraft(emptyDraft)}>
            {t("Add classroom")}
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-sm">
          {notice}
        </div>
      )}

      {canManage && (
        <section aria-label={t("Room counts")} className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div>
            <h3 className="font-semibold text-gray-900">{t("How many rooms do you have?")}</h3>
            <p className="text-sm text-gray-600">
              {t("Enter the numbers and apply: rooms are created with a tag (S1, INF1…) and usual equipment. Then edit any room below.")}
            </p>
          </div>
          <div className="grid grid-cols-3 lg:grid-cols-7 gap-3 items-end">
            {KINDS.map((kind) => (
              <label key={kind} className="text-sm">
                <span className="block font-semibold text-gray-700 mb-1">{t(ROOM_KIND_LABELS[kind])}</span>
                <input
                  name={`count-${kind}`}
                  type="number"
                  min={0}
                  max={500}
                  className={input}
                  value={counts[kind]}
                  onChange={(e) => setCounts({ ...counts, [kind]: Math.max(0, Number(e.target.value) || 0) })}
                />
              </label>
            ))}
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("Seats per new room")}</span>
              <input
                name="newRoomSeats"
                type="number"
                min={1}
                placeholder={t("Biggest class")}
                className={input}
                value={newRoomSeats}
                onChange={(e) => setNewRoomSeats(e.target.value)}
              />
            </label>
          </div>
          <div className="flex gap-3">
            <Button icon={RefreshCw} onClick={applyCounts} disabled={!countsChanged}>
              {t("Apply counts")}
            </Button>
            {countsChanged && (
              <Button variant="outline" icon={X} onClick={() => setCounts(currentCounts)}>
                {t("Reset")}
              </Button>
            )}
          </div>
        </section>
      )}

      {draft && (
        <form
          ref={formRef}
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="bg-white rounded-xl border border-gray-200 p-5 space-y-4"
        >
          <h3 className="font-semibold text-gray-900">{draft.id === null ? t("New classroom") : t("Edit {name}", { name: draft.name })}</h3>
          <div className="grid grid-cols-6 gap-4">
            <label className="text-sm col-span-2">
              <span className="block font-semibold text-gray-700 mb-1">{t("Name")} *</span>
              <input name="roomName" className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("Tag")}</span>
              <input name="roomCode" maxLength={12} placeholder={draft.id === null ? t("Automatic") : "S12"} className={input} value={draft.code ?? ""} onChange={(e) => setDraft({ ...draft, code: e.target.value })} />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("Capacity")} *</span>
              <input name="capacity" type="number" min={1} className={input} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("Building")}</span>
              <input name="building" className={input} value={draft.building ?? ""} onChange={(e) => setDraft({ ...draft, building: e.target.value })} />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">{t("Floor")}</span>
              <input name="floor" type="number" className={input} value={draft.floor ?? ""} onChange={(e) => setDraft({ ...draft, floor: e.target.value === "" ? null : Number(e.target.value) })} />
            </label>
          </div>
          <label className="text-sm block max-w-xs">
            <span className="block font-semibold text-gray-700 mb-1">{t("Counted as")}</span>
            <select
              name="roomKind"
              className={input}
              value={kindOf(draft)}
              onChange={(e) => setDraft({ ...draft, labs: e.target.value === "NORMAL" ? [] : [e.target.value as Exclude<RoomKind, "NORMAL">] })}
            >
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>{t(ROOM_KIND_LABELS[kind])}</option>
              ))}
            </select>
          </label>

          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-gray-700 mb-2">
              {t("Equipment")} <span className="font-normal text-gray-500">— {t("subjects that need an item are only placed in rooms that have it")}</span>
            </legend>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
              {checkboxItems.map((name) => {
                const item = draft.equipment.find((e) => sameItem(e.name, name));
                return (
                  <div key={name} className="flex items-center gap-2 text-sm">
                    <label className="flex items-center gap-2 flex-1">
                      <input
                        type="checkbox"
                        checked={!!item}
                        onChange={() =>
                          setDraft({ ...draft, equipment: withItem(draft.equipment, name, item ? null : sameItem(name, "PCs") ? 15 : 1) })
                        }
                      />
                      {t(name)}
                    </label>
                    {item && (
                      <input
                        aria-label={t("How many {name}", { name: t(name) })}
                        type="number"
                        min={1}
                        className="border border-gray-300 rounded-lg px-2 py-1 text-sm w-20"
                        value={item.quantity}
                        onChange={(e) =>
                          setDraft({ ...draft, equipment: withItem(draft.equipment, name, Math.max(1, Number(e.target.value) || 1)) })
                        }
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2 max-w-md">
              <input
                name="otherEquipment"
                placeholder={t("Other equipment, e.g. 3D printer")}
                className={input}
                value={otherItem}
                onChange={(e) => setOtherItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addOther();
                  }
                }}
              />
              <Button variant="outline" icon={Plus} onClick={addOther} disabled={!otherItem.trim()}>
                {t("Add")}
              </Button>
            </div>
          </fieldset>

          <div className="flex gap-3">
            <Button type="submit" icon={Check} disabled={!draft.name.trim() || draft.capacity < 1}>{t("Save")}</Button>
            <Button variant="outline" icon={X} onClick={() => setDraft(null)}>{t("Cancel")}</Button>
          </div>
        </form>
      )}

      {rooms.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          <DoorOpen className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          {t("No classrooms yet. Enter how many rooms you have above.")}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex flex-wrap gap-2 p-3 border-b border-gray-100">
            {(["ALL", ...KINDS] as const).map((kind) =>
              kind === "ALL" || currentCounts[kind] > 0 ? (
                <button
                  key={kind}
                  onClick={() => setKindFilter(kind)}
                  className={`px-3 py-1 rounded-full text-xs font-medium ${kindFilter === kind ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
                >
                  {kind === "ALL" ? `${t("All")} (${rooms.length})` : `${t(ROOM_KIND_LABELS[kind])} (${currentCounts[kind]})`}
                </button>
              ) : null,
            )}
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-start text-gray-600">
              <tr>
                <th className="px-5 py-3 font-semibold">{t("Tag")}</th>
                <th className="px-5 py-3 font-semibold">{t("Room")}</th>
                <th className="px-5 py-3 font-semibold">{t("Capacity")}</th>
                <th className="px-5 py-3 font-semibold">{t("Where")}</th>
                <th className="px-5 py-3 font-semibold">{t("Equipment")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleRooms.map((room) => (
                <tr key={room.id}>
                  <td className="px-5 py-3">
                    {room.code ? (
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-mono text-xs font-semibold">{room.code}</span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-5 py-3 font-medium text-gray-900">{room.name}</td>
                  <td className="px-5 py-3">{room.capacity}</td>
                  <td className="px-5 py-3 text-gray-600">
                    {[room.building, room.floor !== null ? t("floor {n}", { n: room.floor }) : null].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {room.equipment.length === 0 && <span className="text-gray-400">—</span>}
                      {room.equipment.map((item) => (
                        <span key={item.name} className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs">
                          {item.quantity > 1 ? `${item.quantity} × ` : ""}
                          {t(item.name)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {canManage && (
                      <div className="flex justify-end gap-2">
                        <button
                          aria-label={t("Edit {name}", { name: room.name })}
                          onClick={() => setDraft({ ...room, equipment: room.equipment.map((e) => ({ name: e.name, quantity: e.quantity })) })}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button aria-label={t("Delete {name}", { name: room.name })} onClick={() => remove(room)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center">
        <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
      </div>
    </div>
  );
};

export default ClassroomsPage;
