import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Task } from '@/hooks/useTasks';
import { TaskCard } from './TaskCard';
import { cn } from '@/lib/utils';
import { Clock, ListTodo, Pause, CheckCircle, Archive, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface KanbanColumnProps {
  id: string;
  title: string;
  tasks: Task[];
  onTaskClick?: (task: Task) => void;
  onAddTask?: () => void;
}

const statusConfig = {
  backlog: { icon: ListTodo, color: 'text-status-backlog', bgColor: 'bg-status-backlog/10' },
  in_progress: { icon: Clock, color: 'text-status-in-progress', bgColor: 'bg-status-in-progress/10' },
  blocked: { icon: Pause, color: 'text-status-blocked', bgColor: 'bg-status-blocked/10' },
  completed: { icon: CheckCircle, color: 'text-status-completed', bgColor: 'bg-status-completed/10' },
  archived: { icon: Archive, color: 'text-status-archived', bgColor: 'bg-status-archived/10' },
};

export function KanbanColumn({ id, title, tasks, onTaskClick, onAddTask }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const config = statusConfig[id as keyof typeof statusConfig];
  const Icon = config.icon;

  return (
    <div className="flex flex-col min-w-[280px] max-w-[320px] w-full">
      {/* Column Header */}
      <div className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-t-lg border-b-2",
        config.bgColor,
        `border-b-${id === 'backlog' ? 'status-backlog' : id === 'in_progress' ? 'status-in-progress' : id === 'blocked' ? 'status-blocked' : id === 'completed' ? 'status-completed' : 'status-archived'}`
      )} style={{ borderBottomColor: `hsl(var(--status-${id.replace('_', '-')}))` }}>
        <Icon className={cn("w-4 h-4", config.color)} />
        <h3 className="font-semibold text-sm">{title}</h3>
        <span className="ml-auto text-xs text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-full">
          {tasks.length}
        </span>
      </div>

      {/* Droppable Area */}
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 p-2 space-y-2 bg-secondary/20 rounded-b-lg min-h-[200px] transition-colors",
          isOver && "bg-primary/10 ring-2 ring-primary/30 ring-inset"
        )}
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onClick={() => onTaskClick?.(task)}
            />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center h-24 text-muted-foreground text-sm">
            <p>No tasks</p>
          </div>
        )}

        {id === 'backlog' && onAddTask && (
          <Button
            variant="ghost"
            className="w-full border border-dashed border-border/50 hover:border-primary/50 hover:bg-primary/5 text-muted-foreground hover:text-primary"
            onClick={onAddTask}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Task
          </Button>
        )}
      </div>
    </div>
  );
}
