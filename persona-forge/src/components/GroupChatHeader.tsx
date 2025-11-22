import { ArrowLeft, Settings, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface GroupChatHeaderProps {
  group: any;
  onBackClick: () => void;
  onSettingsClick: () => void;
}

const GroupChatHeader = ({
  group,
  onBackClick,
  onSettingsClick,
}: GroupChatHeaderProps) => {
  return (
    <header className="border-b bg-card/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBackClick}
              className="hover:bg-accent"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Users className="h-10 w-10 p-2 bg-primary/10 text-primary rounded-full" />
              </div>

              <div>
                <h1 className="font-semibold text-lg">{group.name}</h1>
                <p className="text-sm text-muted-foreground">
                  {group.members?.length || 0} characters
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Character avatars preview */}
            <div className="flex -space-x-2">
              {group.members?.slice(0, 3).map((member: any) => (
                <Avatar
                  key={member.character.id}
                  className="h-8 w-8 border-2 border-background"
                  title={member.character.name}
                >
                  <AvatarImage src={member.character.imageUrl} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {member.character.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              ))}
              {group.members?.length > 3 && (
                <div className="h-8 w-8 rounded-full bg-muted border-2 border-background flex items-center justify-center text-xs font-medium">
                  +{group.members.length - 3}
                </div>
              )}
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={onSettingsClick}
              className="hover:bg-accent"
            >
              <Settings className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default GroupChatHeader;