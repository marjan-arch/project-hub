import { useClients, useCreateClient } from '@/hooks/useClients';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ClientsPage() {
  const { data: clients, isLoading } = useClients();
  const createClient = useCreateClient();
  const [newName, setNewName] = useState('');
  const { toast } = useToast();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    
    try {
      await createClient.mutateAsync(newName.trim());
      setNewName('');
      toast({ title: 'Client created' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to create client' });
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Clients</h1>
        <p className="text-muted-foreground">Manage your client labels</p>
      </div>

      <form onSubmit={handleCreate} className="flex gap-2">
        <Input
          placeholder="New client name..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="max-w-sm bg-secondary/50"
        />
        <Button type="submit" disabled={createClient.isPending}>
          <Plus className="w-4 h-4 mr-2" />
          Add
        </Button>
      </form>

      <div className="grid gap-3">
        {isLoading ? (
          <div className="text-muted-foreground">Loading...</div>
        ) : clients?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-8 text-center text-muted-foreground">
              No clients yet. Create one above.
            </CardContent>
          </Card>
        ) : (
          clients?.map(client => (
            <Card key={client.id} className="bg-card border-border/50">
              <CardContent className="flex items-center gap-3 py-4">
                <Users className="w-5 h-5 text-primary" />
                <span className="font-medium">{client.name}</span>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
