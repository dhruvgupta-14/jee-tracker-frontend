import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api.js';

export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: () => api('/dashboard') });

export const useChapters = () =>
  useQuery({ queryKey: ['chapters'], queryFn: () => api('/chapters').then((r) => r.chapters) });

export const useChapter = (id) =>
  useQuery({ queryKey: ['chapter', id], queryFn: () => api(`/chapters/${id}`).then((r) => r.chapter) });

export const useDay = (date) =>
  useQuery({ queryKey: ['day', date], queryFn: () => api(`/daily/${date}`).then((r) => r.day) });

export const useDays = (from, to) =>
  useQuery({
    queryKey: ['days', from, to],
    queryFn: () => api(`/daily?from=${from}&to=${to}`).then((r) => r.days),
  });

export const useSessionStats = (from, to) =>
  useQuery({
    queryKey: ['sessionStats', from, to],
    queryFn: () => api(`/daily/sessions?from=${from}&to=${to}`).then(r => r.sessions),
    staleTime: 0,
  });

export const useSettings = () =>
  useQuery({ queryKey: ['settings'], queryFn: () => api('/settings').then((r) => r.settings) });

export const useComments = (targetType, targetId) =>
  useQuery({
    queryKey: ['comments', targetType, targetId],
    queryFn: () =>
      api(`/comments?targetType=${targetType}&targetId=${encodeURIComponent(targetId)}`).then((r) => r.comments),
  });

/**
 * A mutation that calls the API and then refreshes everything on screen.
 * The data set is tiny, so refetching is simpler and safer than hand-patching caches.
 */
export function useApiMutation(fn, { onSuccess } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, vars) => {
      if (data?.chapter) qc.setQueryData(['chapter', data.chapter.id], data.chapter);
      if (data?.day) qc.setQueryData(['day', data.day.date], data.day);
      if (data?.settings) qc.setQueryData(['settings'], data.settings);
      onSuccess?.(data, vars);
      await qc.invalidateQueries();
    },
  });
}

export const setLecture = ({ chapterId, no, ...body }) =>
  api(`/chapters/${chapterId}/lectures/${no}`, { method: 'PUT', body });

export const setStage = ({ chapterId, stage, ...body }) =>
  api(`/chapters/${chapterId}/stages/${stage}`, { method: 'PUT', body });

export const setChapterNote = ({ chapterId, note }) =>
  api(`/chapters/${chapterId}/note`, { method: 'PUT', body: { note } });

export const saveSession = ({ date, id, remove, ...body }) =>
  api(`/daily/${date}/sessions` + (id ? '/' + id : ''), {
    method: remove ? 'DELETE' : id ? 'PUT' : 'POST',
    body: remove ? undefined : body,
  });

export const setPractice = ({ date, slot, ...body }) =>
  api(`/daily/${date}/practice/${slot}`, { method: 'PUT', body });

export const setDayNote = ({ date, dayNote }) => api(`/daily/${date}/note`, { method: 'PUT', body: { dayNote } });

export const saveSettings = (body) => api('/settings', { method: 'PUT', body });

export const postComment = (body) => api('/comments', { method: 'POST', body });

export const deleteComment = (id) => api(`/comments/${id}`, { method: 'DELETE' });

export const useSchedule = ({ watch = false } = {}) => useQuery({
  queryKey: ['schedule'],
  queryFn: () => api('/schedule'),
  staleTime: 0,
  // Pick up a new study day or edits made by the other account while the plan is open.
  refetchInterval: watch ? 60_000 : false,
});
export const useTasks = () => useQuery({ queryKey: ['tasks'], queryFn: () => api('/tasks').then(r => r.tasks) });
