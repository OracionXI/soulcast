import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MessageCircle, Trash2, Edit, Lock, AlertCircle } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { characterApi, personalityApi } from "@/lib/api";
import { authService } from "@/lib/auth";
import { toast } from "sonner";

interface Character {
  id: string;
  name: string;
  title: string;
  description: string;
  imageUrl: string;
  lastMessageDate?: string;
  creatorId?: string;
  isPublic?: boolean;
}

interface CharacterCardProps {
  character: Character;
  onDelete?: () => void;
}

const CharacterCard = ({ character, onDelete }: CharacterCardProps) => {
  const navigate = useNavigate();
  const [isDeleting, setIsDeleting] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [isCountdownActive, setIsCountdownActive] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [hasPersonality, setHasPersonality] = useState(true);
  const currentUser = authService.getUser();

  // Check if current user is the creator
  useEffect(() => {
    if (currentUser && character.creatorId) {
      setIsCreator(currentUser.id === character.creatorId);
    }
  }, [character.creatorId, currentUser]);

  // Check if user has personalities
  useEffect(() => {
    checkPersonalities();
  }, []);

  const checkPersonalities = async () => {
    try {
      const userId = currentUser?.id;
      if (userId) {
        const personalities = await personalityApi.getAll(userId);
        setHasPersonality(personalities && personalities.length > 0);
      }
    } catch (error) {
      console.error('Error checking personalities:', error);
    }
  };

  // Format date as "4th November, 2025"
  const formatDate = (dateString?: string) => {
    if (!dateString) return "Never chatted";
    
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('en-US', { month: 'long' });
    const year = date.getFullYear();
    
    // Add ordinal suffix (st, nd, rd, th)
    const getOrdinal = (n: number) => {
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };
    
    return `${getOrdinal(day)} ${month}, ${year}`;
  };

  // Reset countdown when dialog opens
  useEffect(() => {
    if (dialogOpen) {
      setCountdown(5);
      setIsCountdownActive(false);
    }
  }, [dialogOpen]);

  // Countdown timer
  useEffect(() => {
    if (isCountdownActive && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown, isCountdownActive]);

  const handleChatClick = () => {
    if (!hasPersonality) {
      toast.error("Please create at least one personality before chatting");
      navigate('/account');
      return;
    }
    navigate(`/chat/${character.id}`);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/edit/${character.id}`);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDialogOpen(true);
  };

  const handleConfirmClick = () => {
    if (!isCountdownActive) {
      setIsCountdownActive(true);
    }
  };

  const handleDelete = async () => {
    if (countdown > 0) return;

    try {
      setIsDeleting(true);
      await characterApi.delete(character.id);
      toast.success(`${character.name} has been deleted`);
      setDialogOpen(false);
      
      // Call parent's onDelete callback to refresh the list
      if (onDelete) {
        onDelete();
      }
    } catch (error) {
      console.error('Error deleting character:', error);
      toast.error('Failed to delete character');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card className={`group overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer bg-gradient-card ${
      !hasPersonality ? 'opacity-60' : ''
    }`}>
      <div className="relative">
        {/* Status Badges */}
        <div className="absolute top-2 left-2 z-10 flex flex-col gap-2">
          {!character.isPublic && (
            <div className="bg-black/60 backdrop-blur-sm px-2 py-1 rounded-md flex items-center gap-1">
              <Lock className="h-3 w-3 text-white" />
              <span className="text-xs text-white font-medium">Private</span>
            </div>
          )}
          {!hasPersonality && (
            <div className="bg-amber-500/90 backdrop-blur-sm px-2 py-1 rounded-md flex items-center gap-1">
              <AlertCircle className="h-3 w-3 text-white" />
              <span className="text-xs text-white font-medium">No Persona</span>
            </div>
          )}
        </div>

        {/* Action Buttons - Only show if user is creator */}
        {isCreator && (
          <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
            {/* Edit Button */}
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8 shadow-lg"
              onClick={handleEditClick}
            >
              <Edit className="h-4 w-4" />
            </Button>

            {/* Delete Button */}
            <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  size="icon"
                  className="h-8 w-8 shadow-lg"
                  onClick={handleDeleteClick}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription className="space-y-3">
                    <p>
                      This will permanently delete <span className="font-semibold text-foreground">{character.name}</span> and:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      <li>All conversations with this character</li>
                      <li>All messages in those conversations</li>
                      <li>Character profile and settings</li>
                    </ul>
                    <p className="text-destructive font-semibold pt-2">
                      ⚠️ This action cannot be undone!
                    </p>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => {
                    setIsCountdownActive(false);
                    setCountdown(5);
                  }}>
                    Cancel
                  </AlertDialogCancel>
                  {!isCountdownActive ? (
                    <Button
                      variant="destructive"
                      onClick={handleConfirmClick}
                    >
                      Confirm Delete
                    </Button>
                  ) : countdown > 0 ? (
                    <Button
                      variant="destructive"
                      disabled
                      className="min-w-[140px]"
                    >
                      Delete in {countdown}s...
                    </Button>
                  ) : (
                    <AlertDialogAction
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="bg-destructive hover:bg-destructive/90"
                    >
                      {isDeleting ? "Deleting..." : "Delete Now"}
                    </AlertDialogAction>
                  )}
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}

        {/* Character Image */}
        <div 
          className="aspect-square overflow-hidden"
          onClick={handleChatClick}
        >
          <img
            src={character.imageUrl}
            alt={character.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      </div>

      <div 
        className="p-6"
        onClick={handleChatClick}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <h3 className="font-semibold text-xl mb-1 text-foreground">
              {character.name}
            </h3>
            <p className="text-sm text-primary font-medium">{character.title}</p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {character.description}
        </p>

        {!hasPersonality && (
          <div className="mb-4 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md">
            <p className="text-xs text-amber-800 dark:text-amber-200">
              Create a personality to start chatting
            </p>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            {formatDate(character.lastMessageDate)}
          </span>
          <Button
            size="sm"
            className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              handleChatClick();
            }}
          >
            <MessageCircle className="h-4 w-4 mr-2" />
            Chat
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default CharacterCard;