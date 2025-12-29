import { useState, useEffect } from 'react';
import { Task, useCreateTask, useUpdateTask } from '@/hooks/useTasks';
import { useProjects } from '@/hooks/useProjects';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { useComments, useCreateComment } from '@/hooks/useComments';
import { useAttachments, useUploadAttachment, useDeleteAttachment } from '@/hooks/useAttachments';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { Paperclip, Send, Trash2, FileIcon, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task: Task | null;
  isCreating: boolean;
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

export function TaskDialog({ open, onOpenChange, task, isCreating }: TaskDialogProps) {
  const { user, profile } = useAuth();
  const { data: projects = [] } = useProjects();
  const { data: clients = [] } = useClients();
  const { data: users = [] } = useUsers();
  const { data: comments = [] } = useComments(task?.id);
  const { data: attachments = [] } = useAttachments(task?.id);

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const createComment = useCreateComment();
  const uploadAttachment = useUploadAttachment();
  const deleteAttachment = useDeleteAttachment();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<string>('backlog');
  const [priority, setPriority] = useState<string>('medium');
  const [dueDate, setDueDate] = useState('');
  const [clientId, setClientId] = useState<string>('');
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setStatus(task.status);
      setPriority(task.priority);
      setDueDate(task.due_date);
      setClientId(task.client_id || '');
      setSelectedProjects(task.projects?.map(p => p.id) || []);
      setSelectedAssignees(task.assignees?.map(a => a.id) || []);
    } else {
      resetForm();
    }
  }, [task, open]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setStatus('backlog');
    setPriority('medium');
    setDueDate(format(new Date(), 'yyyy-MM-dd'));
    setClientId('');
    setSelectedProjects([]);
    setSelectedAssignees([]);
    setCommentText('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) {
      toast.error('Title and due date are required');
      return;
    }

    const taskData = {
      title: title.trim(),
      description: description.trim() || undefined,
      status: status as any,
      priority: priority as any,
      due_date: dueDate,
      client_id: clientId || undefined,
      project_ids: selectedProjects,
      assignee_ids: selectedAssignees,
    };

    try {
      if (isCreating) {
        await createTask.mutateAsync(taskData);
        toast.success('Task created');
      } else if (task) {
        await updateTask.mutateAsync({ id: task.id, ...taskData });
        toast.success('Task updated');
      }
      onOpenChange(false);
    } catch (error) {
      toast.error('Failed to save task');
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !task?.id) return;
    
    try {
      await createComment.mutateAsync({ taskId: task.id, content: commentText.trim() });
      setCommentText('');
      toast.success('Comment added');
    } catch (error) {
      toast.error('Failed to add comment');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !task?.id) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    try {
      await uploadAttachment.mutateAsync({ taskId: task.id, file });
      toast.success('File uploaded');
    } catch (error) {
      toast.error('Failed to upload file');
    }
    e.target.value = '';
  };

  const handleDeleteAttachment = async (attachmentId: string, filePath: string) => {
    if (!task?.id) return;
    try {
      await deleteAttachment.mutateAsync({ id: attachmentId, filePath, taskId: task.id });
      toast.success('Attachment deleted');
    } catch (error) {
      toast.error('Failed to delete attachment');
    }
  };

  const toggleProject = (id: string) => {
    setSelectedProjects(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  };

  const toggleAssignee = (id: string) => {
    setSelectedAssignees(prev =>
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{isCreating ? 'Create Task' : 'Edit Task'}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="details" className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="comments" disabled={isCreating}>
              Comments {!isCreating && `(${comments.length})`}
            </TabsTrigger>
            <TabsTrigger value="attachments" disabled={isCreating}>
              Files {!isCreating && `(${attachments.length})`}
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 pr-4">
            <TabsContent value="details" className="mt-4 space-y-4">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Task title"
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add a description..."
                    rows={3}
                  />
                </div>

                {/* Status & Priority Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={status} onValueChange={setStatus}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {statuses.map(s => (
                          <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Priority</Label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {priorities.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Due Date & Client Row */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dueDate">Due Date *</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Client</Label>
                    <Select value={clientId} onValueChange={setClientId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select client" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">None</SelectItem>
                        {clients.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Projects */}
                <div className="space-y-2">
                  <Label>Projects</Label>
                  <div className="flex flex-wrap gap-2 p-3 bg-secondary/30 rounded-lg min-h-[48px]">
                    {projects.map(project => (
                      <label
                        key={project.id}
                        className={cn(
                          "flex items-center gap-1.5 px-2 py-1 rounded-md text-sm cursor-pointer transition-colors",
                          selectedProjects.includes(project.id)
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary hover:bg-secondary/80"
                        )}
                      >
                        <Checkbox
                          checked={selectedProjects.includes(project.id)}
                          onCheckedChange={() => toggleProject(project.id)}
                          className="hidden"
                        />
                        {project.name}
                        {selectedProjects.includes(project.id) && (
                          <X className="w-3 h-3" />
                        )}
                      </label>
                    ))}
                    {projects.length === 0 && (
                      <span className="text-sm text-muted-foreground">No projects available</span>
                    )}
                  </div>
                </div>

                {/* Assignees */}
                <div className="space-y-2">
                  <Label>Assignees</Label>
                  <div className="flex flex-wrap gap-2 p-3 bg-secondary/30 rounded-lg min-h-[48px]">
                    {users.map(user => (
                      <label
                        key={user.id}
                        className={cn(
                          "flex items-center gap-1.5 px-2 py-1 rounded-md text-sm cursor-pointer transition-colors",
                          selectedAssignees.includes(user.id)
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary hover:bg-secondary/80"
                        )}
                      >
                        <Checkbox
                          checked={selectedAssignees.includes(user.id)}
                          onCheckedChange={() => toggleAssignee(user.id)}
                          className="hidden"
                        />
                        {user.full_name || user.email}
                        {selectedAssignees.includes(user.id) && (
                          <X className="w-3 h-3" />
                        )}
                      </label>
                    ))}
                    {users.length === 0 && (
                      <span className="text-sm text-muted-foreground">No users available</span>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createTask.isPending || updateTask.isPending}>
                    {isCreating ? 'Create' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </TabsContent>

            <TabsContent value="comments" className="mt-4 space-y-4">
              {/* Comments List */}
              <div className="space-y-3">
                {comments.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No comments yet
                  </p>
                ) : (
                  comments.map(comment => (
                    <div key={comment.id} className="flex gap-3 p-3 bg-secondary/30 rounded-lg">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs">
                          {(comment.profile?.full_name || comment.profile?.email || 'U').charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">
                            {comment.profile?.full_name || comment.profile?.email}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {format(parseISO(comment.created_at), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        <p className="text-sm">{comment.content}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment */}
              <div className="flex gap-2">
                <Input
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAddComment()}
                />
                <Button
                  onClick={handleAddComment}
                  disabled={!commentText.trim() || createComment.isPending}
                  size="icon"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="attachments" className="mt-4 space-y-4">
              {/* Attachments List */}
              <div className="space-y-2">
                {attachments.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No files attached
                  </p>
                ) : (
                  attachments.map(attachment => (
                    <div
                      key={attachment.id}
                      className="flex items-center gap-3 p-3 bg-secondary/30 rounded-lg group"
                    >
                      <FileIcon className="w-5 h-5 text-muted-foreground" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{attachment.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(attachment.file_size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => handleDeleteAttachment(attachment.id, attachment.file_path)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  ))
                )}
              </div>

              {/* Upload Button */}
              <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border/50 rounded-lg cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors">
                <Paperclip className="w-4 h-4" />
                <span className="text-sm">Upload file (max 10MB)</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                  disabled={uploadAttachment.isPending}
                />
              </label>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
