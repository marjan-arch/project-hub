import { useAuth } from '@/contexts/AuthContext';
import { useTaskStats, useMyTasks } from '@/hooks/useTasks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LayoutGrid, Clock, AlertTriangle, CheckCircle, Archive, Pause, ListTodo } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format, isPast, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

const statusConfig = {
  backlog: { label: 'Backlog', icon: ListTodo, color: 'text-status-backlog' },
  in_progress: { label: 'In Progress', icon: Clock, color: 'text-status-in-progress' },
  blocked: { label: 'Blocked', icon: Pause, color: 'text-status-blocked' },
  completed: { label: 'Completed', icon: CheckCircle, color: 'text-status-completed' },
  archived: { label: 'Archived', icon: Archive, color: 'text-status-archived' },
};

export default function Dashboard() {
  const { user, profile } = useAuth();
  const { data: stats, isLoading: statsLoading } = useTaskStats();
  const { data: myTasks, isLoading: tasksLoading } = useMyTasks(user?.id);

  const overdueTasks = myTasks?.filter(task => {
    const dueDate = parseISO(task.due_date);
    return isPast(dueDate) && !['completed', 'archived'].includes(task.status);
  }) || [];

  return (
    <div className="p-6 lg:p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">
          Welcome back, {profile?.full_name || 'there'}
        </h1>
        <p className="text-muted-foreground mt-1">Here's an overview of your tasks</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Object.entries(statusConfig).map(([key, { label, icon: Icon, color }]) => (
          <Card key={key} className="bg-card border-border/50 hover:border-border transition-colors">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-secondary", color)}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{statsLoading ? '-' : stats?.[key as keyof typeof stats] || 0}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        <Card className="bg-card border-destructive/30 hover:border-destructive/50 transition-colors">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10 text-destructive">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-2xl font-bold">{statsLoading ? '-' : stats?.overdue || 0}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* My Tasks */}
        <Card className="bg-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <LayoutGrid className="w-5 h-5 text-primary" />
              My Tasks
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {tasksLoading ? (
              <div className="text-muted-foreground text-sm">Loading...</div>
            ) : myTasks?.length === 0 ? (
              <div className="text-muted-foreground text-sm py-4 text-center">
                No tasks assigned to you
              </div>
            ) : (
              myTasks?.slice(0, 5).map(task => {
                const config = statusConfig[task.status as keyof typeof statusConfig];
                return (
                  <Link
                    key={task.id}
                    to={`/?task=${task.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                  >
                    <config.icon className={cn("w-4 h-4", config.color)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        Due {format(parseISO(task.due_date), 'MMM d')}
                      </p>
                    </div>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Overdue Tasks */}
        <Card className="bg-card border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              Overdue Tasks
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {tasksLoading ? (
              <div className="text-muted-foreground text-sm">Loading...</div>
            ) : overdueTasks.length === 0 ? (
              <div className="text-muted-foreground text-sm py-4 text-center">
                No overdue tasks
              </div>
            ) : (
              overdueTasks.slice(0, 5).map(task => (
                <Link
                  key={task.id}
                  to={`/?task=${task.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-destructive/10 hover:bg-destructive/15 transition-colors"
                >
                  <AlertTriangle className="w-4 h-4 text-destructive" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{task.title}</p>
                    <p className="text-xs text-destructive">
                      Due {format(parseISO(task.due_date), 'MMM d')}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
