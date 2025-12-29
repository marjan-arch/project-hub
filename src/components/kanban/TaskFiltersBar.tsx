import { useState } from 'react';
import { TaskFilters } from '@/hooks/useTasks';
import { useProjects } from '@/hooks/useProjects';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskFiltersBarProps {
  filters: TaskFilters;
  onFiltersChange: (filters: TaskFilters) => void;
}

const statuses = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'completed', label: 'Completed' },
  { id: 'archived', label: 'Archived' },
] as const;

const priorities = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
] as const;

export function TaskFiltersBar({ filters, onFiltersChange }: TaskFiltersBarProps) {
  const [searchValue, setSearchValue] = useState(filters.search || '');
  const { data: projects = [] } = useProjects();
  const { data: clients = [] } = useClients();
  const { data: users = [] } = useUsers();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFiltersChange({ ...filters, search: searchValue || undefined });
  };

  const toggleArrayFilter = (key: keyof TaskFilters, value: string) => {
    const current = (filters[key] as string[] | undefined) || [];
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    onFiltersChange({ ...filters, [key]: updated.length ? updated : undefined });
  };

  const clearFilters = () => {
    setSearchValue('');
    onFiltersChange({});
  };

  const activeFilterCount = [
    filters.projectIds?.length,
    filters.clientIds?.length,
    filters.assigneeIds?.length,
    filters.statuses?.length,
    filters.priorities?.length,
  ].filter(Boolean).length + (filters.search ? 1 : 0);

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4 p-3 bg-card rounded-lg border border-border/50">
      {/* Search */}
      <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[200px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-9 bg-secondary/50 border-border/50"
          />
        </div>
      </form>

      {/* Filter Popovers */}
      <div className="flex flex-wrap gap-2">
        {/* Projects Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(
              "gap-1.5",
              filters.projectIds?.length && "border-primary text-primary"
            )}>
              Projects
              {filters.projectIds?.length && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {filters.projectIds.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-3" align="start">
            <div className="space-y-2 max-h-48 overflow-auto">
              {projects.map(project => (
                <label key={project.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.projectIds?.includes(project.id)}
                    onCheckedChange={() => toggleArrayFilter('projectIds', project.id)}
                  />
                  <span className="text-sm">{project.name}</span>
                </label>
              ))}
              {projects.length === 0 && (
                <p className="text-sm text-muted-foreground">No projects</p>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Clients Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(
              "gap-1.5",
              filters.clientIds?.length && "border-primary text-primary"
            )}>
              Clients
              {filters.clientIds?.length && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {filters.clientIds.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-3" align="start">
            <div className="space-y-2 max-h-48 overflow-auto">
              {clients.map(client => (
                <label key={client.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.clientIds?.includes(client.id)}
                    onCheckedChange={() => toggleArrayFilter('clientIds', client.id)}
                  />
                  <span className="text-sm">{client.name}</span>
                </label>
              ))}
              {clients.length === 0 && (
                <p className="text-sm text-muted-foreground">No clients</p>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Assignees Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(
              "gap-1.5",
              filters.assigneeIds?.length && "border-primary text-primary"
            )}>
              Assignees
              {filters.assigneeIds?.length && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {filters.assigneeIds.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-3" align="start">
            <div className="space-y-2 max-h-48 overflow-auto">
              {users.map(user => (
                <label key={user.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.assigneeIds?.includes(user.id)}
                    onCheckedChange={() => toggleArrayFilter('assigneeIds', user.id)}
                  />
                  <span className="text-sm">{user.full_name || user.email}</span>
                </label>
              ))}
              {users.length === 0 && (
                <p className="text-sm text-muted-foreground">No users</p>
              )}
            </div>
          </PopoverContent>
        </Popover>

        {/* Status Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(
              "gap-1.5",
              filters.statuses?.length && "border-primary text-primary"
            )}>
              Status
              {filters.statuses?.length && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {filters.statuses.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-3" align="start">
            <div className="space-y-2">
              {statuses.map(status => (
                <label key={status.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.statuses?.includes(status.id as any)}
                    onCheckedChange={() => toggleArrayFilter('statuses', status.id)}
                  />
                  <span className="text-sm">{status.label}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Priority Filter */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn(
              "gap-1.5",
              filters.priorities?.length && "border-primary text-primary"
            )}>
              Priority
              {filters.priorities?.length && (
                <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                  {filters.priorities.length}
                </Badge>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-3" align="start">
            <div className="space-y-2">
              {priorities.map(priority => (
                <label key={priority.id} className="flex items-center gap-2 cursor-pointer">
                  <Checkbox
                    checked={filters.priorities?.includes(priority.id as any)}
                    onCheckedChange={() => toggleArrayFilter('priorities', priority.id)}
                  />
                  <span className="text-sm">{priority.label}</span>
                </label>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Clear Filters */}
        {activeFilterCount > 0 && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-muted-foreground">
            <X className="w-3 h-3 mr-1" />
            Clear ({activeFilterCount})
          </Button>
        )}
      </div>
    </div>
  );
}
