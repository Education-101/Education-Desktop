import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Image, Loader2, Wrench } from 'lucide-react';
import Button from '../components/Button';
import { refreshInbox } from '../utils/inbox';
import { useAppSelector } from '../redux/hooks';
import { useCanManage } from '../hooks/useCanManage';
import { EquipmentReport, ReportStatus } from '../types/studentTypes';
import { shortDate, t } from '../i18n';

const input = 'border border-gray-300 rounded-lg px-3 py-2 text-sm';
/** shown with t() */
const STATUS_LABEL: Record<ReportStatus, string> = { OPEN: 'New', IN_PROGRESS: 'In progress', FIXED: 'Fixed' };
const STATUS_STYLE: Record<ReportStatus, string> = {
  OPEN: 'bg-red-50 text-red-700 border-red-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-800 border-amber-200',
  FIXED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};
const STATUSES: ReportStatus[] = ['OPEN', 'IN_PROGRESS', 'FIXED'];

/** One report: what is broken, where, who said so; the admin answers and moves it along. */
const ReportCard: React.FC<{ report: EquipmentReport; canManage: boolean; onSaved: () => void }> = ({ report, canManage, onSaved }) => {
  const [status, setStatus] = useState(report.status);
  const [reply, setReply] = useState(report.reply ?? '');
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const changed = status !== report.status || reply.trim() !== (report.reply ?? '');

  const showPhoto = async () => {
    if (photo) return setPhoto(null);
    const result = await window.api.getEquipmentReport(report.id);
    if (result.success) setPhoto(result.data.photo);
  };

  const save = async () => {
    const result = await window.api.updateEquipmentReport(report.id, { status, reply: reply.trim() || null });
    if (!result.success) return setError(result.error);
    setError(null);
    refreshInbox();
    onSaved();
  };

  return (
    <li className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-800 text-xs font-semibold" dir="ltr">
              {report.classroom.code ?? report.classroom.name}
            </span>
            <span className="font-semibold text-gray-900">{t(report.equipment)}</span>
          </p>
          <p className="text-sm text-gray-600 mt-0.5">
            {report.classroom.code && `${report.classroom.name} · `}
            {report.teacher?.name ?? '—'} · {shortDate(new Date(report.createdAt))}
          </p>
        </div>
        <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${STATUS_STYLE[report.status]}`}>{t(STATUS_LABEL[report.status])}</span>
      </div>
      <p className="text-gray-900">{report.description}</p>
      {report.hasPhoto && (
        <div>
          <button onClick={showPhoto} className="text-sm text-indigo-700 hover:underline flex items-center gap-1">
            <Image className="w-4 h-4" /> {photo ? t('Hide the photo') : t('See the photo')}
          </button>
          {photo && <img src={photo} alt={t('Photo of {what}', { what: t(report.equipment) })} className="mt-2 max-h-72 rounded-lg border border-gray-200" />}
        </div>
      )}
      {canManage ? (
        <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-gray-100">
          <label className="text-sm">
            <span className="block font-semibold text-gray-700 mb-1">{t('Status')}</span>
            <select className={input} value={status} onChange={(e) => setStatus(e.target.value as ReportStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(STATUS_LABEL[s])}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm flex-1 min-w-64">
            <span className="block font-semibold text-gray-700 mb-1">{t('Reply to the teacher')}</span>
            <input className={`${input} w-full`} value={reply} placeholder={t('e.g. The technician comes on Monday')} onChange={(e) => setReply(e.target.value)} />
          </label>
          <Button size="sm" icon={CheckCircle2} disabled={!changed} onClick={save}>
            {t('Save')}
          </Button>
          {error && <p className="w-full text-sm text-red-700">{error}</p>}
        </div>
      ) : (
        report.reply && (
          <p className="text-sm text-gray-700 pt-2 border-t border-gray-100">
            <span className="font-semibold">{t('Reply')}:</span> {report.reply}
          </p>
        )
      )}
    </li>
  );
};

/** Broken equipment that teachers report from their classrooms. */
const EquipmentReportsPage: React.FC = () => {
  const schoolId = useAppSelector((s) => s.school.currentSchoolId);
  const canManage = useCanManage();
  const [rooms, setRooms] = useState<{ id: number; name: string }[]>([]);
  const [roomId, setRoomId] = useState('');
  const [status, setStatus] = useState<'' | ReportStatus>('');
  const [reports, setReports] = useState<EquipmentReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (schoolId) window.api.getClassrooms(schoolId).then((r) => r.success && setRooms(r.data));
  }, [schoolId]);

  const load = useCallback(async () => {
    if (!schoolId) return;
    const result = await window.api.getEquipmentReports(schoolId, {
      ...(roomId ? { classroomId: Number(roomId) } : {}),
      ...(status ? { status } : {}),
    });
    if (!result.success) return setError(result.error);
    setError(null);
    setReports(result.data);
  }, [schoolId, roomId, status]);

  useEffect(() => {
    load();
  }, [load]);

  const open = reports?.filter((r) => r.status !== 'FIXED').length ?? 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900">{t('Equipment reports')}</h2>
        <p className="text-gray-600 mt-1">{t('Broken or missing equipment reported by teachers from their classrooms.')}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3 bg-white rounded-xl border border-gray-200 p-4">
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Room')}</span>
          <select className={input} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            <option value="">{t('All rooms')}</option>
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="block font-semibold text-gray-700 mb-1">{t('Status')}</span>
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value as '' | ReportStatus)}>
            <option value="">{t('All')}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(STATUS_LABEL[s])}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-gray-600 ms-auto">{t('{n} still to fix', { n: open })}</p>
      </div>

      {error && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {reports === null ? (
        <p className="text-gray-500 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> {t('Loading…')}
        </p>
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-600">
          <Wrench className="w-10 h-10 mx-auto text-gray-300 mb-2" />
          {t('No equipment reports.')}
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            // keyed on the update time, so a saved card starts again from the server's values
            <ReportCard key={`${r.id}-${r.updatedAt}`} report={r} canManage={canManage} onSaved={load} />
          ))}
        </ul>
      )}
    </div>
  );
};

export default EquipmentReportsPage;
