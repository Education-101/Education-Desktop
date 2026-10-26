import React, { useCallback, useEffect, useState } from "react";
import { Check, DoorOpen, Pencil, Plus, Projector, Trash2, X } from "lucide-react";
import Button from "../components/Button";
import Pagination from "../components/Pagination";
import { useAppSelector } from "../redux/hooks";
import { useCanManage } from "../hooks/useCanManage";
import { ClassroomRecord, LAB_LABELS, LabType } from "../types/managementTypes";

type Draft = Omit<ClassroomRecord, "id"> & { id: number | null };
const emptyDraft: Draft = {
  id: null,
  name: "",
  building: "",
  floor: null,
  capacity: 30,
  hasProjector: true,
  labs: [],
};
const input = "border border-gray-300 rounded-lg px-3 py-2 text-sm w-full";
const ROOMS_PER_PAGE = 12;

const ClassroomsPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [rooms, setRooms] = useState<ClassroomRecord[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const result = await window.api.getClassrooms(schoolId);
    if (result.success) setRooms(result.data);
    else setError(result.error);
  }, [schoolId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!draft || !schoolId) return;
    const { id, ...data } = draft;
    const result = id === null
      ? await window.api.createClassroom(schoolId, data)
      : await window.api.updateClassroom(id, data);
    if (!result.success) return setError(result.error);
    setError(null);
    setDraft(null);
    await load();
  };

  const remove = async (room: ClassroomRecord) => {
    if (!window.confirm(`Delete ${room.name}?`)) return;
    const result = await window.api.deleteClassroom(room.id);
    if (result.success) await load();
    else setError(result.error);
  };

  const toggleLab = (lab: LabType) =>
    draft &&
    setDraft({
      ...draft,
      labs: draft.labs.includes(lab) ? draft.labs.filter((l) => l !== lab) : [...draft.labs, lab],
    });

  const totalSeats = rooms.reduce((sum, r) => sum + r.capacity, 0);

  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(rooms.length / ROOMS_PER_PAGE));
  const visibleRooms = rooms.slice((page - 1) * ROOMS_PER_PAGE, page * ROOMS_PER_PAGE);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">Classrooms</h2>
          <p className="text-gray-600 mt-1">
            {rooms.length} room{rooms.length === 1 ? "" : "s"} · {totalSeats} seats in total
          </p>
        </div>
        {canManage && (
          <Button icon={Plus} onClick={() => setDraft(emptyDraft)}>
            Add classroom
          </Button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          className="bg-white rounded-xl border border-gray-200 p-5 space-y-4"
        >
          <h3 className="font-semibold text-gray-900">{draft.id === null ? "New classroom" : `Edit ${draft.name}`}</h3>
          <div className="grid grid-cols-4 gap-4">
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">Name *</span>
              <input name="roomName" className={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">Capacity *</span>
              <input name="capacity" type="number" min={1} className={input} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">Building</span>
              <input name="building" className={input} value={draft.building ?? ""} onChange={(e) => setDraft({ ...draft, building: e.target.value })} />
            </label>
            <label className="text-sm">
              <span className="block font-semibold text-gray-700 mb-1">Floor</span>
              <input name="floor" type="number" className={input} value={draft.floor ?? ""} onChange={(e) => setDraft({ ...draft, floor: e.target.value === "" ? null : Number(e.target.value) })} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={draft.hasProjector} onChange={(e) => setDraft({ ...draft, hasProjector: e.target.checked })} />
              Projector
            </label>
            <span className="text-gray-400">|</span>
            <span className="font-semibold text-gray-700">Equipped as:</span>
            {(Object.keys(LAB_LABELS) as LabType[]).map((lab) => (
              <label key={lab} className="flex items-center gap-2">
                <input type="checkbox" checked={draft.labs.includes(lab)} onChange={() => toggleLab(lab)} />
                {LAB_LABELS[lab]}
              </label>
            ))}
          </div>
          <div className="flex gap-3">
            <Button type="submit" icon={Check} disabled={!draft.name.trim() || draft.capacity < 1}>Save</Button>
            <Button variant="outline" icon={X} onClick={() => setDraft(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {rooms.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          <DoorOpen className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          No classrooms yet.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-5 py-3 font-semibold">Room</th>
                <th className="px-5 py-3 font-semibold">Capacity</th>
                <th className="px-5 py-3 font-semibold">Where</th>
                <th className="px-5 py-3 font-semibold">Equipment</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleRooms.map((room) => (
                <tr key={room.id}>
                  <td className="px-5 py-3 font-medium text-gray-900">{room.name}</td>
                  <td className="px-5 py-3">{room.capacity}</td>
                  <td className="px-5 py-3 text-gray-600">
                    {[room.building, room.floor !== null ? `floor ${room.floor}` : null].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {room.hasProjector && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-xs">
                          <Projector className="w-3 h-3" /> Projector
                        </span>
                      )}
                      {room.labs.map((lab) => (
                        <span key={lab} className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded text-xs">
                          {LAB_LABELS[lab]}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {canManage && (
                      <div className="flex justify-end gap-2">
                        <button aria-label={`Edit ${room.name}`} onClick={() => setDraft({ ...room })} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button aria-label={`Delete ${room.name}`} onClick={() => remove(room)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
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
