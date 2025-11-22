import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { MessageCircle, Edit, Trash2, Users } from "lucide-react";
import { groupApi } from "@/lib/api";
import { toast } from "sonner";

interface GroupCardProps {
  group: any;
  onDelete: () => void;
  onEdit: (group: any) => void;
}

const GroupCard = ({ group, onDelete, onEdit }: GroupCardProps) => {
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      await groupApi.delete(group.id);
      toast.success("Group deleted successfully!");
      onDelete();
    } catch (error) {
      console.error("Error deleting group:", error);
      toast.error("Failed to delete group");
    } finally {
      setIsDeleting(false);
      setDeleteDialogOpen(false);
    }
  };

  const handleStartChat = () => {
    navigate(`/group-chat/${group.id}`);
  };

  return (
    <>
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-full">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">{group.name}</CardTitle>
                <CardDescription className="text-sm">
                  {group.members?.length || 0} characters
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {group.description}
          </p>

          {group.scenario && (
            <div className="mb-4 p-2 rounded-md border border-transparent border-accent focus:outline-none transition-colors">
              <p className="text-xs font-medium mb-1">Scenario:</p>
              <p className="text-xs text-muted-foreground line-clamp-2">
                {group.scenario}
              </p>
            </div>
          )}

          {/* Character Avatars */}
          <div>
            <p className="text-xs font-medium mb-2">Characters:</p>
            <div className="flex flex-wrap gap-2">
              {group.members?.map((member: any) => (
                <div
                  key={member.character.id}
                  className="flex items-center gap-2 bg-muted/50 rounded-full pr-3 py-1"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={member.character.imageUrl} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">
                      {member.character.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs font-medium">
                    {member.character.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex gap-2">
          <Button
            onClick={handleStartChat}
            className="flex-1 gap-2"
            size="sm"
          >
            <MessageCircle className="h-4 w-4" />
            Start Chat
          </Button>
          <Button
            onClick={() => onEdit(group)}
            variant="outline"
            size="sm"
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            onClick={() => setDeleteDialogOpen(true)}
            variant="destructive"
            size="sm"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </CardFooter>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Group?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{group.name}"? This will also delete
              all chat conversations associated with this group.
              <br />
              <br />
              <span className="text-destructive font-semibold">
                This action cannot be undone.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Group"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default GroupCard;