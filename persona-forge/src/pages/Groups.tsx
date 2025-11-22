import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import GroupCard from "@/components/GroupCard";
import GroupDialog from "@/components/GroupDialog";
import { Button } from "@/components/ui/button";
import { Plus, Users } from "lucide-react";
import { groupApi } from "@/lib/api";
import { authService } from "@/lib/auth";
import { toast } from "sonner";

const Groups = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<any>(null);

  useEffect(() => {
    // Check authentication
    if (!authService.isAuthenticated()) {
      toast.error("Please login to view groups");
      navigate("/auth");
      return;
    }

    fetchGroups();
  }, [navigate]);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const data = await groupApi.getAll();
      setGroups(data);
      console.log("✅ Loaded groups:", data.length);
    } catch (error) {
      console.error("Error fetching groups:", error);
      toast.error("Failed to load groups");
    } finally {
      setLoading(false);
    }
  };

  const handleDialogSuccess = () => {
    setDialogOpen(false);
    setSelectedGroup(null);
    fetchGroups();
  };

  const handleGroupDeleted = () => {
    fetchGroups();
  };

  const handleGroupEdit = (group: any) => {
    setSelectedGroup(group);
    setDialogOpen(true);
  };

  const handleCreateNew = () => {
    setSelectedGroup(null);
    setDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-3">
                <Users className="h-10 w-10" />
                My Groups
              </h1>
              <p className="text-muted-foreground text-lg">
                Organize your characters into groups for better management
              </p>
            </div>

            <Button
              onClick={handleCreateNew}
              size="lg"
              className="gap-2"
            >
              <Plus className="h-5 w-5" />
              Create Group
            </Button>
          </div>

          {/* Groups List */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg">Loading groups...</p>
            </div>
          ) : (
            <>
              {groups.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground text-lg mb-4">
                    No groups yet
                  </p>
                  <p className="text-muted-foreground mb-6">
                    Create your first group to organize your characters
                  </p>
                  <Button
                    onClick={handleCreateNew}
                    size="lg"
                    className="gap-2"
                  >
                    <Plus className="h-5 w-5" />
                    Create Your First Group
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {groups.map((group) => (
                    <GroupCard
                      key={group.id}
                      group={group}
                      onDelete={handleGroupDeleted}
                      onEdit={handleGroupEdit}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Unified Group Dialog (Create/Edit) */}
      <GroupDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={handleDialogSuccess}
        group={selectedGroup}
      />
    </div>
  );
};

export default Groups;