import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import { scheduleSchema, type ScheduleInput } from '../schemas/forms';
import type { TimetableEntry } from '../types/api';
import { createSchedule, deleteSchedule, listCampusLocations, updateSchedule } from '../services/campusService';
import { apiErrorMessage } from '../utils/errors';
import { Button } from './ui/Button';
import { ErrorState, LoadingState } from './common/States';
import { Panel } from './ui/Panel';

export function AdminScheduleTools({ entries }: { entries: TimetableEntry[] }) {
  const { t, i18n } = useTranslation();
  const client = useQueryClient();
  const [editing, setEditing] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const locations = useQuery({ queryKey: ['campus-locations', 'admin-schedule'], queryFn: () => listCampusLocations(1), retry: 1, staleTime: 300_000 });
  const form = useForm<ScheduleInput>({ resolver: zodResolver(scheduleSchema), defaultValues: { subject: '', semester: 1, faculty_id: 1, location_id: 0, day: 0, start_time: '09:00', end_time: '10:00' } });
  const save = useMutation({ mutationFn: (values: ScheduleInput) => editing === null ? createSchedule(values) : updateSchedule(editing, values), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['timetable'] }); form.reset({ subject: '', semester: 1, faculty_id: 1, location_id: 0, day: 0, start_time: '09:00', end_time: '10:00' }); setEditing(null); } });
  const remove = useMutation({ mutationFn: deleteSchedule, onSuccess: async () => { await client.invalidateQueries({ queryKey: ['timetable'] }); setConfirmDelete(null); } });
  const language = i18n.resolvedLanguage || 'en';
  function editEntry(entry: TimetableEntry) { setEditing(entry.id); setConfirmDelete(null); form.reset({ subject: entry.subject, semester: entry.semester, faculty_id: entry.faculty_id, location_id: entry.location_id, day: entry.day, start_time: entry.start_time.slice(0, 5), end_time: entry.end_time.slice(0, 5) }); }
  function cancelEdit() { setEditing(null); form.reset({ subject: '', semester: 1, faculty_id: 1, location_id: 0, day: 0, start_time: '09:00', end_time: '10:00' }); }
  return <Panel className="admin-schedule-tools"><div className="section-heading-row"><div><p className="eyebrow">{t('roles.platformAdministration')}</p><h2>{t('roles.manageTimetable')}</h2></div><CalendarDays size={19} /></div><p>{t('roles.scheduleConflictNote')}</p>
    <details className="schedule-editor" open={editing !== null}><summary><Plus size={16} />{editing === null ? t('roles.addSchedule') : t('roles.editSchedule')}</summary><form className="module-form-grid" onSubmit={form.handleSubmit((values) => save.mutate(values))} noValidate>
      <label className="field"><span>{t('campus.subject')}</span><input maxLength={150} {...form.register('subject')} />{form.formState.errors.subject && <small className="field-error">{form.formState.errors.subject.message}</small>}</label>
      <label className="field"><span>{t('campus.semester')}</span><select {...form.register('semester')}><option value="">{t('campus.selectSemester')}</option>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}</select></label>
      <label className="field"><span>{t('roles.facultyId')}</span><input type="number" min={1} {...form.register('faculty_id')} /><small>{t('roles.facultyIdHelp')}</small>{form.formState.errors.faculty_id && <small className="field-error">{form.formState.errors.faculty_id.message}</small>}</label>
      <label className="field"><span>{t('campus.location')}</span><select {...form.register('location_id')}><option value="0">{t('campus.selectLocation')}</option>{(locations.data?.items || []).map((location) => <option key={location.id} value={location.id}>{location.name} · {location.building}</option>)}</select>{form.formState.errors.location_id && <small className="field-error">{form.formState.errors.location_id.message}</small>}</label>
      <label className="field"><span>{t('campus.day')}</span><select {...form.register('day')}>{Array.from({ length: 7 }, (_, day) => <option key={day} value={day}>{new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date(2024, 0, 1 + day))}</option>)}</select></label>
      <label className="field"><span>{t('campus.startTime')}</span><input type="time" {...form.register('start_time')} /></label><label className="field"><span>{t('campus.endTime')}</span><input type="time" {...form.register('end_time')} />{form.formState.errors.end_time && <small className="field-error">{form.formState.errors.end_time.message}</small>}</label>
      {locations.isLoading && <div className="module-form-grid__wide"><LoadingState label={t('actions.loading')} /></div>}{locations.isError && <div className="module-form-grid__wide"><ErrorState message={apiErrorMessage(locations.error, t)} onRetry={() => void locations.refetch()} /></div>}{!locations.isLoading && !locations.data?.items.length && <p className="module-form-grid__wide field-error">{t('roles.addLocationFirst')}</p>}
      {save.isError && <div className="module-form-grid__wide"><ErrorState message={apiErrorMessage(save.error, t)} /></div>}
      <div className="module-form-grid__wide form-actions">{editing !== null && <Button type="button" variant="secondary" onClick={cancelEdit}>{t('actions.cancel')}</Button>}<Button type="submit" disabled={save.isPending || !locations.data?.items.length}>{save.isPending ? t('actions.loading') : editing === null ? t('roles.createSchedule') : t('actions.save')}</Button></div>
    </form></details>
    {entries.length ? <div className="admin-schedule-list">{entries.map((entry) => <div className="admin-schedule-row" key={entry.id}><div><strong>{entry.subject}</strong><span>{new Intl.DateTimeFormat(language, { weekday: 'long' }).format(new Date(2024, 0, 1 + entry.day))} · {entry.start_time.slice(0, 5)}–{entry.end_time.slice(0, 5)} · {t('campus.semesterNumber', { number: entry.semester })}</span><small>{t('roles.facultyId')}: {entry.faculty_id} · {t('campus.locationNumber', { id: entry.location_id })}</small></div><div className="inline-actions">{confirmDelete === entry.id ? <><span>{t('roles.deleteScheduleConfirm')}</span><Button type="button" variant="danger" disabled={remove.isPending} onClick={() => remove.mutate(entry.id)}>{t('actions.confirm')}</Button><Button type="button" variant="secondary" onClick={() => setConfirmDelete(null)}>{t('actions.cancel')}</Button></> : <><Button type="button" variant="secondary" onClick={() => editEntry(entry)} aria-label={`${t('roles.editSchedule')}: ${entry.subject}`}><Pencil size={15} />{t('actions.edit')}</Button><Button type="button" variant="danger" onClick={() => { setConfirmDelete(entry.id); setEditing(null); }} aria-label={`${t('roles.deleteSchedule')}: ${entry.subject}`}><Trash2 size={15} />{t('actions.delete')}</Button></>}</div></div>)}</div> : <p className="muted-copy">{t('roles.noSchedule')}</p>}
    {remove.isError && <ErrorState message={apiErrorMessage(remove.error, t)} />}
  </Panel>;
}
