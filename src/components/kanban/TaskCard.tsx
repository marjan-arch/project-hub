import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Task } from '@/hooks/useTasks';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Calendar, Paperclip, MessageSquare } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: Task;
  onClick?: () => void;
  isDragging?: boolean;
}

const priorityConfig = {
  low: { label: 'Low', className: 'bg-priority-low/20 text-priority-low border-priority-low/30' },
  medium: { label: 'Medium', className: 'bg-priority-medium/20 text-priority-medium border-priority-medium/30' },
  high: { label: 'High', className: 'bg-priority-high/20 text-priority-high border-priority-high/30' },
};

export function TaskCard({ task, onClick, isDragging }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isOverdue = isPast(parseISO(task.due_date)) && !['completed', 'archived'].includes(task.status);
  const priority = priorityConfig[task.priority];

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={onClick}
      className={cn(
        "bg-card border border-border/50 rounded-lg p-3 cursor-grab active:cursor-grabbing",
        "hover:border-border hover:shadow-lg hover:shadow-primary/5 transition-all duration-200",
        "group",
        (isDragging || isSortableDragging) && "opacity-50 shadow-xl rotate-2 scale-105"
      )}
    >
      {/* Title */}
      <h3 className="font-medium text-sm leading-snug mb-2 group-hover:text-primary transition-colors">
        {task.title}
      </h3>

      {/* Labels Row */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", priority.className)}>
          {priority.label}
        </Badge>
        {task.client && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-secondary/50">
            {task.client.name}
          </Badge>
        )}
        {task.projects?.slice(0, 2).map(project => (
          <Badge key={project.id} variant="outline" className="text-[10px] px-1.5 py-0 bg-primary/10 text-primary border-primary/20">
            {project.name}
          </Badge>
        ))}
        {(task.projects?.length || 0) > 2 && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
            +{task.projects!.length - 2}
          </Badge>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className={cn(
          "flex items-center gap-1 text-xs",
          isOverdue ? "text-destructive" : "text-muted-foreground"
        )}>
          <Calendar className="w-3 h-3" />
          <span>{format(parseISO(task.due_date), 'MMM d')}</span>
        </div>

        {/* Assignees */}
        <div className="flex -space-x-1.5">
          {task.assignees?.slice(0, 3).map(assignee => (
            <Avatar key={assignee.id} className="w-5 h-5 border border-card">
              <AvatarFallback className="text-[8px] bg-secondary">
                {(assignee.full_name || assignee.email).charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          ))}
          {(task.assignees?.length || 0) > 3 && (
            <div className="w-5 h-5 rounded-full bg-secondary border border-card flex items-center justify-center text-[8px] text-muted-foreground">
              +{task.assignees!.length - 3}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TaskCardOverlay({ task }: { task: Task }) {
  const priority = priorityConfig[task.priority];
  const isOverdue = isPast(parseISO(task.due_date)) && !['completed', 'archived'].includes(task.status);

  return (
    <div className="bg-card border border-primary/50 rounded-lg p-3 shadow-2xl shadow-primary/20 rotate-3 scale-105 w-72">
      <h3 className="font-medium text-sm leading-snug mb-2">{task.title}</h3>
      <div className="flex flex-wrap gap-1.5 mb-3">
        <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", priority.className)}>
          {priority.label}
        </Badge>
        {task.client && (
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-secondary/50">
            {task.client.name}
          </Badge>
        )}
      </div>
      <div className={cn(
        "flex items-center gap-1 text-xs",
        isOverdue ? "text-destructive" : "text-muted-foreground"
      )}>
        <Calendar className="w-3 h-3" />
        <span>{format(parseISO(task.due_date), 'MMM d')}</span>
      </div>
    </div>
  );
}
