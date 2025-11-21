import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { ArrowLeft, Settings } from "lucide-react";

interface ChatHeaderProps {
  character: {
    name: string;
    title: string;
    imageUrl: string;
  };
  onBackClick: () => void;
  onSettingsClick: () => void;
}

const ChatHeader = ({ character, onBackClick, onSettingsClick }: ChatHeaderProps) => {
  return (
    <div className="border-b bg-card/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBackClick}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar className="h-10 w-10">
            <img src={character.imageUrl} alt={character.name} />
          </Avatar>
          <div>
            <h2 className="font-semibold">{character.name}</h2>
            <p className="text-xs text-muted-foreground">{character.title}</p>
          </div>
        </div>

        <Button variant="ghost" size="icon" onClick={onSettingsClick}>
          <Settings className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
};

export default ChatHeader;