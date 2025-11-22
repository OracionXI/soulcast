import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { characterApi, groupApi } from "@/lib/api";
import { authService } from "@/lib/auth";
import { toast } from "sonner";
import { Users } from "lucide-react";

interface GroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  group?: any; // If provided, it's edit mode; otherwise, create mode
}

const GroupDialog = ({
  open,
  onOpenChange,
  onSuccess,
  group,
}: GroupDialogProps) => {
  const isEditMode = !!group;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scenario, setScenario] = useState("");
  const [selectedCharacterIds, setSelectedCharacterIds] = useState<string[]>([]);
  const [characters, setCharacters] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingCharacters, setFetchingCharacters] = useState(false);

  useEffect(() => {
    if (open) {
      if (isEditMode) {
        // Pre-fill form with existing group data
        setName(group.name || "");
        setDescription(group.description || "");
        setScenario(group.scenario || "");
        setSelectedCharacterIds(group.members?.map((m: any) => m.characterId) || []);
      } else {
        // Reset form for create mode
        setName("");
        setDescription("");
        setScenario("");
        setSelectedCharacterIds([]);
      }
      fetchUserCharacters();
    }
  }, [open, group, isEditMode]);

  const fetchUserCharacters = async () => {
    try {
      setFetchingCharacters(true);
      const user = authService.getUser();
      
      if (!user || !user.id) {
        toast.error("User not found. Please login again.");
        return;
      }

      // Fetch all characters and filter by creator
      const allCharacters = await characterApi.getAll();
      const userCharacters = allCharacters.filter(
        (char: any) => char.creatorId === user.id
      );

      setCharacters(userCharacters);
      
      if (userCharacters.length === 0) {
        toast.info("You don't have any characters yet. Create some first!");
      }
    } catch (error) {
      console.error("Error fetching characters:", error);
      toast.error("Failed to load your characters");
    } finally {
      setFetchingCharacters(false);
    }
  };

  const handleCharacterToggle = (characterId: string) => {
    setSelectedCharacterIds((prev) => {
      if (prev.includes(characterId)) {
        return prev.filter((id) => id !== characterId);
      } else {
        return [...prev, characterId];
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!name.trim()) {
      toast.error("Please enter a group name");
      return;
    }

    if (!description.trim()) {
      toast.error("Please enter a group description");
      return;
    }

    if (selectedCharacterIds.length < 2) {
      toast.error("Please select at least 2 characters");
      return;
    }

    try {
      setLoading(true);

      if (isEditMode) {
        // Update existing group
        await groupApi.update(group.id, {
          name: name.trim(),
          description: description.trim(),
          scenario: scenario.trim() || undefined,
          characterIds: selectedCharacterIds,
        });
        toast.success("Group updated successfully!");
      } else {
        // Create new group
        await groupApi.create({
          name: name.trim(),
          description: description.trim(),
          scenario: scenario.trim() || undefined,
          characterIds: selectedCharacterIds,
        });
        toast.success("Group created successfully!");
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error(`Error ${isEditMode ? 'updating' : 'creating'} group:`, error);
      toast.error(error.message || `Failed to ${isEditMode ? 'update' : 'create'} group`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            {isEditMode ? "Edit Group" : "Create New Group"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode 
              ? "Update your group details. Select at least 2 characters."
              : "Organize your characters into a group. Select at least 2 characters."
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4">
            {/* Group Name */}
            <div className="space-y-2">
              <Label htmlFor="group-name">Group Name *</Label>
              <Input
                id="group-name"
                placeholder="e.g., Fantasy Heroes, Science Team..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                required
              />
            </div>

            {/* Group Description */}
            <div className="space-y-2">
              <Label htmlFor="group-description">Description *</Label>
              <Textarea
                id="group-description"
                placeholder="Describe what this group is about..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={loading}
                rows={3}
                required
              />
            </div>

            {/* Scenario Field */}
            <div className="space-y-2">
              <Label htmlFor="group-scenario">Scenario (Optional)</Label>
              <Textarea
                id="group-scenario"
                placeholder="Set the scene for group interactions..."
                value={scenario}
                onChange={(e) => setScenario(e.target.value)}
                disabled={loading}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Define the context or setting where these characters interact
              </p>
            </div>

            {/* Character Selection */}
            <div className="space-y-2">
              <Label>
                Select Characters * (at least 2)
              </Label>
              <p className="text-sm text-muted-foreground mb-2">
                {selectedCharacterIds.length} selected
              </p>

              {fetchingCharacters ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading your characters...
                </div>
              ) : characters.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>You don't have any characters yet.</p>
                  <p className="text-sm mt-2">Create some characters first!</p>
                </div>
              ) : (
                <ScrollArea className="h-[250px] border rounded-md p-4">
                  <div className="space-y-3">
                    {characters.map((character) => (
                      <div
                        key={character.id}
                        className="flex items-center space-x-3 p-2 rounded-lg border border-transparent hover:border-accent focus:outline-none transition-colors"
                      >
                        <Checkbox
                          id={`char-${character.id}`}
                          checked={selectedCharacterIds.includes(character.id)}
                          onCheckedChange={() => handleCharacterToggle(character.id)}
                          disabled={loading}
                        />
                        
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={character.imageUrl} />
                          <AvatarFallback className="bg-primary/10 text-primary">
                            {character.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>

                        <label
                          htmlFor={`char-${character.id}`}
                          className="flex-1 cursor-pointer"
                        >
                          <p className="font-medium">{character.name}</p>
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {character.title}
                          </p>
                        </label>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || characters.length === 0}>
              {loading 
                ? (isEditMode ? "Updating..." : "Creating...") 
                : (isEditMode ? "Update Group" : "Create Group")
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default GroupDialog;