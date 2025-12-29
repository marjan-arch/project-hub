import { useState, useMemo } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { Task, useTasks, useUpdateTaskStatus, TaskFilters } from '@/hooks/useTasks';
import { KanbanColumn } from './KanbanColumn';
import { TaskCardOverlay } from './TaskCard';
import { TaskDialog } from './TaskDialog';
import { TaskFiltersBar } from './TaskFiltersBar';
import { toast } from 'sonner';

const columns = [
  { id: 'backlog', title: 'Backlog' },
  { id: 'in_progress', title: 'In Progress' },
  { id: 'blocked', title: 'Blocked' },
  { id: 'completed', title: 'Completed' },
  { id: 'archived', title: 'Archived' },
] as const;

type ColumnId = typeof columns[number]['id'];

export function KanbanBoard() {
  const [filters, setFilters] = useState<TaskFilters>({});
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const { data: tasks = [], isLoading } = useTasks(filters);
  const updateStatus = useUpdateTaskStatus();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const tasksByStatus = useMemo(() => {
    const grouped: Record<ColumnId, Task[]> = {
      backlog: [],
      in_progress: [],
      blocked: [],
      completed: [],
      archived: [],
    };

    tasks.forEach(task => {
      if (grouped[task.status as ColumnId]) {
        grouped[task.status as ColumnId].push(task);
      }
    });

    return grouped;
  }, [tasks]);

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.id === event.active.id);
    if (task) {
      setActiveTask(task);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const taskId = active.id as string;
    const newStatus = over.id as ColumnId;

    // Check if dropped on a column or another task
    const isColumn = columns.some(col => col.id === over.id);
    const finalStatus = isColumn
      ? newStatus
      : tasks.find(t => t.id === over.id)?.status as ColumnId;

    if (!finalStatus) return;

    const task = tasks.find(t => t.id === taskId);
    if (!task || task.status === finalStatus) return;

    updateStatus.mutate(
      { id: taskId, status: finalStatus },
      {
        onSuccess: () => {
          toast.success(`Task moved to ${columns.find(c => c.id === finalStatus)?.title}`);
        },
        onError: () => {
          toast.error('Failed to update task status');
        },
      }
    );
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setIsCreating(false);
    setIsDialogOpen(true);
  };

  const handleAddTask = () => {
    setSelectedTask(null);
    setIsCreating(true);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedTask(null);
    setIsCreating(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Filters */}
      <TaskFiltersBar filters={filters} onFiltersChange={setFilters} />

      {/* Kanban Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex-1 overflow-x-auto pb-4">
          <div className="flex gap-4 min-h-full p-1">
            {columns.map(column => (
              <KanbanColumn
                key={column.id}
                id={column.id}
                title={column.title}
                tasks={tasksByStatus[column.id]}
                onTaskClick={handleTaskClick}
                onAddTask={column.id === 'backlog' ? handleAddTask : undefined}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeTask && <TaskCardOverlay task={activeTask} />}
        </DragOverlay>
      </DndContext>

      {/* Task Dialog */}
      <TaskDialog
        open={isDialogOpen}
        onOpenChange={handleDialogClose}
        task={selectedTask}
        isCreating={isCreating}
      />
    </div>
  );
}
