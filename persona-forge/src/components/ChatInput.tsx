import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send } from "lucide-react";

interface ChatInputProps {
  value: string;
  isLoading: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onContinue: () => void;
}

const ChatInput = ({ value, isLoading, onChange, onSend, onContinue }: ChatInputProps) => {
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !isLoading) {
      onSend();
    }
  };

  return (
    <div className="border-t bg-card/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-4 max-w-4xl">
        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1"
            disabled={isLoading}
          />
          <Button onClick={onSend} size="icon" disabled={isLoading}>
            <Send className="h-4 w-4" />
          </Button>
          <Button 
            onClick={onContinue} 
            variant="outline" 
            disabled={isLoading}
            title="Continue/Regenerate"
          >
            Continue
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChatInput;