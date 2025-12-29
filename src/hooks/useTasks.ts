import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';

type TaskStatus = Database['public']['Enums']['task_status'];
type TaskPriority = Database['public']['Enums']['task_priority'];

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string;
  client_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  client?: { id: string; name: string } | null;
  projects?: { id: string; name: string }[];
  assignees?: { id: string; full_name: string | null; email: string }[];
}

export interface TaskFilters {
  search?: string;
  projectIds?: string[];
  clientIds?: string[];
  assigneeIds?: string[];
  statuses?: TaskStatus[];
  priorities?: TaskPriority[];
}

export function useTasks(filters?: TaskFilters) {
  return useQuery({
    queryKey: ['tasks', filters],
    queryFn: async () => {
      let query = supabase
        .from('tasks')
        .select(`
          *,
          client:clients(id, name),
          task_projects(project:projects(id, name)),
          task_assignees(profile:profiles(id, full_name, email))
        `)
        .order('created_at', { ascending: false });

      if (filters?.search) {
        query = query.ilike('title', `%${filters.search}%`);
      }

      if (filters?.statuses?.length) {
        query = query.in('status', filters.statuses);
      }

      if (filters?.priorities?.length) {
        query = query.in('priority', filters.priorities);
      }

      if (filters?.clientIds?.length) {
        query = query.in('client_id', filters.clientIds);
      }

      const { data, error } = await query;
      
      if (error) throw error;

      let tasks = data.map(task => ({
        ...task,
        projects: task.task_projects?.map((tp: any) => tp.project).filter(Boolean) || [],
        assignees: task.task_assignees?.map((ta: any) => ta.profile).filter(Boolean) || [],
      })) as Task[];

      // Client-side filtering for projects and assignees (junction table filtering)
      if (filters?.projectIds?.length) {
        tasks = tasks.filter(task => 
          task.projects?.some(p => filters.projectIds!.includes(p.id))
        );
      }

      if (filters?.assigneeIds?.length) {
        tasks = tasks.filter(task => 
          task.assignees?.some(a => filters.assigneeIds!.includes(a.id))
        );
      }

      return tasks;
    },
  });
}

export function useMyTasks(userId: string | undefined) {
  return useQuery({
    queryKey: ['my-tasks', userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data: assignedTaskIds } = await supabase
        .from('task_assignees')
        .select('task_id')
        .eq('user_id', userId);
      
      if (!assignedTaskIds?.length) return [];
      
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          client:clients(id, name),
          task_projects(project:projects(id, name)),
          task_assignees(profile:profiles(id, full_name, email))
        `)
        .in('id', assignedTaskIds.map(t => t.task_id))
        .order('due_date');
      
      if (error) throw error;
      
      return data.map(task => ({
        ...task,
        projects: task.task_projects?.map((tp: any) => tp.project).filter(Boolean) || [],
        assignees: task.task_assignees?.map((ta: any) => ta.profile).filter(Boolean) || [],
      })) as Task[];
    },
    enabled: !!userId,
  });
}

export function useTaskStats() {
  return useQuery({
    queryKey: ['task-stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tasks')
        .select('status, due_date');
      
      if (error) throw error;
      
      const today = new Date().toISOString().split('T')[0];
      
      const stats = {
        backlog: 0,
        in_progress: 0,
        blocked: 0,
        completed: 0,
        archived: 0,
        overdue: 0,
      };
      
      data.forEach(task => {
        stats[task.status as keyof typeof stats]++;
        if (task.due_date < today && !['completed', 'archived'].includes(task.status)) {
          stats.overdue++;
        }
      });
      
      return stats;
    },
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (taskData: {
      title: string;
      description?: string;
      status?: TaskStatus;
      priority: TaskPriority;
      due_date: string;
      client_id?: string;
      project_ids?: string[];
      assignee_ids?: string[];
    }) => {
      const { project_ids, assignee_ids, ...task } = taskData;
      
      const { data: newTask, error: taskError } = await supabase
        .from('tasks')
        .insert(task)
        .select()
        .single();
      
      if (taskError) throw taskError;
      
      // Add project associations
      if (project_ids?.length) {
        await supabase
          .from('task_projects')
          .insert(project_ids.map(pid => ({ task_id: newTask.id, project_id: pid })));
      }
      
      // Add assignee associations
      if (assignee_ids?.length) {
        await supabase
          .from('task_assignees')
          .insert(assignee_ids.map(uid => ({ task_id: newTask.id, user_id: uid })));
      }
      
      return newTask;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...taskData }: {
      id: string;
      title?: string;
      description?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      due_date?: string;
      client_id?: string | null;
      project_ids?: string[];
      assignee_ids?: string[];
    }) => {
      const { project_ids, assignee_ids, ...task } = taskData;
      
      if (Object.keys(task).length) {
        const { error: taskError } = await supabase
          .from('tasks')
          .update(task)
          .eq('id', id);
        
        if (taskError) throw taskError;
      }
      
      // Update project associations if provided
      if (project_ids !== undefined) {
        await supabase.from('task_projects').delete().eq('task_id', id);
        if (project_ids.length) {
          await supabase
            .from('task_projects')
            .insert(project_ids.map(pid => ({ task_id: id, project_id: pid })));
        }
      }
      
      // Update assignee associations if provided
      if (assignee_ids !== undefined) {
        await supabase.from('task_assignees').delete().eq('task_id', id);
        if (assignee_ids.length) {
          await supabase
            .from('task_assignees')
            .insert(assignee_ids.map(uid => ({ task_id: id, user_id: uid })));
        }
      }
      
      return { id };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    },
  });
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: TaskStatus }) => {
      const { error } = await supabase
        .from('tasks')
        .update({ status })
        .eq('id', id);
      
      if (error) throw error;
      return { id, status };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task-stats'] });
      queryClient.invalidateQueries({ queryKey: ['my-tasks'] });
    },
  });
}
